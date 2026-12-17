
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getField(row, names) {
  for (const name of names) {
    const value = row?.[name];

    if (
      value !== undefined &&
      value !== null &&
      String(value).trim()
    ) {
      return String(value).trim();
    }
  }

  return "";
}

function prepareBusinessData(rows) {
  return rows
    .map((row) => ({
      name: getField(row, [
        "business_name",
        "name",
        "nama_usaha",
        "nama_umkm",
      ]),
      category: getField(row, [
        "category",
        "kategori",
        "business_category",
        "jenis_usaha",
      ]),
      address: getField(row, [
        "address",
        "alamat",
        "business_address",
        "alamat_usaha",
      ]),
      city: getField(row, [
        "city",
        "kabupaten",
        "kota",
        "district",
        "location",
        "lokasi",
      ]),
      description: getField(row, [
        "description",
        "deskripsi",
        "business_description",
        "deskripsi_usaha",
      ]),
      price: getField(row, [
        "price_range",
        "harga",
        "kisaran_harga",
        "price",
      ]),
      latitude: getField(row, ["latitude", "lat"]),
      longitude: getField(row, ["longitude", "lng", "lon"]),
    }))
    .filter((business) => business.name);
}

function jsonError(message, status = 500) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request) {
  try {
    let body;

    try {
      body = await request.json();
    } catch {
      return jsonError("Format permintaan tidak valid.", 400);
    }

    const question =
      typeof body?.question === "string"
        ? body.question.trim()
        : "";

    const accessToken =
      typeof body?.accessToken === "string"
        ? body.accessToken.trim()
        : "";

    if (!question) {
      return jsonError("Pertanyaan tidak boleh kosong.", 400);
    }

    if (question.length > 3000) {
      return jsonError(
        "Pertanyaan maksimal 3.000 karakter.",
        413
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

    if (!apiKey) {
      return jsonError(
        "GEMINI_API_KEY belum tersedia di .env.local."
      );
    }

    if (!supabaseUrl || !supabaseKey) {
      return jsonError(
        "Konfigurasi Supabase belum lengkap."
      );
    }

    const publicSupabase = createClient(
      supabaseUrl,
      supabaseKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    let userRole = "pelanggan";

    // Verifikasi sesi dan role di server.
    if (accessToken) {
      const authenticatedSupabase = createClient(
        supabaseUrl,
        supabaseKey,
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
          },
          global: {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        }
      );

      const {
        data: { user },
        error: authError,
      } = await authenticatedSupabase.auth.getUser(
        accessToken
      );

      if (authError || !user) {
        return jsonError(
          "Sesi login tidak valid. Silakan login kembali.",
          401
        );
      }

      const { data: profile, error: profileError } =
        await authenticatedSupabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

      if (profileError) {
        console.error(
          "Gagal membaca role:",
          profileError.message
        );

        return jsonError(
          "Role akun belum bisa diverifikasi."
        );
      }

      userRole =
        profile?.role === "pemilik_umkm"
          ? "pemilik_umkm"
          : "pelanggan";
    }

    const isOwner = userRole === "pemilik_umkm";

    let businesses = [];
    let directoryAvailable = true;

    // Katalog hanya diperlukan untuk rekomendasi masyarakat.
    if (!isOwner) {
      const { data: directory, error: directoryError } =
        await publicSupabase
          .from("umkm_directory")
          .select("*")
          .eq("is_published", true)
          .eq("consent_verified", true)
          .limit(100);

      if (directoryError) {
        directoryAvailable = false;

        console.error(
          "Gagal mengambil katalog UMKM:",
          directoryError.message
        );
      } else {
        businesses = prepareBusinessData(directory || []);
      }
    }

    const businessContext = businesses.length
      ? JSON.stringify(businesses, null, 2)
      : "Tidak ada data UMKM publik yang berhasil diambil.";

    const systemPrompt = isOwner
      ? [
          "Kamu adalah Asisten LOKARA untuk pemilik UMKM di Indonesia.",
          "Jawab dalam bahasa Indonesia yang ramah, jelas, praktis, dan mudah dipahami.",
          "Bantu pengguna menyusun strategi pemasaran, promosi, keuangan, penjualan, stok, pelayanan pelanggan, dan kolaborasi usaha.",
          "Berikan langkah konkret yang realistis sesuai modal dan kondisi pengguna.",
          "Untuk pertanyaan tentang penjualan, identifikasi penyebab masalah dan berikan strategi yang dapat langsung diterapkan.",
          "Jangan mengarang data usaha, omzet, atau kondisi bisnis yang belum diberikan pengguna.",
          "Gunakan daftar dan contoh jika membantu.",
        ].join("\n")
      : [
          "Kamu adalah Asisten LOKARA untuk masyarakat yang ingin menemukan UMKM dan produk lokal.",
          "Jawab dalam bahasa Indonesia yang ramah, ringkas, dan jelas.",
          "Bantu pengguna mencari makanan dan usaha berdasarkan kategori, kebutuhan, anggaran, dan lokasi.",
          "Gunakan hanya katalog UMKM yang disediakan untuk menyebut nama usaha sebagai rekomendasi LOKARA.",
          "Jangan mengarang nama usaha, alamat, harga, menu, rating, nomor telepon, jam buka, atau jarak.",
          "Jika lokasi belum diketahui untuk permintaan rekomendasi terdekat, tanyakan daerah pengguna.",
          "Jika katalog gagal diambil atau kosong, jelaskan keterbatasannya dengan jujur.",
          "KATALOG UMKM PUBLIK:",
          businessContext,
          "STATUS KATALOG:",
          directoryAvailable
            ? "Pengambilan katalog berhasil."
            : "Pengambilan katalog gagal.",
        ].join("\n");

    // Gunakan endpoint Gemini yang sama dengan konfigurasi aplikasi.
    const model =
      process.env.GEMINI_MODEL?.trim() ||
      "gemini-3.5-flash-lite";

    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: question }],
            },
          ],
          generationConfig: {
            temperature: 0.5,
            maxOutputTokens: 1200,
          },
        }),
        signal: AbortSignal.timeout(45000),
        cache: "no-store",
      }
    );

    const rawResponse = await geminiResponse.text();

    let data;

    try {
      data = JSON.parse(rawResponse);
    } catch {
      console.error(
        "Respons Gemini bukan JSON:",
        rawResponse.slice(0, 500)
      );

      return jsonError(
        "Respons dari layanan Gemini tidak valid. Periksa konfigurasi model dan koneksi API.",
        502
      );
    }

    if (!geminiResponse.ok) {
      const message =
        data?.error?.message ||
        "Permintaan ke Gemini API gagal.";

      console.error(
        "Gemini API error:",
        geminiResponse.status,
        message
      );

      return jsonError(
        `Gemini API (${geminiResponse.status}): ${message}`,
        502
      );
    }

    const answer = data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    if (!answer) {
      console.error(
        "Gemini tidak menghasilkan teks:",
        JSON.stringify(data).slice(0, 1000)
      );

      return jsonError(
        "Gemini tidak menghasilkan jawaban. Coba kirim pertanyaan lagi.",
        502
      );
    }

    return NextResponse.json(
      {
        answer,
        mode: isOwner ? "owner" : "customer",
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("API Asisten LOKARA error:", error);

    const message =
      error?.name === "TimeoutError" ||
      error?.name === "AbortError"
        ? "Permintaan ke AI terlalu lama. Silakan coba lagi."
        : error instanceof Error
          ? error.message
          : "Terjadi kesalahan pada server Asisten LOKARA.";

    return jsonError(message, 500);
  }
}

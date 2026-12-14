import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const body = await request.json();
    const question = body?.question;

    if (
      !question ||
      typeof question !== "string" ||
      !question.trim()
    ) {
      return NextResponse.json(
        { error: "Pertanyaan tidak boleh kosong." },
        { status: 400 }
      );
    }

    if (question.length > 3000) {
      return NextResponse.json(
        {
          error:
            "Pertanyaan maksimal 3.000 karakter. Ringkas pertanyaanmu lalu coba lagi.",
        },
        { status: 413 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY tidak ditemukan. Periksa file .env.local dan restart server.",
        },
        { status: 500 }
      );
    }

    const geminiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text:
                  "Kamu adalah Asisten AI LOKARA yang membantu UMKM di Indonesia. " +
                  "Jawab dalam bahasa Indonesia yang ramah, jelas, praktis, dan mudah dipahami. " +
                  "Berikan strategi konkret dan realistis untuk pemasaran, keuangan, penjualan, " +
                  "pengelolaan stok, dan kolaborasi usaha. Sesuaikan jawaban dengan modal yang " +
                  "disebutkan pengguna. Jangan mengaku mengetahui data usaha yang tidak diberikan.",
              },
            ],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: question.trim() }],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1024,
          },
        }),
      }
    );

    const rawResponse = await geminiResponse.text();
    let data;

    try {
      data = JSON.parse(rawResponse);
    } catch {
      console.error("Respons Gemini tidak valid:", rawResponse);

      return NextResponse.json(
        { error: "Respons Gemini tidak valid. Periksa terminal server." },
        { status: 502 }
      );
    }

    if (!geminiResponse.ok) {
      const message =
        data?.error?.message || "Permintaan ke Gemini API gagal.";

      console.error(
        "Gemini API error:",
        geminiResponse.status,
        message
      );

      return NextResponse.json(
        {
          error: `Gemini API (${geminiResponse.status}): ${message}`,
        },
        { status: 502 }
      );
    }

    const answer = data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    if (!answer) {
      console.error("Gemini tidak menghasilkan jawaban:", data);

      return NextResponse.json(
        { error: "Gemini tidak menghasilkan jawaban teks." },
        { status: 502 }
      );
    }

    return NextResponse.json({ answer });
  } catch (error) {
    console.error("API Asisten LOKARA error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server Asisten LOKARA.",
      },
      { status: 500 }
    );
  }
}
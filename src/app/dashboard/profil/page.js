
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const initialForm = {
  name: "",
  category: "Makanan & Minuman",
  description: "",
  location: "",
  price_range: "",
  contact_whatsapp: "",
  products: "",
};

export default function EditProfilUsahaPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [businessId, setBusinessId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("info");

  const showNotice = (message, type = "info") => {
    setNotice(message);
    setNoticeType(type);
  };

  const loadBusiness = useCallback(async (currentUser) => {
    const { data, error } = await supabase
      .from("umkm_businesses")
      .select(
        "id, name, category, description, location, price_range, contact_whatsapp, products"
      )
      .eq("owner_id", currentUser.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Gagal mengambil profil usaha:", error);
      showNotice(
        "Profil usaha gagal dimuat. Periksa koneksi dan izin akses Supabase.",
        "error"
      );
      return;
    }

    if (!data) {
      showNotice(
        "Data usaha belum ditemukan untuk akun ini. Pastikan akun sudah terdaftar sebagai pemilik UMKM.",
        "error"
      );
      return;
    }

    setBusinessId(data.id);
    setForm({
      name: data.name || "",
      category: data.category || "Lainnya",
      description: data.description || "",
      location: data.location || "",
      price_range: data.price_range || "",
      contact_whatsapp: data.contact_whatsapp || "",
      products: Array.isArray(data.products)
        ? data.products.join("\n")
        : "",
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function initialize() {
      if (!supabase) {
        showNotice("Konfigurasi Supabase belum tersedia.", "error");
        setLoading(false);
        return;
      }

      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (!active) return;

      if (error || !session?.user) {
        router.replace("/login");
        return;
      }

      if (session.user.user_metadata?.role === "pelanggan") {
        router.replace("/umkm");
        return;
      }

      setUser(session.user);
      await loadBusiness(session.user);

      if (active) setLoading(false);
    }

    initialize();

    const { data } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!active) return;

        if (event === "SIGNED_OUT" || !session?.user) {
          router.replace("/login");
        }
      }
    );

    return () => {
      active = false;
      data.subscription?.unsubscribe();
    };
  }, [router, loadBusiness]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!user || !businessId || !supabase) {
      showNotice("Data usaha belum siap untuk disimpan.", "error");
      return;
    }

    if (!form.name.trim()) {
      showNotice("Nama usaha wajib diisi.", "error");
      return;
    }

    if (!form.category.trim() || !form.location.trim()) {
      showNotice("Kategori dan lokasi usaha wajib diisi.", "error");
      return;
    }

    const products = form.products
      .split(/\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);

    setSaving(true);
    setNotice("");

    const { data, error } = await supabase
      .from("umkm_businesses")
      .update({
        name: form.name.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        price_range: form.price_range.trim() || null,
        contact_whatsapp: form.contact_whatsapp.trim() || null,
        products,
        updated_at: new Date().toISOString(),
      })
      .eq("id", businessId)
      .eq("owner_id", user.id)
      .select("id")
      .maybeSingle();

    setSaving(false);

    if (error) {
      console.error("Gagal memperbarui profil usaha:", error);
      showNotice(
        "Profil gagal disimpan. Periksa kebijakan UPDATE pada tabel umkm_businesses di Supabase.",
        "error"
      );
      return;
    }

    if (!data) {
      showNotice(
        "Tidak ada data yang diperbarui. Periksa izin akses akun di Supabase.",
        "error"
      );
      return;
    }

    showNotice("Profil usaha berhasil diperbarui!", "success");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-700" />
          <p className="mt-4 font-semibold text-blue-950">
            Memuat profil usaha...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-blue-100 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-4">
          <a href="/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-xl font-black text-white">
              L
            </div>
            <div>
              <p className="text-xl font-black text-blue-950">
                LOKARA<span className="text-blue-600">.</span>
              </p>
              <p className="text-[10px] font-semibold tracking-wider text-slate-500">
                PROFIL USAHA
              </p>
            </div>
          </a>

          <a
            href="/dashboard"
            className="rounded-full border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
          >
            ← Dashboard
          </a>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-5 py-8 sm:py-10">
        <div>
          <p className="text-sm font-bold tracking-wide text-blue-600">
            PENGELOLAAN UMKM
          </p>
          <h1 className="mt-2 text-3xl font-black text-blue-950">
            Edit Profil Usaha
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
            Perbarui informasi usaha agar calon pelanggan dan mitra
            dapat mengenal produkmu dengan lebih mudah.
          </p>
        </div>

        {notice && (
          <div
            role="status"
            className={`mt-6 rounded-2xl border p-4 text-sm leading-6 ${
              noticeType === "error"
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : noticeType === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-blue-200 bg-blue-50 text-blue-800"
            }`}
          >
            {notice}
          </div>
        )}

        {businessId && (
          <form
            onSubmit={handleSubmit}
            className="mt-7 space-y-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
          >
            <div>
              <h2 className="text-lg font-extrabold text-blue-950">
                Informasi Dasar
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Informasi utama tentang usaha kamu.
              </p>
            </div>

            <div>
              <label
                htmlFor="name"
                className="text-sm font-bold text-slate-700"
              >
                Nama usaha *
              </label>
              <input
                id="name"
                name="name"
                required
                maxLength={150}
                value={form.name}
                onChange={handleChange}
                className={inputClass}
                placeholder="Contoh: Dapur Bu Rina"
              />
            </div>

            <div>
              <label
                htmlFor="category"
                className="text-sm font-bold text-slate-700"
              >
                Kategori usaha *
              </label>
              <select
                id="category"
                name="category"
                required
                value={form.category}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="Makanan & Minuman">
                  Makanan & Minuman
                </option>
                <option value="Fashion">Fashion</option>
                <option value="Kerajinan">Kerajinan</option>
                <option value="Kecantikan">Kecantikan</option>
                <option value="Jasa">Jasa</option>
                <option value="Pertanian">Pertanian</option>
                <option value="Perdagangan">Perdagangan</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="description"
                className="text-sm font-bold text-slate-700"
              >
                Deskripsi usaha
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                maxLength={2000}
                value={form.description}
                onChange={handleChange}
                className={inputClass}
                placeholder="Ceritakan usaha, keunggulan, atau layanan yang ditawarkan."
              />
            </div>

            <div>
              <label
                htmlFor="location"
                className="text-sm font-bold text-slate-700"
              >
                Lokasi usaha *
              </label>
              <input
                id="location"
                name="location"
                required
                maxLength={300}
                value={form.location}
                onChange={handleChange}
                className={inputClass}
                placeholder="Contoh: Kudus, Jawa Tengah"
              />
            </div>

            <div>
              <label
                htmlFor="price_range"
                className="text-sm font-bold text-slate-700"
              >
                Rentang harga
              </label>
              <input
                id="price_range"
                name="price_range"
                maxLength={100}
                value={form.price_range}
                onChange={handleChange}
                className={inputClass}
                placeholder="Contoh: Rp10.000–Rp50.000"
              />
            </div>

            <div>
              <label
                htmlFor="contact_whatsapp"
                className="text-sm font-bold text-slate-700"
              >
                Nomor WhatsApp
              </label>
              <input
                id="contact_whatsapp"
                name="contact_whatsapp"
                type="tel"
                maxLength={30}
                value={form.contact_whatsapp}
                onChange={handleChange}
                className={inputClass}
                placeholder="Contoh: 081234567890"
              />
            </div>

            <div>
              <label
                htmlFor="products"
                className="text-sm font-bold text-slate-700"
              >
                Daftar produk
              </label>
              <textarea
                id="products"
                name="products"
                rows={4}
                value={form.products}
                onChange={handleChange}
                className={inputClass}
                placeholder={"Tulis satu produk per baris:\nNasi ayam\nEs teh\nPaket katering"}
              />
              <p className="mt-2 text-xs leading-5 text-slate-400">
                Pisahkan setiap produk dengan baris baru atau koma.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                disabled={saving}
                className="rounded-xl border border-slate-200 px-6 py-3.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Kembali
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-700 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-100 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        )}

        <p className="mt-5 text-xs leading-5 text-slate-400">
          Perubahan disimpan ke database LOKARA. Status publikasi usaha
          tidak diubah oleh formulir ini.
        </p>
      </div>
    </main>
  );
}

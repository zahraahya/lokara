
"use client";

import AccountMenu from "@/components/AccountMenu";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const IMAGE_BUCKET = "umkm-images";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const NEW_BUSINESS = "__new_business__";

const EMPTY_FORM = {
  name: "",
  category: "",
  description: "",
  location: "",
  maps_url: "",
  price_min: "",
  price_max: "",
  contact_whatsapp: "",
  contact_email: "",
  products: "",
  image_url: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

function getPriceDigits(value) {
  return String(value ?? "").replace(/\D/g, "");
}

function formatRupiah(value) {
  const digits = getPriceDigits(value);
  if (!digits) return "";
  return new Intl.NumberFormat("id-ID").format(Number(digits));
}

function parsePriceRange(value) {
  if (!value) return { min: "", max: "" };

  const numbers = String(value).match(/\d[\d.]*/g) || [];
  const parsed = numbers.map((item) => getPriceDigits(item));

  return {
    min: parsed[0] || "",
    max: parsed[1] || parsed[0] || "",
  };
}

function makePriceRange(min, max) {
  const minimum = getPriceDigits(min);
  const maximum = getPriceDigits(max);

  if (!minimum && !maximum) return "";
  if (minimum && maximum) {
    return `Rp${formatRupiah(minimum)} - Rp${formatRupiah(maximum)}`;
  }
  if (minimum) return `Mulai Rp${formatRupiah(minimum)}`;
  return `Maksimal Rp${formatRupiah(maximum)}`;
}

function getStorageObjectPath(imageUrl) {
  if (!imageUrl || typeof imageUrl !== "string") return null;

  const marker = `/storage/v1/object/public/${IMAGE_BUCKET}/`;
  const index = imageUrl.indexOf(marker);

  if (index === -1) return null;

  try {
    return decodeURIComponent(imageUrl.slice(index + marker.length));
  } catch {
    return imageUrl.slice(index + marker.length);
  }
}

function getImageExtension(file) {
  const extension = file.name.split(".").pop()?.toLowerCase();

  if (extension && ["jpg", "jpeg", "png", "webp"].includes(extension)) {
    return extension === "jpeg" ? "jpg" : extension;
  }

  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  return "jpg";
}

function getMapsSearchUrl(location) {
  const query = String(location || "").trim();

  if (!query) return "";

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    query
  )}`;
}

function normalizeMapsUrl(value) {
  const url = String(value || "").trim();

  if (!url) return "";

  try {
    const parsed = new URL(url);

    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "";
    }

    return parsed.href;
  } catch {
    return "";
  }
}

function getBusinessForm(business) {
  if (!business) return { ...EMPTY_FORM };

  const price = parsePriceRange(business.price_range);

  return {
    name: business.name || "",
    category: business.category || "",
    description: business.description || "",
    location: business.location || "",
    maps_url: business.maps_url || "",
    price_min: price.min,
    price_max: price.max,
    contact_whatsapp: business.contact_whatsapp || "",
    contact_email: business.contact_email || "",
    products: Array.isArray(business.products)
      ? business.products.join("\n")
      : business.products || "",
    image_url: business.image_url || "",
  };
}

export default function ProfilUsahaPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [businesses, setBusinesses] = useState([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState("");
  const [creatingBusiness, setCreatingBusiness] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const storageKey = user
    ? `lokara:selected-business:${user.id}`
    : "";

  const mapsSearchUrl = getMapsSearchUrl(form.location);
  const savedMapsUrl = normalizeMapsUrl(form.maps_url);

  const loadBusinesses = useCallback(async (currentUser) => {
    setLoading(true);
    setError("");

    try {
      const { data, error: queryError } = await supabase
        .from("umkm_businesses")
        .select(
          "id, owner_id, name, category, description, location, maps_url, price_range, contact_whatsapp, contact_email, products, image_url, status, created_at"
        )
        .eq("owner_id", currentUser.id)
        .order("created_at", { ascending: false });

      if (queryError) throw queryError;

      const rows = data || [];
      setBusinesses(rows);

      if (rows.length === 0) {
        setSelectedBusinessId("");
        setCreatingBusiness(true);
        setForm({ ...EMPTY_FORM });
        setImageFile(null);
        setImagePreview("");
        return;
      }

      let rememberedId = "";

      try {
        rememberedId =
          localStorage.getItem(
            `lokara:selected-business:${currentUser.id}`
          ) || "";
      } catch {
        rememberedId = "";
      }

      const chosen =
        rows.find(
          (business) => String(business.id) === String(rememberedId)
        ) || rows[0];

      setSelectedBusinessId(chosen.id);
      setCreatingBusiness(false);
      setForm(getBusinessForm(chosen));
      setImageFile(null);
      setImagePreview("");
    } catch (loadError) {
      console.error("Gagal memuat profil usaha:", loadError);
      setError(
        loadError.message ||
          "Profil usaha gagal dimuat. Periksa koneksi dan struktur database."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    let authSubscription;

    async function initialize() {
      try {
        const {
          data: sessionData,
          error: sessionError,
        } = await supabase.auth.getSession();

        if (!mounted) return;

        if (sessionError || !sessionData.session?.user) {
          router.replace("/login");
          return;
        }

        const currentUser = sessionData.session.user;

        const {
          data: profile,
          error: profileError,
        } = await supabase
          .from("profiles")
          .select("id, role")
          .eq("id", currentUser.id)
          .maybeSingle();

        if (!mounted) return;

        // Jika profil gagal diperiksa, akses ditolak.
        if (profileError) {
          console.error("Gagal memeriksa role pengguna:", profileError);
          router.replace("/umkm");
          return;
        }

        // Hanya pemilik UMKM yang boleh membuka halaman profil usaha.
        if (!profile || profile.role !== "pemilik_umkm") {
          router.replace("/umkm");
          return;
        }

        setUser(currentUser);
        await loadBusinesses(currentUser);
      } catch (initializationError) {
        console.error(
          "Gagal memeriksa sesi dan role:",
          initializationError
        );

        if (mounted) {
          router.replace("/umkm");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    initialize();

    const { data: authData } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return;

        if (!session?.user) {
          router.replace("/login");
        }
      }
    );

    authSubscription = authData.subscription;

    return () => {
      mounted = false;
      authSubscription?.unsubscribe();
    };
  }, [router, loadBusinesses]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setError("");
    setNotice("");
  }

  function clearImageSelection() {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setImageFile(null);
    setImagePreview("");
  }

  function handleBusinessChange(event) {
    const nextId = event.target.value;

    setError("");
    setNotice("");
    clearImageSelection();

    if (nextId === NEW_BUSINESS) {
      setSelectedBusinessId("");
      setCreatingBusiness(true);
      setForm({ ...EMPTY_FORM });
      return;
    }

    const selected = businesses.find(
      (business) => String(business.id) === String(nextId)
    );

    if (!selected) return;

    setSelectedBusinessId(selected.id);
    setCreatingBusiness(false);
    setForm(getBusinessForm(selected));

    if (user) {
      try {
        localStorage.setItem(storageKey, String(selected.id));
      } catch {
        // Penyimpanan pilihan di browser bersifat opsional.
      }
    }
  }

  function handleAddBusiness() {
    setError("");
    setNotice("");
    clearImageSelection();
    setSelectedBusinessId("");
    setCreatingBusiness(true);
    setForm({ ...EMPTY_FORM });
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setNotice("");

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Format foto harus JPG, PNG, atau WEBP.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Ukuran foto maksimal 5 MB.");
      event.target.value = "";
      return;
    }

    clearImageSelection();
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function uploadImageIfNeeded() {
    if (!imageFile || !user) return form.image_url || "";

    setUploading(true);

    try {
      const extension = getImageExtension(imageFile);
      const filePath = `${user.id}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 9)}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from(IMAGE_BUCKET)
        .upload(filePath, imageFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: imageFile.type,
        });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from(IMAGE_BUCKET)
        .getPublicUrl(filePath);

      return data.publicUrl;
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!user) {
      setError("Sesi login tidak ditemukan. Silakan masuk kembali.");
      return;
    }

    setError("");
    setNotice("");

    const businessName = form.name.trim();
    const category = form.category.trim();
    const location = form.location.trim();

    if (!businessName || !category || !location) {
      setError("Nama usaha, kategori, dan lokasi wajib diisi.");
      return;
    }

    const minimum = getPriceDigits(form.price_min);
    const maximum = getPriceDigits(form.price_max);

    if (minimum && maximum && Number(maximum) < Number(minimum)) {
      setError("Harga maksimal tidak boleh lebih kecil dari harga minimal.");
      return;
    }

    if (creatingBusiness && !imageFile && !form.image_url) {
      setError("Tambahkan foto usaha terlebih dahulu.");
      return;
    }

    const normalizedMapsUrl = normalizeMapsUrl(form.maps_url);

    if (form.maps_url.trim() && !normalizedMapsUrl) {
      setError(
        "Tautan Google Maps harus berupa URL yang valid, diawali http:// atau https://."
      );
      return;
    }

    setSaving(true);

    let uploadedImageUrl = "";
    let savedSuccessfully = false;

    try {
      uploadedImageUrl = await uploadImageIfNeeded();

      const products = form.products
        .split(/\n|,/)
        .map((item) => item.trim())
        .filter(Boolean);

      const businessPayload = {
        name: businessName,
        category,
        description: form.description.trim(),
        location,
        maps_url: normalizedMapsUrl,
        price_range: makePriceRange(minimum, maximum),
        contact_whatsapp: form.contact_whatsapp.trim(),
        contact_email: form.contact_email.trim(),
        products,
        image_url: uploadedImageUrl || form.image_url || null,
        status: "active",
        updated_at: new Date().toISOString(),
      };

      let savedBusiness;

      if (creatingBusiness) {
        const { data, error: insertError } = await supabase
          .from("umkm_businesses")
          .insert({
            ...businessPayload,
            owner_id: user.id,
          })
          .select(
            "id, owner_id, name, category, description, location, maps_url, price_range, contact_whatsapp, contact_email, products, image_url, status, created_at"
          )
          .single();

        if (insertError) throw insertError;

        savedBusiness = data;
      } else {
        if (!selectedBusinessId) {
          throw new Error(
            "Pilih usaha yang ingin diedit atau gunakan Tambah Bisnis Lain."
          );
        }

        const { data, error: updateError } = await supabase
          .from("umkm_businesses")
          .update(businessPayload)
          .eq("id", selectedBusinessId)
          .eq("owner_id", user.id)
          .select(
            "id, owner_id, name, category, description, location, maps_url, price_range, contact_whatsapp, contact_email, products, image_url, status, created_at"
          )
          .single();

        if (updateError) throw updateError;

        savedBusiness = data;
      }

      savedSuccessfully = true;

      const nextBusinesses = [
        savedBusiness,
        ...businesses.filter(
          (business) => String(business.id) !== String(savedBusiness.id)
        ),
      ];

      setBusinesses(nextBusinesses);
      setSelectedBusinessId(savedBusiness.id);
      setCreatingBusiness(false);
      setForm(getBusinessForm(savedBusiness));
      clearImageSelection();

      try {
        localStorage.setItem(storageKey, String(savedBusiness.id));
      } catch {
        // Tidak mengganggu proses penyimpanan jika localStorage tidak tersedia.
      }

      setNotice(
        creatingBusiness
          ? "Bisnis baru berhasil ditambahkan."
          : "Profil usaha berhasil diperbarui."
      );

      const oldImagePath = getStorageObjectPath(
        businesses.find(
          (business) => String(business.id) === String(savedBusiness.id)
        )?.image_url
      );

      const newImagePath = getStorageObjectPath(savedBusiness.image_url);

      if (oldImagePath && oldImagePath !== newImagePath && imageFile) {
        const { error: removeError } = await supabase.storage
          .from(IMAGE_BUCKET)
          .remove([oldImagePath]);

        if (removeError) {
          console.warn("Foto lama tidak dapat dihapus:", removeError.message);
        }
      }
    } catch (saveError) {
      console.error("Gagal menyimpan profil usaha:", saveError);

      if (uploadedImageUrl && !savedSuccessfully) {
        const uploadedPath = getStorageObjectPath(uploadedImageUrl);

        if (uploadedPath) {
          await supabase.storage
            .from(IMAGE_BUCKET)
            .remove([uploadedPath]);
        }
      }

      setError(
        saveError.message ||
          "Profil usaha gagal disimpan. Silakan coba kembali."
      );
    } finally {
      setSaving(false);
    }
  }

  const displayedImage = imagePreview || form.image_url;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          <p className="text-sm text-slate-500">
            Memeriksa akses dan memuat profil usaha...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f6f8fc] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 lg:px-8">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-lg font-black text-white">
              L
            </div>
            <div>
              <p className="text-lg font-black tracking-tight text-blue-950">
                LOKARA<span className="text-blue-600">.</span>
              </p>
              <p className="text-xs text-slate-500">
                Ekosistem UMKM Lokal
              </p>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-2 text-sm font-medium sm:gap-5">
            <Link
              href="/dashboard"
              className="rounded-lg px-3 py-2 text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
            >
              Dashboard
            </Link>
            <Link
              href="/umkm"
              className="rounded-lg px-3 py-2 text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
            >
              Jelajahi UMKM
            </Link>
            <Link
              href="/dashboard/kolaborasi"
              className="rounded-lg px-3 py-2 text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
            >
              Kolaborasi
            </Link>
            <Link
              href="/dashboard/asisten"
              className="rounded-lg px-3 py-2 text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
            >
              Asisten AI
            </Link>
            <AccountMenu />
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8 lg:py-12">
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <Link
              href="/dashboard"
              className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900"
            >
              <span aria-hidden="true">←</span> Kembali ke Dashboard
            </Link>

            <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-blue-600">
              Pengaturan Usaha
            </p>
            <h1 className="text-3xl font-black tracking-tight text-slate-950 md:text-4xl">
              Profil Usaha
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 md:text-base">
              Kelola identitas, informasi, kontak, foto, dan lokasi usahamu
              dalam satu tempat.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddBusiness}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-700/15 transition hover:bg-blue-800 md:self-auto"
          >
            <span className="text-lg leading-none">+</span>
            Tambah Bisnis Lain
          </button>
        </div>

        <section className="mb-6 rounded-2xl border border-blue-100 bg-blue-50/70 p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">Pilih usaha</h2>
              <p className="mt-1 text-sm text-slate-600">
                Kamu bisa berpindah usaha kapan saja tanpa kehilangan data
                usaha yang sudah tersimpan.
              </p>
            </div>
            <span className="rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700">
              {businesses.length} usaha terdaftar
            </span>
          </div>

          <select
            value={creatingBusiness ? NEW_BUSINESS : String(selectedBusinessId)}
            onChange={handleBusinessChange}
            className={inputClass}
            aria-label="Pilih usaha yang ingin dikelola"
          >
            <option value={NEW_BUSINESS}>＋ Tambah bisnis baru</option>
            {businesses.map((business) => (
              <option key={business.id} value={String(business.id)}>
                {business.name || "Usaha tanpa nama"}
              </option>
            ))}
          </select>

          {creatingBusiness && businesses.length > 0 && (
            <p className="mt-2 text-xs leading-5 text-slate-600">
              Mode tambah usaha aktif. Untuk kembali ke usaha sebelumnya,
              pilih nama usaha dari daftar di atas.
            </p>
          )}
        </section>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          >
            {notice}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <div className="mb-6">
                  <h2 className="text-lg font-bold text-slate-900">
                    Informasi Dasar
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Informasi utama yang akan ditampilkan pada profil usahamu.
                  </p>
                </div>

                <div className="space-y-5">
                  <div>
                    <label htmlFor="name" className={labelClass}>
                      Nama usaha <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="name"
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="Contoh: Kedai Kopi Senja"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="category" className={labelClass}>
                      Kategori usaha <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="category"
                      name="category"
                      value={form.category}
                      onChange={handleChange}
                      className={inputClass}
                      required
                    >
                      <option value="">Pilih kategori usaha</option>
                      <option value="Makanan dan Minuman">
                        Makanan dan Minuman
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
                    <label htmlFor="description" className={labelClass}>
                      Deskripsi usaha
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      rows={4}
                      className={inputClass}
                      placeholder="Ceritakan produk, keunggulan, dan cerita usahamu..."
                    />
                  </div>

                  <div>
                    <label htmlFor="location" className={labelClass}>
                      Alamat usaha <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="location"
                      name="location"
                      value={form.location}
                      onChange={handleChange}
                      rows={3}
                      className={inputClass}
                      placeholder="Nama jalan, desa/kelurahan, kecamatan, kota..."
                      required
                    />

                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      {mapsSearchUrl && (
                        <a
                          href={mapsSearchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
                        >
                          <span aria-hidden="true">↗</span>
                          Cari alamat di Google Maps
                        </a>
                      )}

                      <p className="text-xs text-slate-500">
                        Pastikan alamat yang dimasukkan cukup jelas.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="maps_url" className={labelClass}>
                      Tautan lokasi Google Maps
                    </label>
                    <input
                      id="maps_url"
                      name="maps_url"
                      type="url"
                      value={form.maps_url}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="https://maps.app.goo.gl/..."
                    />
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      Salin tautan berbagi dari Google Maps dan tempelkan di
                      sini. Tautan ini disimpan pada profil usaha.
                    </p>

                    {savedMapsUrl && (
                      <a
                        href={savedMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-2 break-all text-sm font-bold text-blue-700 underline decoration-blue-300 underline-offset-4 hover:text-blue-900"
                      >
                        Buka lokasi usaha di Google Maps
                        <span aria-hidden="true">↗</span>
                      </a>
                    )}
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <div className="mb-6">
                  <h2 className="text-lg font-bold text-slate-900">
                    Informasi Produk dan Harga
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Masukkan kisaran harga dan daftar produk yang ditawarkan.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="price_min" className={labelClass}>
                      Harga minimum (Rp)
                    </label>
                    <input
                      id="price_min"
                      name="price_min"
                      inputMode="numeric"
                      value={formatRupiah(form.price_min)}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          price_min: getPriceDigits(event.target.value),
                        }))
                      }
                      className={inputClass}
                      placeholder="10.000"
                    />
                  </div>

                  <div>
                    <label htmlFor="price_max" className={labelClass}>
                      Harga maksimum (Rp)
                    </label>
                    <input
                      id="price_max"
                      name="price_max"
                      inputMode="numeric"
                      value={formatRupiah(form.price_max)}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          price_max: getPriceDigits(event.target.value),
                        }))
                      }
                      className={inputClass}
                      placeholder="100.000"
                    />
                  </div>
                </div>

                <div className="mt-5">
                  <label htmlFor="products" className={labelClass}>
                    Daftar produk atau layanan
                  </label>
                  <textarea
                    id="products"
                    name="products"
                    value={form.products}
                    onChange={handleChange}
                    rows={5}
                    className={inputClass}
                    placeholder={"Contoh:\nKopi susu gula aren\nRoti bakar\nPaket sarapan"}
                  />
                  <p className="mt-2 text-xs text-slate-500">
                    Pisahkan setiap produk dengan baris baru atau koma.
                  </p>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <div className="mb-6">
                  <h2 className="text-lg font-bold text-slate-900">
                    Informasi Kontak
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Kontak yang dapat digunakan pelanggan untuk menghubungi
                    usahamu.
                  </p>
                </div>

                <div className="space-y-5">
                  <div>
                    <label htmlFor="contact_whatsapp" className={labelClass}>
                      Nomor WhatsApp
                    </label>
                    <input
                      id="contact_whatsapp"
                      name="contact_whatsapp"
                      type="tel"
                      value={form.contact_whatsapp}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="Contoh: 081234567890"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact_email" className={labelClass}>
                      Email usaha
                    </label>
                    <input
                      id="contact_email"
                      name="contact_email"
                      type="email"
                      value={form.contact_email}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="usaha@email.com"
                    />
                  </div>
                </div>
              </section>
            </div>

            <aside className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">
                  Foto Usaha
                </h2>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Gunakan foto yang jelas agar pelanggan lebih mudah mengenali
                  usahamu.
                </p>

                <div className="mt-5 overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50">
                  {displayedImage ? (
                    <img
                      src={displayedImage}
                      alt="Foto usaha"
                      className="h-56 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-56 flex-col items-center justify-center px-5 text-center">
                      <span className="mb-3 text-4xl" aria-hidden="true">
                        ▧
                      </span>
                      <p className="text-sm font-semibold text-slate-700">
                        Belum ada foto usaha
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        JPG, PNG, atau WEBP · Maksimal 5 MB
                      </p>
                    </div>
                  )}
                </div>

                <label
                  htmlFor="business_image"
                  className="mt-4 flex cursor-pointer items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-100"
                >
                  {imageFile ? "Ganti foto pilihan" : "Pilih foto usaha"}
                </label>
                <input
                  id="business_image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="sr-only"
                />

                {imageFile && (
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="truncate text-xs text-slate-500">
                      {imageFile.name}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        clearImageSelection();
                        const fileInput = document.getElementById(
                          "business_image"
                        );
                        if (fileInput) fileInput.value = "";
                      }}
                      className="shrink-0 text-xs font-semibold text-red-600 hover:text-red-800"
                    >
                      Batal
                    </button>
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-700 to-blue-950 p-5 text-white shadow-lg shadow-blue-900/10">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-200">
                  LOKARA
                </p>
                <h2 className="mt-3 text-xl font-bold leading-snug">
                  Usaha Lokal, Peluang Lebih Besar
                </h2>
                <p className="mt-3 text-sm leading-6 text-blue-100">
                  Lengkapi informasi usaha agar calon pelanggan lebih mudah
                  menemukan dan mengenal produkmu.
                </p>
                <Link
                  href="/umkm"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-blue-800 transition hover:bg-blue-50"
                >
                  Lihat Jelajahi UMKM <span aria-hidden="true">→</span>
                </Link>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-bold text-slate-900">
                  Status penyimpanan
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {creatingBusiness
                    ? "Kamu sedang mengisi profil usaha baru. Usaha akan tersimpan setelah tombol simpan ditekan."
                    : "Perubahan akan diterapkan pada usaha yang sedang dipilih setelah kamu menyimpan profil."}
                </p>
              </section>
            </aside>
          </div>

          <div className="sticky bottom-0 z-30 mt-6 flex flex-col-reverse gap-3 border-t border-slate-200 bg-white/95 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Batal / Kembali
            </Link>

            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving || uploading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  {uploading ? "Mengunggah foto..." : "Menyimpan..."}
                </>
              ) : creatingBusiness ? (
                "Simpan Bisnis Baru"
              ) : (
                "Simpan Perubahan"
              )}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

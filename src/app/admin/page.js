
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const EMPTY_DIRECTORY = {
  id: "",
  slug: "",
  name: "",
  category: "Makanan & Minuman",
  description: "",
  location: "",
  price_range: "",
  contact_whatsapp: "",
  products: "",
  operating_hours: "",
  social_media: "",
  consent_verified: false,
  is_published: false,
  image_url: "",
};

const EMPTY_BUSINESS = {
  id: "",
  name: "",
  category: "Makanan & Minuman",
  description: "",
  location: "",
  price_range: "",
  contact_whatsapp: "",
  contact_email: "",
  products: "",
  image_url: "",
  status: "active",
};

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const buttonClass =
  "rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50";

const str = (value) => (value == null ? "" : String(value));

function arrayToText(value) {
  if (Array.isArray(value)) return value.map(str).join("\n");
  if (value == null) return "";
  return String(value);
}

function textToArray(value) {
  if (Array.isArray(value)) {
    return value.map(str).map((item) => item.trim()).filter(Boolean);
  }

  return str(value)
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeDirectory(item = {}) {
  return {
    ...EMPTY_DIRECTORY,
    ...item,
    id: str(item.id),
    slug: str(item.slug),
    name: str(item.name),
    category: str(item.category) || "Lainnya",
    description: str(item.description),
    location: str(item.location),
    price_range: str(item.price_range),
    contact_whatsapp: str(item.contact_whatsapp),
    products: arrayToText(item.products),
    operating_hours: str(item.operating_hours),
    social_media: str(item.social_media),
    consent_verified: item.consent_verified === true,
    is_published: item.is_published === true,
    image_url: str(item.image_url),
  };
}

function normalizeBusiness(item = {}) {
  return {
    ...EMPTY_BUSINESS,
    ...item,
    id: str(item.id),
    name: str(item.name),
    category: str(item.category) || "Lainnya",
    description: str(item.description),
    location: str(item.location),
    price_range: str(item.price_range),
    contact_whatsapp: str(item.contact_whatsapp),
    contact_email: str(item.contact_email),
    products: arrayToText(item.products),
    image_url: str(item.image_url),
    status: str(item.status) || "active",
  };
}

function makeSlug(value) {
  return str(value)
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default function AdminPage() {
  const router = useRouter();

  const [directory, setDirectory] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [formType, setFormType] = useState("");
  const [editingId, setEditingId] = useState("");
  const [directoryForm, setDirectoryForm] = useState({
    ...EMPTY_DIRECTORY,
  });
  const [businessForm, setBusinessForm] = useState({
    ...EMPTY_BUSINESS,
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  // Gabungkan data dari dua tabel tanpa memindahkan data sumber.
  const allRecords = useMemo(() => {
    const directoryRecords = directory.map((item) => ({
      ...normalizeDirectory(item),
      source: "directory",
      recordKey: `directory-${item.id}`,
      created_at: item.created_at || "",
    }));

    const businessRecords = businesses.map((item) => ({
      ...normalizeBusiness(item),
      source: "business",
      recordKey: `business-${item.id}`,
      created_at: item.created_at || "",
    }));

    return [...directoryRecords, ...businessRecords].sort((a, b) => {
      const aTime = a.created_at
        ? new Date(a.created_at).getTime()
        : 0;
      const bTime = b.created_at
        ? new Date(b.created_at).getTime()
        : 0;

      return bTime - aTime;
    });
  }, [directory, businesses]);

  const filteredRecords = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return allRecords;

    return allRecords.filter((item) =>
      [
        item.name,
        item.category,
        item.location,
        item.description,
        item.slug,
        item.contact_whatsapp,
        item.contact_email,
      ]
        .map(str)
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [allRecords, search]);

  const publishedCount = directory.filter(
    (item) =>
      item.consent_verified === true &&
      item.is_published === true
  ).length;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      setAdminEmail(str(user.email));

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (profile?.role !== "admin") {
        router.replace("/");
        return;
      }

      setAuthorized(true);

      // Kedua tabel tetap dimuat dalam satu halaman admin.
      const [dirResult, bizResult] = await Promise.all([
        supabase
          .from("umkm_directory")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("umkm_businesses")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      if (dirResult.error) {
        throw new Error(
          `Gagal memuat direktori UMKM: ${dirResult.error.message}`
        );
      }

      if (bizResult.error) {
        throw new Error(
          `Gagal memuat data akun pemilik: ${bizResult.error.message}`
        );
      }

      setDirectory(dirResult.data || []);
      setBusinesses(bizResult.data || []);
    } catch (err) {
      setError(err?.message || "Gagal memuat data UMKM.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function goToHome() {
    router.push("/");
  }

  function resetForm() {
    setFormType("");
    setEditingId("");
    setDirectoryForm({ ...EMPTY_DIRECTORY });
    setBusinessForm({ ...EMPTY_BUSINESS });
    setImageFile(null);
    setImagePreview("");
  }

  function openDirectoryEdit(item) {
    const normalized = normalizeDirectory(item);

    setEditingId(normalized.id);
    setDirectoryForm(normalized);
    setBusinessForm({ ...EMPTY_BUSINESS });
    setImageFile(null);
    setImagePreview(normalized.image_url);
    setFormType("directory");
    setError("");
    setNotice("");
  }

  function openBusinessEdit(item) {
    const normalized = normalizeBusiness(item);

    setEditingId(normalized.id);
    setBusinessForm(normalized);
    setDirectoryForm({ ...EMPTY_DIRECTORY });
    setImageFile(null);
    setImagePreview(normalized.image_url);
    setFormType("business");
    setError("");
    setNotice("");
  }

  function openNewDirectory() {
    setEditingId("");
    setDirectoryForm({ ...EMPTY_DIRECTORY });
    setBusinessForm({ ...EMPTY_BUSINESS });
    setImageFile(null);
    setImagePreview("");
    setFormType("directory");
    setError("");
    setNotice("");
  }

  function updateField(field, value) {
    if (formType === "directory") {
      setDirectoryForm((current) => ({
        ...current,
        [field]: value,
      }));
    } else {
      setBusinessForm((current) => ({
        ...current,
        [field]: value,
      }));
    }
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0] || null;
    setError("");

    if (!file) {
      setImageFile(null);
      setImagePreview(
        formType === "directory"
          ? directoryForm.image_url
          : businessForm.image_url
      );
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Format foto harus JPG, PNG, atau WEBP.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran foto maksimal 5 MB.");
      event.target.value = "";
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function uploadImage() {
    const currentImage =
      formType === "directory"
        ? directoryForm.image_url
        : businessForm.image_url;

    if (!imageFile) return currentImage || "";

    const extension =
      imageFile.name.split(".").pop()?.toLowerCase() || "jpg";

    const path = `admin/${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("umkm-images")
      .upload(path, imageFile, {
        cacheControl: "3600",
        upsert: false,
        contentType: imageFile.type,
      });

    if (uploadError) {
      throw new Error(`Gagal mengunggah foto: ${uploadError.message}`);
    }

    return supabase.storage
      .from("umkm-images")
      .getPublicUrl(path).data.publicUrl;
  }

  async function handleSaveDirectory(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const name = directoryForm.name.trim();
      const location = directoryForm.location.trim();

      if (!name || !location) {
        throw new Error("Nama usaha dan lokasi wajib diisi.");
      }

      const imageUrl = await uploadImage();

      const payload = {
        name,
        slug: makeSlug(directoryForm.slug || name),
        category: directoryForm.category.trim() || "Lainnya",
        description: directoryForm.description.trim(),
        location,
        price_range: directoryForm.price_range.trim(),
        contact_whatsapp: directoryForm.contact_whatsapp.trim(),
        products: textToArray(directoryForm.products),
        operating_hours: directoryForm.operating_hours.trim(),
        social_media: directoryForm.social_media.trim(),
        consent_verified: directoryForm.consent_verified === true,
        is_published:
          directoryForm.consent_verified === true &&
          directoryForm.is_published === true,
        image_url: imageUrl,
      };

      const result = editingId
        ? await supabase
            .from("umkm_directory")
            .update(payload)
            .eq("id", editingId)
            .select()
            .single()
        : await supabase
            .from("umkm_directory")
            .insert(payload)
            .select()
            .single();

      if (result.error) {
        throw new Error(
          `Gagal menyimpan direktori: ${result.error.message}`
        );
      }

      setNotice(
        editingId
          ? "Perubahan direktori berhasil disimpan."
          : "UMKM berhasil ditambahkan ke direktori."
      );

      resetForm();
      await loadData();
    } catch (err) {
      setError(err?.message || "Gagal menyimpan direktori.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveBusiness(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      if (!editingId) {
        throw new Error("Pilih data akun pemilik yang ingin diedit.");
      }

      const name = businessForm.name.trim();
      const location = businessForm.location.trim();

      if (!name || !location) {
        throw new Error("Nama usaha dan lokasi wajib diisi.");
      }

      const imageUrl = await uploadImage();

      const payload = {
        name,
        category: businessForm.category.trim() || "Lainnya",
        description: businessForm.description.trim(),
        location,
        price_range: businessForm.price_range.trim(),
        contact_whatsapp: businessForm.contact_whatsapp.trim(),
        contact_email: businessForm.contact_email.trim(),
        products: textToArray(businessForm.products),
        image_url: imageUrl,
        status: businessForm.status || "active",
      };

      const { error: updateError } = await supabase
        .from("umkm_businesses")
        .update(payload)
        .eq("id", editingId);

      if (updateError) {
        throw new Error(
          `Gagal memperbarui data usaha: ${updateError.message}`
        );
      }

      setNotice("Data usaha dari akun pemilik berhasil diperbarui.");

      resetForm();
      await loadData();
    } catch (err) {
      setError(
        err?.message || "Gagal memperbarui data akun pemilik."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item) {
    const sourceName =
      item.source === "directory"
        ? "direktori UMKM"
        : "data usaha akun pemilik";

    if (
      !window.confirm(
        `Hapus "${item.name}" dari ${sourceName}? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      return;
    }

    setError("");
    setNotice("");

    const table =
      item.source === "directory"
        ? "umkm_directory"
        : "umkm_businesses";

    const { error: deleteError } = await supabase
      .from(table)
      .delete()
      .eq("id", item.id);

    if (deleteError) {
      setError(`Gagal menghapus data: ${deleteError.message}`);
      return;
    }

    setNotice(`${item.name} berhasil dihapus dari ${sourceName}.`);

    if (
      editingId === str(item.id) &&
      ((item.source === "directory" && formType === "directory") ||
        (item.source === "business" && formType === "business"))
    ) {
      resetForm();
    }

    await loadData();
  }

  async function togglePublication(item) {
    if (!item.consent_verified && !item.is_published) {
      setError(
        "Publikasi tidak dapat diaktifkan sebelum persetujuan pemilik terverifikasi."
      );
      return;
    }

    const { error: updateError } = await supabase
      .from("umkm_directory")
      .update({
        is_published: !item.is_published,
      })
      .eq("id", item.id);

    if (updateError) {
      setError(
        `Gagal memperbarui publikasi: ${updateError.message}`
      );
      return;
    }

    setError("");
    setNotice(
      item.is_published
        ? "Publikasi UMKM dinonaktifkan."
        : "UMKM berhasil dipublikasikan."
    );

    await loadData();
  }

  async function handleLogout() {
    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      setError(`Gagal keluar dari akun: ${logoutError.message}`);
      return;
    }

    router.replace("/login");
  }

  if (loading && !authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="font-bold text-slate-700">
            Memuat Admin Workspace...
          </p>
        </div>
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-red-700">
            {error || "Memeriksa akses administrator..."}
          </p>

          <button
            type="button"
            onClick={() => router.replace("/login")}
            className={`${buttonClass} mt-4 bg-blue-700 text-white`}
          >
            Kembali ke login
          </button>

          <button
            type="button"
            onClick={goToHome}
            className={`${buttonClass} mt-4 w-full border border-slate-200 bg-white text-slate-700`}
          >
            ← Kembali ke Beranda
          </button>
        </div>
      </main>
    );
  }

  const isDirectoryForm = formType === "directory";
  const currentForm = isDirectoryForm
    ? directoryForm
    : businessForm;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        {/* SIDEBAR: SATU MENU UTAMA */}
        <aside className="hidden w-72 shrink-0 flex-col border-r border-slate-200 bg-white p-6 lg:flex">
          <a href="/" className="text-2xl font-black text-blue-800">
            LOKARA<span className="text-blue-400">.</span>
          </a>

          <p className="mt-1 text-xs uppercase tracking-widest text-slate-400">
            Admin Workspace
          </p>

          <button
            type="button"
            onClick={goToHome}
            className={`${buttonClass} mt-7 w-full border border-slate-200 bg-white text-left text-slate-700 hover:bg-slate-50`}
          >
            ← Kembali ke Beranda
          </button>

          <p className="mb-3 mt-8 text-xs font-bold uppercase tracking-widest text-slate-400">
            Menu utama
          </p>

          <div className="rounded-xl bg-blue-50 px-4 py-3 text-sm font-bold text-blue-800">
            ▦ Direktori UMKM
          </div>

          <p className="mt-3 px-2 text-xs leading-5 text-slate-500">
            Kelola seluruh data usaha lokal dalam satu halaman,
            termasuk data yang berasal dari akun pemilik.
          </p>

          <div className="mt-auto border-t border-slate-100 pt-5">
            <p className="truncate text-sm font-bold">{adminEmail}</p>

            <p className="mt-1 text-xs text-slate-500">
              Administrator
            </p>

            <button
              type="button"
              onClick={handleLogout}
              className={`${buttonClass} mt-4 w-full border border-slate-200 text-left text-slate-600 hover:bg-slate-50`}
            >
              ↪ Keluar dari akun
            </button>
          </div>
        </aside>

        <section className="min-w-0 flex-1 p-4 sm:p-6 lg:p-10">
          {/* HEADER */}
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
                Workspace / Admin
              </p>

              <h1 className="mt-2 text-2xl font-black sm:text-3xl">
                Direktori UMKM
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Kelola seluruh usaha lokal LOKARA dari satu halaman.
                Data direktori dan data usaha dari akun pemilik tetap
                tersimpan di tabel masing-masing.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={goToHome}
                className={`${buttonClass} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`}
              >
                ← Kembali ke Beranda
              </button>

              <a
                href="/umkm"
                target="_blank"
                rel="noreferrer"
                className={`${buttonClass} border border-slate-200 bg-white text-slate-700`}
              >
                Lihat situs ↗
              </a>

              <button
                type="button"
                onClick={loadData}
                disabled={loading}
                className={`${buttonClass} border border-slate-200 bg-white text-slate-700`}
              >
                {loading ? "Memuat..." : "↻ Muat ulang"}
              </button>
            </div>
          </header>

          {/* STATISTIK */}
          <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
            {[
              ["Total UMKM", allRecords.length],
              ["Direktori / Excel", directory.length],
              ["Data akun pemilik", businesses.length],
              ["Dipublikasikan", publishedCount],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <p className="text-xs font-semibold text-slate-500">
                  {label}
                </p>

                <p className="mt-3 text-3xl font-black">{value}</p>
              </div>
            ))}
          </div>

          {/* NOTIFIKASI */}
          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              {error}

              <button
                type="button"
                onClick={() => setError("")}
                className="ml-3 font-bold"
              >
                Tutup
              </button>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
            >
              {notice}

              <button
                type="button"
                onClick={() => setNotice("")}
                className="ml-3 font-bold"
              >
                Tutup
              </button>
            </div>
          )}

          {/* DIREKTORI UMKM */}
          <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold">Semua data UMKM</h2>

                <p className="mt-1 text-sm text-slate-500">
                  Data direktori dan data usaha dari akun pemilik
                  ditampilkan dalam satu daftar.
                </p>
              </div>

              <button
                type="button"
                onClick={openNewDirectory}
                className={`${buttonClass} bg-blue-700 text-white hover:bg-blue-800`}
              >
                + Tambah UMKM
              </button>
            </div>

            {/* PENCARIAN */}
            <div className="border-b border-slate-100 p-4">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama, kategori, lokasi..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            {/* FORM TAMBAH / EDIT */}
            {formType && (
              <form
                onSubmit={
                  isDirectoryForm
                    ? handleSaveDirectory
                    : handleSaveBusiness
                }
                className="border-b border-blue-100 bg-blue-50/40 p-5 sm:p-6"
              >
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
                      {editingId ? "Edit data UMKM" : "Tambah data UMKM"}
                    </p>

                    <h3 className="mt-1 text-xl font-black">
                      {editingId
                        ? "Perbarui informasi usaha"
                        : "Usaha baru"}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Sumber data:{" "}
                      <strong>
                        {isDirectoryForm
                          ? "Direktori UMKM"
                          : "Akun pemilik UMKM"}
                      </strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-sm font-semibold text-slate-500"
                  >
                    Tutup
                  </button>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <label className="text-sm font-bold">
                    Nama usaha *
                    <input
                      required
                      value={str(currentForm.name)}
                      onChange={(event) =>
                        updateField("name", event.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  {isDirectoryForm && (
                    <label className="text-sm font-bold">
                      Slug URL
                      <input
                        value={str(directoryForm.slug)}
                        onChange={(event) =>
                          updateField("slug", event.target.value)
                        }
                        className={inputClass}
                        placeholder="nama-usaha"
                      />
                    </label>
                  )}

                  <label className="text-sm font-bold">
                    Kategori
                    <select
                      value={str(currentForm.category)}
                      onChange={(event) =>
                        updateField("category", event.target.value)
                      }
                      className={inputClass}
                    >
                      <option>Makanan & Minuman</option>
                      <option>Kuliner</option>
                      <option>Minuman</option>
                      <option>Fashion</option>
                      <option>Florist & Hadiah</option>
                      <option>Kerajinan</option>
                      <option>Jasa</option>
                      <option>Pendidikan</option>
                      <option>Kecantikan</option>
                      <option>Lainnya</option>
                    </select>
                  </label>

                  <label className="text-sm font-bold">
                    Lokasi *
                    <input
                      required
                      value={str(currentForm.location)}
                      onChange={(event) =>
                        updateField("location", event.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="text-sm font-bold">
                    Rentang harga
                    <input
                      value={str(currentForm.price_range)}
                      onChange={(event) =>
                        updateField("price_range", event.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="text-sm font-bold">
                    WhatsApp
                    <input
                      value={str(currentForm.contact_whatsapp)}
                      onChange={(event) =>
                        updateField("contact_whatsapp", event.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  {!isDirectoryForm && (
                    <label className="text-sm font-bold">
                      Email kontak
                      <input
                        type="email"
                        value={str(businessForm.contact_email)}
                        onChange={(event) =>
                          updateField("contact_email", event.target.value)
                        }
                        className={inputClass}
                      />
                    </label>
                  )}

                  <label className="text-sm font-bold md:col-span-2">
                    Deskripsi
                    <textarea
                      rows={3}
                      value={str(currentForm.description)}
                      onChange={(event) =>
                        updateField("description", event.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="text-sm font-bold md:col-span-2">
                    Produk atau layanan
                    <textarea
                      rows={4}
                      value={arrayToText(currentForm.products)}
                      onChange={(event) =>
                        updateField("products", event.target.value)
                      }
                      className={inputClass}
                      placeholder={"Satu produk per baris, misalnya:\nLumpia\nNasi goreng"}
                    />

                    <span className="mt-1 block text-xs font-normal text-slate-500">
                      Tulis satu produk per baris. Data akan dikonversi
                      menjadi array saat disimpan.
                    </span>
                  </label>

                  {isDirectoryForm && (
                    <>
                      <label className="text-sm font-bold">
                        Jam operasional
                        <input
                          value={str(directoryForm.operating_hours)}
                          onChange={(event) =>
                            updateField("operating_hours", event.target.value)
                          }
                          className={inputClass}
                        />
                      </label>

                      <label className="text-sm font-bold">
                        Media sosial
                        <input
                          value={str(directoryForm.social_media)}
                          onChange={(event) =>
                            updateField("social_media", event.target.value)
                          }
                          className={inputClass}
                        />
                      </label>
                    </>
                  )}

                  {!isDirectoryForm && (
                    <label className="text-sm font-bold">
                      Status profil
                      <select
                        value={str(businessForm.status) || "active"}
                        onChange={(event) =>
                          updateField("status", event.target.value)
                        }
                        className={inputClass}
                      >
                        <option value="active">Aktif</option>
                        <option value="inactive">Tidak aktif</option>
                      </select>
                    </label>
                  )}

                  {/* FOTO USAHA */}
                  <label className="text-sm font-bold md:col-span-2">
                    Foto usaha
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageChange}
                      className="mt-2 block w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"
                    />

                    <span className="mt-1 block text-xs font-normal text-slate-500">
                      JPG, PNG, atau WEBP. Maksimal 5 MB.
                    </span>

                    {(imagePreview || str(currentForm.image_url)) && (
                      <img
                        src={imagePreview || str(currentForm.image_url)}
                        alt="Pratinjau foto usaha"
                        className="mt-3 h-32 w-32 rounded-xl border object-cover"
                      />
                    )}
                  </label>

                  {/* KHUSUS DIREKTORI */}
                  {isDirectoryForm && (
                    <>
                      <label className="flex items-start gap-3 rounded-xl border bg-white p-4 md:col-span-2">
                        <input
                          type="checkbox"
                          checked={directoryForm.consent_verified === true}
                          onChange={(event) =>
                            updateField("consent_verified", event.target.checked)
                          }
                          className="mt-1 h-4 w-4 accent-blue-700"
                        />

                        <span>
                          <span className="block text-sm font-bold">
                            Persetujuan publikasi terverifikasi
                          </span>

                          <span className="mt-1 block text-xs font-normal text-slate-500">
                            Aktifkan hanya jika izin pemilik usaha sudah diperoleh.
                          </span>
                        </span>
                      </label>

                      <label className="flex items-start gap-3 rounded-xl border bg-white p-4 md:col-span-2">
                        <input
                          type="checkbox"
                          checked={directoryForm.is_published === true}
                          onChange={(event) =>
                            updateField("is_published", event.target.checked)
                          }
                          className="mt-1 h-4 w-4 accent-blue-700"
                        />

                        <span>
                          <span className="block text-sm font-bold">
                            Tampilkan di Jelajahi UMKM
                          </span>

                          <span className="mt-1 block text-xs font-normal text-slate-500">
                            Publikasi hanya aktif jika izin pemilik sudah terverifikasi.
                          </span>
                        </span>
                      </label>
                    </>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={saving}
                    className={`${buttonClass} border border-slate-200 bg-white`}
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className={`${buttonClass} bg-blue-700 text-white hover:bg-blue-800`}
                  >
                    {saving
                      ? "Menyimpan..."
                      : editingId
                        ? "Simpan perubahan"
                        : "Tambah UMKM"}
                  </button>
                </div>
              </form>
            )}

            {/* TABEL GABUNGAN */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Usaha</th>
                    <th className="px-5 py-4">Kategori / lokasi</th>
                    <th className="px-5 py-4">Sumber data</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Tanggal</th>
                    <th className="px-5 py-4">Aksi</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((item) => (
                    <tr
                      key={item.recordKey}
                      className="align-top hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-5">
                        <div className="flex items-start gap-3">
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={str(item.name)}
                              className="h-12 w-12 shrink-0 rounded-xl border object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xl">
                              🏪
                            </div>
                          )}

                          <div>
                            <p className="font-bold">
                              {item.name || "Tanpa nama"}
                            </p>

                            {item.source === "directory" && item.slug && (
                              <p className="mt-1 text-xs text-slate-400">
                                /{item.slug}
                              </p>
                            )}

                            {item.source === "business" && item.owner_id && (
                              <p className="mt-1 text-xs text-slate-400">
                                Pemilik: {str(item.owner_id).slice(0, 8)}…
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-5">
                        <p className="font-semibold">
                          {item.category || "Lainnya"}
                        </p>

                        <p className="mt-1 max-w-56 text-xs leading-5 text-slate-500">
                          {item.location || "Lokasi belum diisi"}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <span
                          className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${
                            item.source === "directory"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-violet-50 text-violet-700"
                          }`}
                        >
                          {item.source === "directory"
                            ? "Direktori / Excel"
                            : "Akun pemilik"}
                        </span>
                      </td>

                      <td className="px-5 py-5">
                        <span className="text-xs font-semibold text-slate-600">
                          {item.source === "directory"
                            ? item.consent_verified && item.is_published
                              ? "Dipublikasikan"
                              : "Tidak dipublikasikan"
                            : item.status === "active"
                              ? "Aktif"
                              : item.status || "Tidak aktif"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-5 text-xs text-slate-500">
                        {formatDate(item.created_at)}
                      </td>

                      <td className="px-5 py-5">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              item.source === "directory"
                                ? openDirectoryEdit(item)
                                : openBusinessEdit(item)
                            }
                            className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50"
                          >
                            Edit
                          </button>

                          {item.source === "directory" && (
                            <button
                              type="button"
                              onClick={() => togglePublication(item)}
                              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
                            >
                              {item.is_published
                                ? "Sembunyikan"
                                : "Publikasikan"}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {!filteredRecords.length && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-14 text-center text-sm text-slate-500"
                      >
                        {search
                          ? "Tidak ada UMKM yang sesuai dengan pencarian."
                          : "Belum ada data UMKM."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* FOOTER TABEL */}
            <div className="flex flex-col gap-2 border-t border-slate-100 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:justify-between">
              <p>
                Menampilkan {filteredRecords.length} dari {allRecords.length}{" "}
                data UMKM · Supabase
              </p>

              <p>LOKARA · Tumbuh bersama usaha lokal.</p>
            </div>
          </section>

          {/* FOOTER MOBILE */}
          <footer className="mt-6 flex flex-col items-center gap-2 text-center text-xs text-slate-400 lg:hidden">
            <p>{adminEmail}</p>
            <p>Administrator</p>

            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={goToHome}
                className={`${buttonClass} border border-slate-200 bg-white text-slate-700`}
              >
                ← Kembali ke Beranda
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className={`${buttonClass} border border-slate-200 bg-white text-slate-700`}
              >
                Keluar dari akun
              </button>
            </div>
          </footer>
        </section>
      </div>
    </main>
  );
}

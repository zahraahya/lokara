
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const DEMO_WHATSAPP = "6280000000000";

const DEMO_OPPORTUNITIES = [
  {
    id: "demo-1",
    title: "Mitra Reseller Produk Makanan",
    business: "Dapur Nusantara",
    category: "Kuliner",
    type: "Mencari Mitra",
    description:
      "Kami mencari mitra reseller untuk memperluas pemasaran produk makanan rumahan. Cocok untuk pemilik toko, reseller, atau pelaku usaha yang ingin bekerja sama.",
    location: "Semarang",
    status: "open",
    created_at: "2026-12-01T08:00:00.000Z",
    isDemo: true,
  },
  {
    id: "demo-2",
    title: "Kolaborasi Produk Hampers",
    business: "Kreasi Hadiah",
    category: "Kerajinan",
    type: "Menawarkan Kerja Sama",
    description:
      "Kami menawarkan kerja sama dengan UMKM makanan, kerajinan, dan produk lokal untuk membuat paket hampers yang menarik.",
    location: "Kudus",
    status: "open",
    created_at: "2026-12-02T08:00:00.000Z",
    isDemo: true,
  },
  {
    id: "demo-3",
    title: "Mitra Pemasaran Produk Fashion",
    business: "Loka Fashion",
    category: "Fashion",
    type: "Mencari Mitra",
    description:
      "Kami mencari mitra pemasaran untuk membantu memperluas jangkauan produk fashion lokal melalui media sosial dan jaringan penjualan.",
    location: "Semarang",
    status: "open",
    created_at: "2026-12-03T08:00:00.000Z",
    isDemo: true,
  },
  {
    id: "demo-4",
    title: "Kerja Sama Promosi Digital",
    business: "Digital Kreatif",
    category: "Jasa",
    type: "Menawarkan Kerja Sama",
    description:
      "Kami membuka peluang kolaborasi promosi digital bagi UMKM yang ingin meningkatkan jangkauan pemasaran dan memperkenalkan produknya secara daring.",
    location: "Demak",
    status: "open",
    created_at: "2026-12-04T08:00:00.000Z",
    isDemo: true,
  },
  {
    id: "demo-5",
    title: "Mitra Distribusi Produk Minuman",
    business: "Segar Lokal",
    category: "Kuliner",
    type: "Mencari Mitra",
    description:
      "Kami mencari mitra distribusi untuk produk minuman lokal. Kami terbuka bekerja sama dengan toko, kantin, dan pelaku usaha lainnya.",
    location: "Jepara",
    status: "open",
    created_at: "2026-12-05T08:00:00.000Z",
    isDemo: true,
  },
  {
    id: "demo-6",
    title: "Kolaborasi Produk Kerajinan Lokal",
    business: "Karya Bumi",
    category: "Kerajinan",
    type: "Menawarkan Kerja Sama",
    description:
      "Kami ingin berkolaborasi dengan UMKM lokal untuk mengembangkan produk kerajinan dan memasarkannya melalui jaringan usaha bersama.",
    location: "Pati",
    status: "open",
    created_at: "2026-12-06T08:00:00.000Z",
    isDemo: true,
  },
];

const CATEGORIES = [
  "Semua Kategori",
  "Kuliner",
  "Fashion",
  "Kerajinan",
  "Jasa",
  "Pertanian",
  "Teknologi",
  "Lainnya",
];

const INITIAL_FORM = {
  title: "",
  business: "",
  category: "Kuliner",
  type: "Mencari Mitra",
  description: "",
  location: "",
};

function typeToDatabase(value) {
  if (value === "Mencari Mitra" || value === "need") {
    return "need";
  }

  if (
    value === "Menawarkan Kerja Sama" ||
    value === "offer"
  ) {
    return "offer";
  }

  return value;
}

function typeToDisplay(value) {
  if (value === "need") return "Mencari Mitra";
  if (value === "offer") return "Menawarkan Kerja Sama";
  return value || "Mencari Mitra";
}

function mapDatabaseOpportunity(row) {
  return {
    id: row.id,
    owner_id: row.owner_id,
    title: row.title || "Peluang Kolaborasi",
    business: row.business || "UMKM Lokal",
    category: row.category || "Lainnya",
    type: typeToDisplay(row.opportunity_type),
    description: row.description || "",
    location: row.location || "Lokasi tidak dicantumkan",
    contact_info: row.contact_info || "",
    status: row.status || "open",
    created_at: row.created_at,
    isDemo: false,
  };
}

function formatDate(value) {
  if (!value) return "Tanggal tidak tersedia";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Tanggal tidak tersedia";
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function getErrorMessage(error) {
  if (!error) return "Terjadi kesalahan yang tidak diketahui.";
  if (typeof error === "string") return error;
  if (error.message) return error.message;
  return "Terjadi kesalahan. Silakan coba lagi.";
}

function getInitials(value) {
  return (value || "UMKM")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

// Kontak demo memakai nomor dummy, bukan kontak UMKM sungguhan.
function getWhatsAppUrl(item) {
  let phone = DEMO_WHATSAPP;

  if (!item.isDemo && item.contact_info) {
    const digits = String(item.contact_info).replace(/\D/g, "");

    // Jika database menyimpan nomor telepon yang masuk akal,
    // gunakan nomor tersebut. Jika tidak, gunakan nomor dummy.
    if (digits.length >= 10 && digits.length <= 15) {
      phone = digits.startsWith("0")
        ? `62${digits.slice(1)}`
        : digits;
    }
  }

  const message = encodeURIComponent(
    `Halo ${item.business}, saya menemukan peluang "${item.title}" di LOKARA. Saya tertarik untuk berdiskusi lebih lanjut mengenai kerja sama ini.`
  );

  return `https://wa.me/${phone}?text=${message}`;
}

export default function KolaborasiPage() {
  const router = useRouter();

  const [opportunities, setOpportunities] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] =
    useState("Semua Kategori");
  const [typeFilter, setTypeFilter] = useState("Semua");
  const [selectedOpportunity, setSelectedOpportunity] =
    useState(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);

  const [loading, setLoading] = useState(true);
  const [accessChecked, setAccessChecked] = useState(false);
  const [isOwner, setIsOwner] = useState(false);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [user, setUser] = useState(null);

  const loadOpportunities = useCallback(async () => {
    setLoading(true);
    setAccessChecked(false);
    setErrorMessage("");

    if (!supabase) {
      setLoading(false);
      setAccessChecked(true);
      setErrorMessage("Koneksi Supabase belum tersedia.");
      router.replace("/login");
      return;
    }

    try {
      const {
        data: { user: currentUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!currentUser) {
        setUser(null);
        router.replace("/login");
        return;
      }

      setUser(currentUser);

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", currentUser.id)
          .maybeSingle();

      if (profileError) throw profileError;

      if (profile?.role !== "pemilik_umkm") {
        setIsOwner(false);
        setOpportunities([]);
        setSelectedOpportunity(null);
        setShowForm(false);
        router.replace("/umkm");
        return;
      }

      setIsOwner(true);
      setAccessChecked(true);

      const { data, error } = await supabase
        .from("collaboration_opportunities")
        .select(
          "id, owner_id, title, category, description, opportunity_type, contact_info, status, created_at, business, location"
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      const databaseData = (data || []).map(
        mapDatabaseOpportunity
      );

      setOpportunities([
        ...databaseData,
        ...DEMO_OPPORTUNITIES,
      ]);
    } catch (error) {
      console.error("Gagal memuat halaman kolaborasi:", error);
      setOpportunities([]);
      setErrorMessage(
        `Data gagal dimuat: ${getErrorMessage(error)}`
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadOpportunities();
  }, [loadOpportunities]);

  const filteredOpportunities = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return opportunities.filter((item) => {
      const matchesSearch =
        !keyword ||
        [
          item.title,
          item.business,
          item.category,
          item.description,
          item.location,
        ].some((value) =>
          String(value || "").toLowerCase().includes(keyword)
        );

      const matchesCategory =
        categoryFilter === "Semua Kategori" ||
        item.category === categoryFilter;

      const matchesType =
        typeFilter === "Semua" || item.type === typeFilter;

      return matchesSearch && matchesCategory && matchesType;
    });
  }, [opportunities, search, categoryFilter, typeFilter]);

  function updateForm(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function openForm() {
    if (!isOwner) {
      router.replace("/umkm");
      return;
    }

    setForm(INITIAL_FORM);
    setSuccessMessage("");
    setErrorMessage("");
    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!isOwner) {
      router.replace("/umkm");
      return;
    }

    if (!supabase) {
      setErrorMessage("Koneksi Supabase belum tersedia.");
      return;
    }

    if (
      !form.title.trim() ||
      !form.business.trim() ||
      !form.description.trim() ||
      !form.location.trim()
    ) {
      setErrorMessage("Lengkapi semua kolom yang wajib diisi.");
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user: currentUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!currentUser) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", currentUser.id)
          .maybeSingle();

      if (profileError) throw profileError;

      if (profile?.role !== "pemilik_umkm") {
        router.replace("/umkm");
        return;
      }

      const payload = {
        owner_id: currentUser.id,
        title: form.title.trim(),
        category: form.category,
        description: form.description.trim(),
        opportunity_type: typeToDatabase(form.type),
        contact_info: null,
        business: form.business.trim(),
        location: form.location.trim(),
      };

      const { data, error } = await supabase
        .from("collaboration_opportunities")
        .insert(payload)
        .select(
          "id, owner_id, title, category, description, opportunity_type, contact_info, status, created_at, business, location"
        )
        .single();

      if (error) throw error;

      const newOpportunity = mapDatabaseOpportunity(data);

      setOpportunities((previous) => [
        newOpportunity,
        ...previous,
      ]);

      setUser(currentUser);
      setShowForm(false);
      setForm(INITIAL_FORM);
      setSuccessMessage(
        "Peluang kolaborasi berhasil dipublikasikan!"
      );
    } catch (error) {
      console.error("Gagal menyimpan peluang:", error);
      setErrorMessage(
        `Peluang gagal disimpan: ${getErrorMessage(error)}`
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item) {
    if (!isOwner) {
      router.replace("/umkm");
      return;
    }

    if (!supabase) {
      setErrorMessage("Koneksi Supabase belum tersedia.");
      return;
    }

    if (item.isDemo) {
      setErrorMessage("Peluang demo tidak dapat dihapus.");
      return;
    }

    const confirmed = window.confirm(
      `Yakin ingin menghapus peluang "${item.title}"? Tindakan ini tidak dapat dibatalkan.`
    );

    if (!confirmed) return;

    try {
      setErrorMessage("");
      setSuccessMessage("");

      const {
        data: { user: currentUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!currentUser) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", currentUser.id)
          .maybeSingle();

      if (profileError) throw profileError;

      if (profile?.role !== "pemilik_umkm") {
        router.replace("/umkm");
        return;
      }

      if (item.owner_id !== currentUser.id) {
        setErrorMessage(
          "Kamu hanya dapat menghapus peluang yang kamu ajukan sendiri."
        );
        return;
      }

      setDeletingId(item.id);

      const { data, error } = await supabase
        .from("collaboration_opportunities")
        .delete()
        .eq("id", item.id)
        .eq("owner_id", currentUser.id)
        .select("id");

      if (error) throw error;

      if (!data || data.length === 0) {
        throw new Error(
          "Peluang tidak terhapus. Periksa kebijakan akses database."
        );
      }

      setOpportunities((previous) =>
        previous.filter((opportunity) => opportunity.id !== item.id)
      );

      setSelectedOpportunity((previous) =>
        previous?.id === item.id ? null : previous
      );

      setSuccessMessage("Peluang kolaborasi berhasil dihapus.");
    } catch (error) {
      console.error("Gagal menghapus peluang:", error);
      setErrorMessage(
        `Peluang gagal dihapus: ${getErrorMessage(error)}`
      );
    } finally {
      setDeletingId(null);
    }
  }

  const publishedCount = opportunities.filter(
    (item) => !item.isDemo
  ).length;

  if (!accessChecked || !isOwner) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-700" />
          <p className="mt-4 text-sm font-medium text-slate-600">
            Memeriksa akses akun...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      {/* NAVBAR */}
      <nav className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <a
            href="/"
            className="text-2xl font-black tracking-tight text-blue-700"
          >
            LOKARA<span className="text-slate-800">.</span>
          </a>

          <div className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="/umkm" className="transition hover:text-blue-700">
              Jelajahi UMKM
            </a>
            <a
              href="/kolaborasi"
              className="font-semibold text-blue-700"
            >
              Kolaborasi
            </a>
            <a href="/asisten" className="transition hover:text-blue-700">
              Asisten LOKARA
            </a>
          </div>

          <a
            href="/dashboard"
            className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            Dashboard
          </a>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-blue-700 to-indigo-800">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/4 h-72 w-72 rounded-full bg-cyan-300/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-[1.3fr_0.7fr] md:items-center md:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-blue-50">
              <span>🤝</span>
              Ruang Kolaborasi UMKM
            </span>

            <h1 className="mt-6 max-w-3xl text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl md:text-6xl">
              Bertumbuh Lebih Jauh, Bersama.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-8 text-blue-100 sm:text-lg">
              Temukan mitra usaha, bangun jaringan, dan ciptakan
              peluang kolaborasi baru bersama pelaku UMKM lainnya
              melalui LOKARA.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={openForm}
                className="rounded-xl bg-white px-6 py-3.5 font-bold text-blue-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50"
              >
                + Ajukan Kolaborasi
              </button>

              <a
                href="#daftar-kolaborasi"
                className="rounded-xl border border-white/30 px-6 py-3.5 font-semibold text-white transition hover:bg-white/10"
              >
                Jelajahi Peluang
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur">
              <div className="text-3xl">🔎</div>
              <p className="mt-5 text-3xl font-black text-white">
                {opportunities.length}
              </p>
              <p className="mt-1 text-sm leading-6 text-blue-100">
                Peluang ditampilkan
              </p>
            </div>

            <div className="mt-8 rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur">
              <div className="text-3xl">🌱</div>
              <p className="mt-5 text-3xl font-black text-white">
                {publishedCount}
              </p>
              <p className="mt-1 text-sm leading-6 text-blue-100">
                Data dari database
              </p>
            </div>

            <div className="col-span-2 rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur">
              <p className="font-semibold text-white">
                Satu kolaborasi, banyak kemungkinan.
              </p>
              <p className="mt-1 text-sm leading-6 text-blue-100">
                Temukan mitra yang tepat untuk memperluas jaringan
                dan mengembangkan usahamu.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* NOTIFIKASI */}
      <div className="mx-auto max-w-7xl px-5 pt-6 sm:px-8">
        {successMessage && (
          <div
            role="status"
            className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
          >
            ✅ {successMessage}
          </div>
        )}

        {errorMessage && !showForm && (
          <div
            role="alert"
            className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"
          >
            <p className="font-bold">Informasi</p>
            <p className="mt-1">{errorMessage}</p>
          </div>
        )}
      </div>

      {/* DAFTAR PELUANG */}
      <section
        id="daftar-kolaborasi"
        className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16"
      >
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-blue-700">
            Temukan Peluang
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            Jelajahi Kolaborasi
          </h2>
          <p className="mt-3 max-w-2xl leading-7 text-slate-600">
            Cari peluang yang sesuai dengan kebutuhan dan bidang
            usahamu.
          </p>
        </div>

        {/* TOMBOL TAMBAH PELUANG DI BAGIAN INI DIHAPUS */}

        <div className="mt-8 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_210px_220px]">
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg">
              🔍
            </span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari peluang, usaha, atau lokasi..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="Semua">Semua Jenis</option>
            <option value="Mencari Mitra">Mencari Mitra</option>
            <option value="Menawarkan Kerja Sama">
              Menawarkan Kerja Sama
            </option>
          </select>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            Menampilkan{" "}
            <span className="font-bold text-slate-900">
              {filteredOpportunities.length}
            </span>{" "}
            peluang
          </p>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setCategoryFilter("Semua Kategori");
              setTypeFilter("Semua");
            }}
            className="text-sm font-semibold text-blue-700 hover:text-blue-900"
          >
            Reset filter
          </button>
        </div>

        {loading ? (
          <div className="grid gap-5 py-12 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : filteredOpportunities.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="text-5xl">🔎</div>
            <h3 className="mt-4 text-xl font-bold text-slate-900">
              Peluang belum ditemukan
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              Coba gunakan kata kunci lain atau ubah filter
              pencarianmu.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategoryFilter("Semua Kategori");
                setTypeFilter("Semua");
              }}
              className="mt-5 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Tampilkan Semua
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredOpportunities.map((item) => (
              <article
                key={item.id}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-lg font-black text-blue-700">
                    {getInitials(item.business)}
                  </div>
                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                      item.type === "Mencari Mitra"
                        ? "bg-sky-50 text-sky-700"
                        : "bg-violet-50 text-violet-700"
                    }`}
                  >
                    {item.type}
                  </span>
                </div>

                <div className="mt-5 flex-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    {item.category}
                  </span>
                  <h3 className="mt-2 text-xl font-bold leading-snug text-slate-900 transition group-hover:text-blue-700">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm font-semibold text-slate-600">
                    {item.business}
                  </p>
                  <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">
                    {item.description}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-500">
                    📍 {item.location}
                  </span>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage("");
                        setSelectedOpportunity(item);
                      }}
                      className="text-sm font-bold text-blue-700 transition hover:text-blue-900"
                    >
                      Lihat Detail →
                    </button>

                    {user &&
                      !item.isDemo &&
                      item.owner_id === user.id && (
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => handleDelete(item)}
                          className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {deletingId === item.id
                            ? "Menghapus..."
                            : "Hapus"}
                        </button>
                      )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <a href="/" className="text-xl font-black text-blue-700">
            LOKARA<span className="text-slate-800">.</span>
          </a>
          <p className="text-sm text-slate-500">
            Menghubungkan UMKM, membuka peluang pertumbuhan.
          </p>
          <p className="text-xs text-slate-400">© 2026 LOKARA</p>
        </div>
      </footer>

      {/* MODAL DETAIL */}
      {selectedOpportunity && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedOpportunity(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="detail-title"
            className="my-auto w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-xl font-black text-blue-700">
                {getInitials(selectedOpportunity.business)}
              </div>
              <button
                type="button"
                aria-label="Tutup detail"
                onClick={() => setSelectedOpportunity(null)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-600 hover:bg-slate-200"
              >
                ×
              </button>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                {selectedOpportunity.category}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
                {selectedOpportunity.type}
              </span>
            </div>

            <h2
              id="detail-title"
              className="mt-4 text-2xl font-black leading-tight text-slate-900 sm:text-3xl"
            >
              {selectedOpportunity.title}
            </h2>
            <p className="mt-2 font-semibold text-slate-600">
              {selectedOpportunity.business}
            </p>

            <div className="mt-6 space-y-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Tentang Peluang
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                  {selectedOpportunity.description}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Lokasi Usaha
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  📍 {selectedOpportunity.location}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Dipublikasikan
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  {formatDate(selectedOpportunity.created_at)}
                </p>
              </div>

              {selectedOpportunity.isDemo && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                  <p className="font-bold">Informasi demonstrasi</p>
                  <p className="mt-1">
                    Peluang ini merupakan data contoh. Tombol WhatsApp
                    menggunakan nomor dummy untuk pratinjau, bukan
                    kontak asli pemilik usaha.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-7 flex flex-col gap-3">
              <a
                href={getWhatsAppUrl(selectedOpportunity)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-center font-bold text-white transition hover:bg-emerald-700"
              >
                <span className="text-lg">✆</span>
                Hubungi via WhatsApp
              </a>

              {user &&
                !selectedOpportunity.isDemo &&
                selectedOpportunity.owner_id === user.id && (
                  <button
                    type="button"
                    disabled={deletingId === selectedOpportunity.id}
                    onClick={() => handleDelete(selectedOpportunity)}
                    className="w-full rounded-xl border border-red-200 px-5 py-3.5 font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingId === selectedOpportunity.id
                      ? "Menghapus..."
                      : "Hapus Peluang Ini"}
                  </button>
                )}

              <button
                type="button"
                onClick={() => setSelectedOpportunity(null)}
                className="w-full rounded-xl bg-blue-700 px-5 py-3.5 font-bold text-white transition hover:bg-blue-800"
              >
                Tutup Detail
              </button>
            </div>
          </section>
        </div>
      )}

      {/* MODAL AJUKAN KOLABORASI */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowForm(false);
              setErrorMessage("");
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="form-title"
            className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
                  Ruang Kolaborasi
                </p>
                <h2
                  id="form-title"
                  className="mt-2 text-2xl font-black text-slate-900"
                >
                  Ajukan Peluang
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Bagikan kebutuhan atau penawaran kerja sama agar
                  dapat ditemukan oleh UMKM lainnya.
                </p>
              </div>

              <button
                type="button"
                aria-label="Tutup formulir"
                disabled={saving}
                onClick={() => {
                  setShowForm(false);
                  setErrorMessage("");
                }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-600 hover:bg-slate-200 disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <div>
                <label
                  htmlFor="opportunity-title"
                  className="mb-2 block text-sm font-bold text-slate-800"
                >
                  Judul peluang *
                </label>
                <input
                  id="opportunity-title"
                  type="text"
                  required
                  maxLength={150}
                  value={form.title}
                  onChange={(event) =>
                    updateForm("title", event.target.value)
                  }
                  placeholder="Contoh: Mencari Mitra Reseller"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="business-name"
                  className="mb-2 block text-sm font-bold text-slate-800"
                >
                  Nama usaha *
                </label>
                <input
                  id="business-name"
                  type="text"
                  required
                  maxLength={150}
                  value={form.business}
                  onChange={(event) =>
                    updateForm("business", event.target.value)
                  }
                  placeholder="Masukkan nama usaha"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="opportunity-category"
                    className="mb-2 block text-sm font-bold text-slate-800"
                  >
                    Kategori *
                  </label>
                  <select
                    id="opportunity-category"
                    required
                    value={form.category}
                    onChange={(event) =>
                      updateForm("category", event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    {CATEGORIES.filter(
                      (category) => category !== "Semua Kategori"
                    ).map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="opportunity-type"
                    className="mb-2 block text-sm font-bold text-slate-800"
                  >
                    Jenis peluang *
                  </label>
                  <select
                    id="opportunity-type"
                    required
                    value={form.type}
                    onChange={(event) =>
                      updateForm("type", event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="Mencari Mitra">Mencari Mitra</option>
                    <option value="Menawarkan Kerja Sama">
                      Menawarkan Kerja Sama
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="opportunity-location"
                  className="mb-2 block text-sm font-bold text-slate-800"
                >
                  Lokasi usaha *
                </label>
                <input
                  id="opportunity-location"
                  type="text"
                  required
                  maxLength={150}
                  value={form.location}
                  onChange={(event) =>
                    updateForm("location", event.target.value)
                  }
                  placeholder="Contoh: Semarang, Jawa Tengah"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="opportunity-description"
                  className="mb-2 block text-sm font-bold text-slate-800"
                >
                  Deskripsi peluang *
                </label>
                <textarea
                  id="opportunity-description"
                  required
                  minLength={10}
                  maxLength={3000}
                  rows={5}
                  value={form.description}
                  onChange={(event) =>
                    updateForm("description", event.target.value)
                  }
                  placeholder="Jelaskan kebutuhan, bentuk kerja sama, dan mitra yang kamu cari..."
                  className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <p className="mt-1 text-right text-xs text-slate-400">
                  {form.description.length}/3000 karakter
                </p>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700"
                >
                  {errorMessage}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setShowForm(false);
                    setErrorMessage("");
                  }}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Publikasikan Peluang"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

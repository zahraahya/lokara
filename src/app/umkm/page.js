"use client";

import AccountMenu from "@/components/AccountMenu";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

const CATEGORIES = [
  "Semua",
  "Makanan & Minuman",
  "Minuman",
  "Florist & Hadiah",
  "Fashion",
  "Kerajinan",
  "Kecantikan",
  "Jasa",
  "Pertanian",
  "Perdagangan",
  "Lainnya",
];

const CATEGORY_META = {
  "Makanan & Minuman": {
    emoji: "🍜",
    image:
      "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1000&q=85",
  },
  Minuman: {
    emoji: "🥤",
    image:
      "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=1000&q=85",
  },
  "Florist & Hadiah": {
    emoji: "💐",
    image:
      "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=1000&q=85",
  },
  Fashion: {
    emoji: "🧵",
    image:
      "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1000&q=85",
  },
  Kerajinan: {
    emoji: "🎨",
    image:
      "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=1000&q=85",
  },
  Kecantikan: {
    emoji: "✦",
    image:
      "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1000&q=85",
  },
  Jasa: {
    emoji: "✳",
    image:
      "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1000&q=85",
  },
  Pertanian: {
    emoji: "🌱",
    image:
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1000&q=85",
  },
  Perdagangan: {
    emoji: "🏪",
    image:
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1000&q=85",
  },
  Lainnya: {
    emoji: "✳",
    image:
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1000&q=85",
  },
};

function normalizeCategory(value) {
  const raw = String(value || "").trim().toLowerCase();

  if (!raw) return "Lainnya";
  if (/florist|bunga|flower|hadiah/.test(raw)) {
    return "Florist & Hadiah";
  }
  if (
    /makanan|kuliner|food|fnb|seblak|dimsum|cireng|taichan|soto|lumpia|bakery|catering/.test(
      raw
    )
  ) {
    return "Makanan & Minuman";
  }
  if (/minuman|drink|beverage|es kelapa|kopi|teh/.test(raw)) {
    return "Minuman";
  }
  if (/fashion|busana|pakaian|baju/.test(raw)) {
    return "Fashion";
  }
  if (/kerajinan|kriya|handmade/.test(raw)) {
    return "Kerajinan";
  }
  if (/kecantikan|beauty|salon|skincare/.test(raw)) {
    return "Kecantikan";
  }
  if (/pertanian|petani|kebun|tanaman/.test(raw)) {
    return "Pertanian";
  }
  if (/perdagangan|toko|retail|dagang/.test(raw)) {
    return "Perdagangan";
  }
  if (/jasa|fotokopi|fotocopy|percetakan|printing|print|service/.test(raw)) {
    return "Jasa";
  }

  return CATEGORIES.includes(value) ? value : "Lainnya";
}

function normalizeProducts(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "string") return item.trim();

        if (item && typeof item === "object") {
          return String(
            item.name || item.title || item.product || ""
          ).trim();
        }

        return "";
      })
      .filter(Boolean);
  }

  if (typeof value === "string" && value.trim()) {
    return value
      .split(/[,;\n]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function normalizePhone(phone) {
  let number = String(phone || "").replace(/\D/g, "");

  if (!number) return "";
  if (number.startsWith("00")) number = number.slice(2);

  if (number.startsWith("0")) {
    number = `62${number.slice(1)}`;
  } else if (number.startsWith("8")) {
    number = `62${number}`;
  }

  if (
    !number.startsWith("62") ||
    number.length < 10 ||
    number.length > 15
  ) {
    return "";
  }

  return number;
}

function getWhatsAppUrl(phone, businessName) {
  const number = normalizePhone(phone);
  if (!number) return null;

  const message = encodeURIComponent(
    `Halo, saya menemukan ${businessName} melalui LOKARA. Saya ingin bertanya tentang produk atau layanan yang tersedia.`
  );

  return `https://wa.me/${number}?text=${message}`;
}

function formatAddressForMaps(location) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    location
  )}`;
}

function normalizeBusiness(row, source) {
  const category = normalizeCategory(row.category);

  return {
    ...row,
    id: String(row.id),
    source,
    key: `${source}:${row.id}`,
    name: String(row.name || "Usaha lokal").trim(),
    category,
    description: String(
      row.description || "Informasi usaha belum tersedia."
    ).trim(),
    location: String(
      row.location || "Lokasi belum dicantumkan"
    ).trim(),
    price: String(
      row.price_range || "Tanyakan harga kepada pemilik"
    ).trim(),
    contact_whatsapp: row.contact_whatsapp || "",
    products: normalizeProducts(row.products),
    operating_hours: row.operating_hours || "",
    social_media: row.social_media || "",
  };
}

export default function UmkmPage() {
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [warningMessage, setWarningMessage] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Semua");
  const [selected, setSelected] = useState(null);
  const [contactBusiness, setContactBusiness] = useState(null);
  const [saved, setSaved] = useState([]);
  const [userId, setUserId] = useState(null);
  const [favoriteBusy, setFavoriteBusy] = useState([]);
  const [toast, setToast] = useState("");

  const loadBusinesses = useCallback(async (isActive = () => true) => {
    setLoading(true);
    setErrorMessage("");
    setWarningMessage("");

    try {
      if (!supabase) {
        throw new Error(
          "Konfigurasi Supabase belum terbaca. Periksa .env.local."
        );
      }

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;
      if (!isActive()) return;

      const currentUser = session?.user || null;
      setUserId(currentUser?.id || null);

      const [directoryResult, accountResult] = await Promise.all([
        supabase
          .from("umkm_directory")
          .select(
            "id, slug, name, category, description, location, price_range, contact_whatsapp, products, operating_hours, social_media, created_at"
          )
          .eq("is_published", true)
          .eq("consent_verified", true)
          .order("name", { ascending: true }),

        supabase
          .from("umkm_businesses")
          .select(
            "id, name, category, description, location, price_range, contact_whatsapp, products, status, created_at"
          )
          .eq("status", "active")
          .order("created_at", { ascending: false }),
      ]);

      if (!isActive()) return;

      if (directoryResult.error && accountResult.error) {
        throw new Error(
          `Data UMKM gagal dimuat. ${directoryResult.error.message} ${accountResult.error.message}`
        );
      }

      const directoryRows = directoryResult.error
        ? []
        : directoryResult.data || [];

      const accountRows = accountResult.error
        ? []
        : accountResult.data || [];

      // Profil akun aktif didahulukan jika nama usaha duplikat.
      const combined = [
        ...accountRows.map((row) => normalizeBusiness(row, "managed")),
        ...directoryRows.map((row) => normalizeBusiness(row, "directory")),
      ];

      const seenNames = new Set();

      const uniqueBusinesses = combined.filter((business) => {
        const nameKey = business.name
          .toLocaleLowerCase("id-ID")
          .replace(/\s+/g, " ")
          .trim();

        if (seenNames.has(nameKey)) return false;

        seenNames.add(nameKey);
        return true;
      });

      setBusinesses(uniqueBusinesses);

      if (directoryResult.error) {
        setWarningMessage(
          "Direktori UMKM wawancara belum tersedia. Jalankan skrip penyiapan direktori di Supabase."
        );
      } else if (accountResult.error) {
        setWarningMessage(
          "Sebagian profil UMKM milik akun belum dapat dimuat. Direktori publik tetap ditampilkan."
        );
      }

      if (currentUser) {
        const [managedFavorites, directoryFavorites] =
          await Promise.all([
            supabase
              .from("umkm_favorites")
              .select("business_id")
              .eq("user_id", currentUser.id),

            supabase
              .from("umkm_directory_favorites")
              .select("directory_business_id")
              .eq("user_id", currentUser.id),
          ]);

        if (!isActive()) return;

        const favoriteKeys = [];

        if (!managedFavorites.error) {
          favoriteKeys.push(
            ...(managedFavorites.data || []).map(
              (item) => `managed:${item.business_id}`
            )
          );
        }

        if (!directoryFavorites.error) {
          favoriteKeys.push(
            ...(directoryFavorites.data || []).map(
              (item) => `directory:${item.directory_business_id}`
            )
          );
        }

        setSaved(favoriteKeys);

        if (managedFavorites.error || directoryFavorites.error) {
          setWarningMessage((current) =>
            current ||
            "Sebagian data favorit belum dapat dimuat. Periksa kebijakan RLS tabel favorit di Supabase."
          );
        }
      } else {
        setSaved([]);
      }
    } catch (error) {
      if (!isActive()) return;

      console.error("Gagal memuat direktori UMKM:", error);
      setErrorMessage(
        error?.message || "Direktori UMKM gagal dimuat. Silakan coba lagi."
      );
    } finally {
      if (isActive()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    loadBusinesses(() => active);

    return () => {
      active = false;
    };
  }, [loadBusinesses]);

  useEffect(() => {
    if (!selected && !contactBusiness) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setSelected(null);
        setContactBusiness(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selected, contactBusiness]);

  useEffect(() => {
    if (!toast) return undefined;

    const timeout = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const filteredBusinesses = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("id-ID");

    return businesses.filter((business) => {
      const matchesCategory =
        category === "Semua" || business.category === category;

      const searchable = [
        business.name,
        business.category,
        business.description,
        business.location,
        business.price,
        ...business.products,
      ]
        .join(" ")
        .toLocaleLowerCase("id-ID");

      return (
        matchesCategory &&
        (!keyword || searchable.includes(keyword))
      );
    });
  }, [businesses, category, search]);

  async function toggleSaved(business) {
    if (!userId) {
      window.location.assign("/login?next=%2Fumkm");
      return;
    }

    if (favoriteBusy.includes(business.key)) return;

    setFavoriteBusy((current) => [...current, business.key]);

    try {
      const isSaved = saved.includes(business.key);
      let result;

      if (business.source === "directory") {
        result = isSaved
          ? await supabase
              .from("umkm_directory_favorites")
              .delete()
              .eq("user_id", userId)
              .eq("directory_business_id", business.id)
          : await supabase
              .from("umkm_directory_favorites")
              .insert({
                user_id: userId,
                directory_business_id: business.id,
              });
      } else {
        result = isSaved
          ? await supabase
              .from("umkm_favorites")
              .delete()
              .eq("user_id", userId)
              .eq("business_id", business.id)
          : await supabase
              .from("umkm_favorites")
              .insert({
                user_id: userId,
                business_id: business.id,
              });
      }

      if (result.error) throw result.error;

      setSaved((current) =>
        isSaved
          ? current.filter((key) => key !== business.key)
          : [...current, business.key]
      );

      setToast(
        isSaved ? "Dihapus dari favorit." : "Disimpan ke favorit."
      );
    } catch (error) {
      console.error("Gagal memperbarui favorit:", error);

      setToast(
        "Favorit belum bisa diperbarui. Periksa izin tabel favorit di Supabase."
      );
    } finally {
      setFavoriteBusy((current) =>
        current.filter((key) => key !== business.key)
      );
    }
  }

  function resetFilters() {
    setSearch("");
    setCategory("Semua");
  }

  return (
    <main className="min-h-screen bg-[#f7f9fc] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <a
            href="/"
            aria-label="LOKARA, beranda"
            className="text-2xl font-black tracking-[-0.06em] text-[#10264a]"
          >
            LOKARA<span className="text-blue-600">.</span>
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-7 text-sm font-semibold md:flex"
          >
            <a href="/" className="text-slate-500 hover:text-blue-800">
              Beranda
            </a>
            <a
              href="/umkm"
              aria-current="page"
              className="text-blue-800"
            >
              Jelajahi UMKM
            </a>
            <a
              href="/kolaborasi"
              className="text-slate-500 hover:text-blue-800"
            >
              Kolaborasi
            </a>
            <a
              href="/asisten"
              className="text-slate-500 hover:text-blue-800"
            >
              Asisten AI
            </a>
          </nav>

          <AccountMenu />
        </div>

        <nav
          aria-label="Navigasi seluler"
          className="flex gap-5 overflow-x-auto border-t border-slate-100 px-4 py-3 text-sm font-semibold md:hidden"
        >
          <a href="/" className="shrink-0 text-slate-500">
            Beranda
          </a>
          <a
            href="/umkm"
            aria-current="page"
            className="shrink-0 text-blue-800"
          >
            Jelajahi UMKM
          </a>
          <a href="/kolaborasi" className="shrink-0 text-slate-500">
            Kolaborasi
          </a>
          <a href="/asisten" className="shrink-0 text-slate-500">
            Asisten AI
          </a>
        </nav>
      </header>

      <section className="relative overflow-hidden border-b border-blue-100 bg-white">
        <div className="absolute -right-28 -top-32 h-96 w-96 rounded-full bg-blue-100/70 blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 h-80 w-80 rounded-full bg-cyan-100/60 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 sm:px-6 md:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-900">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Direktori usaha lokal
            </p>

            <h1 className="mt-6 max-w-3xl text-4xl font-black leading-[1.08] tracking-[-0.045em] text-[#10264a] sm:text-5xl lg:text-6xl">
              Temukan usaha lokal yang tepat untuk kebutuhanmu.
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
              Jelajahi produk dan layanan UMKM sekitar Sekaran dan Semarang.
              Cari berdasarkan kategori, kenali detail usaha, lalu hubungi
              pemilik melalui kontak yang tersedia.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#daftar-umkm"
                className="inline-flex items-center justify-center rounded-xl bg-[#123b7a] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-950/15 transition hover:-translate-y-0.5 hover:bg-[#0e2f63]"
              >
                Jelajahi direktori ↓
              </a>
              <a
                href="/kolaborasi"
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50"
              >
                Temukan peluang kolaborasi ↗
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {[
              {
                title: "Kuliner",
                category: "Makanan & Minuman",
              },
              {
                title: "Florist",
                category: "Florist & Hadiah",
              },
              {
                title: "Fashion",
                category: "Fashion",
              },
              {
                title: "Jasa",
                category: "Jasa",
              },
            ].map((item) => {
              const meta = CATEGORY_META[item.category];

              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => {
                    setCategory(item.category);
                    document
                      .getElementById("daftar-umkm")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="group relative min-h-40 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-left"
                >
                  <img
                    src={meta.image}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                  <div className="relative flex min-h-40 flex-col justify-end p-4 text-white">
                    <span className="text-2xl">{meta.emoji}</span>
                    <span className="mt-2 font-bold">{item.title}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="daftar-umkm"
        className="mx-auto max-w-7xl scroll-mt-36 px-4 py-12 sm:px-6 md:py-16 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
              Jelajahi
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-[#10264a] sm:text-4xl">
              UMKM di sekitarmu
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
              Cari berdasarkan nama usaha, kategori, produk, layanan, atau
              lokasi.
            </p>
          </div>

          <p className="text-sm font-semibold text-slate-500">
            {loading
              ? "Memuat direktori…"
              : `${filteredBusinesses.length} usaha ditemukan`}
          </p>
        </div>

        <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_240px_auto]">
            <label className="relative block">
              <span className="sr-only">Cari UMKM</span>
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-slate-400">
                ⌕
              </span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari usaha, produk, atau lokasi…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />
            </label>

            <label>
              <span className="sr-only">Filter kategori</span>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              >
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item === "Semua" ? "Semua kategori" : item}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl border border-slate-200 px-4 py-3.5 text-sm font-bold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-800"
            >
              Reset filter
            </button>
          </div>

          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                aria-pressed={category === item}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                  category === item
                    ? "bg-[#123b7a] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-800"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {warningMessage && (
          <div
            role="status"
            className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"
          >
            {warningMessage}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm leading-6 text-rose-800"
          >
            <p className="font-bold">Direktori belum dapat dimuat.</p>
            <p className="mt-1">{errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-3 rounded-lg bg-rose-700 px-4 py-2 font-bold text-white hover:bg-rose-800"
            >
              Coba muat ulang
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-3xl border border-slate-200 bg-white"
              >
                <div className="h-44 animate-pulse bg-slate-100" />
                <div className="space-y-3 p-5">
                  <div className="h-4 w-1/3 animate-pulse rounded bg-slate-100" />
                  <div className="h-6 w-2/3 animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredBusinesses.length > 0 ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredBusinesses.map((business) => {
              const meta =
                CATEGORY_META[business.category] || CATEGORY_META.Lainnya;
              const isSaved = saved.includes(business.key);
              const busy = favoriteBusy.includes(business.key);

              return (
                <article
                  key={business.key}
                  className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/5"
                >
                  <div className="relative h-48 overflow-hidden bg-slate-100">
                    <img
                      src={meta.image}
                      alt={`Foto ilustratif kategori ${business.category}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-slate-950/10" />

                    <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-blue-950">
                      {business.category}
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleSaved(business)}
                      disabled={busy}
                      aria-label={
                        isSaved
                          ? `Hapus ${business.name} dari favorit`
                          : `Simpan ${business.name} ke favorit`
                      }
                      aria-pressed={isSaved}
                      className={`absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border shadow-sm transition ${
                        isSaved
                          ? "border-blue-800 bg-blue-800 text-white"
                          : "border-white/80 bg-white/95 text-slate-600 hover:border-blue-200 hover:text-blue-800"
                      }`}
                    >
                      {busy ? "…" : isSaved ? "♥" : "♡"}
                    </button>

                    <span className="absolute bottom-4 left-4 text-3xl">
                      {meta.emoji}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-800">
                        {business.source === "directory"
                          ? "Direktori LOKARA"
                          : "Profil pemilik"}
                      </span>
                    </div>

                    <h3 className="mt-4 text-xl font-black leading-snug tracking-tight text-[#10264a]">
                      {business.name}
                    </h3>

                    <p className="mt-2 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-slate-600">
                      {business.description}
                    </p>

                    <p className="mt-4 flex items-start gap-2 text-sm leading-6 text-slate-500">
                      <span aria-hidden="true">⌖</span>
                      <span className="line-clamp-2">{business.location}</span>
                    </p>

                    {business.products.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {business.products.slice(0, 3).map((product, index) => (
                          <span
                            key={`${business.key}-${index}`}
                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600"
                          >
                            {product}
                          </span>
                        ))}
                        {business.products.length > 3 && (
                          <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-500">
                            +{business.products.length - 3}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="mt-auto border-t border-slate-100 pt-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Kisaran harga
                      </p>
                      <p className="mt-1 text-sm font-bold text-blue-900">
                        {business.price}
                      </p>

                      <div className="mt-5 grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setSelected(business)}
                          className="rounded-xl border border-slate-200 px-3 py-3 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
                        >
                          Lihat detail
                        </button>
                        <button
                          type="button"
                          onClick={() => setContactBusiness(business)}
                          className="rounded-xl bg-[#123b7a] px-3 py-3 text-sm font-bold text-white transition hover:bg-[#0e2f63]"
                        >
                          Hubungi usaha
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center sm:px-12">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-3xl">
              ⌕
            </div>
            <h3 className="mt-5 text-xl font-black text-[#10264a]">
              Belum ada usaha yang cocok
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">
              Coba kata kunci atau kategori lain. Data baru akan muncul
              setelah profil usaha dipublikasikan atau dimasukkan ke direktori.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl bg-[#123b7a] px-5 py-3 text-sm font-bold text-white hover:bg-[#0e2f63]"
            >
              Tampilkan semua usaha
            </button>
          </div>
        )}
      </section>

      <section className="px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 rounded-[2rem] bg-[#10264a] px-6 py-8 text-white sm:px-10 md:flex-row md:items-center md:justify-between md:py-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-200">
              Tumbuh bersama
            </p>
            <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
              Punya usaha lokal? Bawa usahamu lebih dekat ke pelanggan.
            </h2>
            <p className="mt-3 text-sm leading-7 text-blue-100">
              Buat akun pemilik UMKM untuk mengelola profil dan menampilkan
              informasi usaha yang siap dipublikasikan.
            </p>
          </div>
          <a
            href="/login"
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-[#123b7a] transition hover:bg-blue-50"
          >
            Mulai dengan LOKARA →
          </a>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-5 py-7 text-center text-sm text-slate-500">
        <p className="font-bold text-[#10264a]">
          LOKARA<span className="text-blue-600">.</span>
        </p>
        <p className="mt-2">
          Ekosistem digital untuk UMKM lokal. Tumbuh bersama.
        </p>
      </footer>

      {selected && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0b1730]/55 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="business-detail-title"
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
          >
            <div className="relative flex min-h-40 items-center justify-between overflow-hidden bg-gradient-to-br from-blue-100 to-sky-50 px-6 py-7 sm:px-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">
                  {selected.category}
                </p>
                <h2
                  id="business-detail-title"
                  className="mt-2 text-2xl font-black tracking-tight text-[#10264a] sm:text-3xl"
                >
                  {selected.name}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  {selected.source === "directory"
                    ? "Direktori UMKM LOKARA"
                    : "Profil pemilik UMKM"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Tutup detail usaha"
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm hover:bg-slate-50"
              >
                ✕
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <p className="text-sm leading-7 text-slate-600">
                {selected.description}
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Kisaran harga
                  </p>
                  <p className="mt-2 text-sm font-bold text-[#10264a]">
                    {selected.price}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Jam operasional
                  </p>
                  <p className="mt-2 text-sm font-bold text-[#10264a]">
                    {selected.operating_hours || "Belum dicantumkan"}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-slate-200 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Lokasi
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-700">
                  {selected.location}
                </p>
                {selected.location &&
                  selected.location !== "Lokasi belum dicantumkan" && (
                    <a
                      href={formatAddressForMaps(selected.location)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex text-sm font-bold text-blue-800 hover:underline"
                    >
                      Lihat peta ↗
                    </a>
                  )}
              </div>

              {selected.products.length > 0 && (
                <div className="mt-5">
                  <h3 className="font-bold text-[#10264a]">
                    Produk atau layanan
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selected.products.map((product, index) => (
                      <span
                        key={`${selected.key}-${index}`}
                        className="rounded-full bg-slate-100 px-3 py-2 text-sm text-slate-700"
                      >
                        {product}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selected.social_media && (
                <p className="mt-5 text-sm leading-6 text-slate-600">
                  <span className="font-bold text-[#10264a]">
                    Media sosial/katalog:{" "}
                  </span>
                  {selected.social_media}
                </p>
              )}

              <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setContactBusiness(selected);
                    setSelected(null);
                  }}
                  className="rounded-xl bg-[#123b7a] px-5 py-3 text-sm font-bold text-white hover:bg-[#0e2f63]"
                >
                  Lihat kontak usaha
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {contactBusiness && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-[#0b1730]/60 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setContactBusiness(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-business-title"
            className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
                  Kontak usaha
                </p>
                <h2
                  id="contact-business-title"
                  className="mt-2 text-2xl font-black tracking-tight text-[#10264a]"
                >
                  {contactBusiness.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setContactBusiness(null)}
                aria-label="Tutup kontak"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <p className="mt-4 text-sm leading-7 text-slate-600">
              Hubungi pemilik untuk bertanya tentang ketersediaan produk,
              layanan, harga, atau cara pemesanan.
            </p>

            {getWhatsAppUrl(
              contactBusiness.contact_whatsapp,
              contactBusiness.name
            ) ? (
              <a
                href={getWhatsAppUrl(
                  contactBusiness.contact_whatsapp,
                  contactBusiness.name
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setContactBusiness(null)}
                className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-emerald-600 px-5 py-4 text-sm font-bold text-white transition hover:bg-emerald-700"
              >
                ☏ Lanjutkan ke WhatsApp
              </a>
            ) : (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-800">
                  Kontak WhatsApp belum tersedia
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Pemilik belum mencantumkan nomor WhatsApp yang valid.
                  Tidak ada nomor yang dibuat secara otomatis.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setContactBusiness(null)}
              className="mt-4 w-full rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
            >
              Tutup
            </button>
          </section>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-[80] -translate-x-1/2 rounded-xl bg-[#10264a] px-5 py-3 text-sm font-semibold text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </main>
  );
}
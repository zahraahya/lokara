
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const MapCanvas = dynamic(() => import("./MapCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[420px] items-center justify-center bg-slate-100 text-sm font-semibold text-slate-500">
      Menyiapkan peta...
    </div>
  ),
});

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

function normalizeCategory(value) {
  const raw = String(value || "").toLowerCase();

  if (/florist|bunga|flower|hadiah/.test(raw)) return "Florist & Hadiah";

  if (
    /makanan|kuliner|food|fnb|bakery|catering|seblak|soto|lumpia/.test(raw)
  ) {
    return "Makanan & Minuman";
  }

  if (/minuman|drink|beverage|kopi|teh/.test(raw)) return "Minuman";
  if (/fashion|busana|pakaian|baju/.test(raw)) return "Fashion";
  if (/kerajinan|kriya|handmade/.test(raw)) return "Kerajinan";
  if (/kecantikan|beauty|salon|skincare/.test(raw)) return "Kecantikan";
  if (/pertanian|petani|kebun|tanaman/.test(raw)) return "Pertanian";
  if (/perdagangan|toko|retail|dagang/.test(raw)) return "Perdagangan";

  if (/jasa|fotokopi|fotocopy|percetakan|printing|service/.test(raw)) {
    return "Jasa";
  }

  return CATEGORIES.includes(value) ? value : "Lainnya";
}

function normalizeBusiness(row, source) {
  return {
    id: String(row.id),
    key: `${source}:${row.id}`,
    source,
    name: String(row.name || "Usaha lokal").trim(),
    category: normalizeCategory(row.category),
    description: String(row.description || "").trim(),
    location: String(row.location || "").trim(),
  };
}

function mapsUrl(location) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    location
  )}`;
}

export default function PetaUMKMPage() {
  const [businesses, setBusinesses] = useState([]);
  const [coordinates, setCoordinates] = useState({});
  const [loading, setLoading] = useState(true);
  const [geocoding, setGeocoding] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Semua");
  const [selected, setSelected] = useState(null);

  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState("");
  const [authLoaded, setAuthLoaded] = useState(false);

  // Memuat akun dan role pengguna.
  useEffect(() => {
    let active = true;

    async function loadUserRole(currentUser) {
      if (!currentUser) {
        if (active) setUserRole("");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", currentUser.id)
        .maybeSingle();

      if (!active) return;

      if (profileError) {
        console.error("Gagal memuat role pengguna:", profileError);
        setUserRole("");
      } else {
        setUserRole(profile?.role || "");
      }
    }

    async function initializeUser() {
      const { data, error: authError } = await supabase.auth.getUser();

      if (!active) return;

      const currentUser = !authError ? data?.user || null : null;

      setUser(currentUser);
      await loadUserRole(currentUser);

      if (active) setAuthLoaded(true);
    }

    initializeUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;

      const currentUser = session?.user || null;
      setUser(currentUser);

      Promise.resolve().then(async () => {
        await loadUserRole(currentUser);
        if (active) setAuthLoaded(true);
      });
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  // Memuat data UMKM dari Supabase.
  const loadBusinesses = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      if (!supabase) {
        throw new Error("Koneksi Supabase belum tersedia.");
      }

      const [directoryResult, accountResult] = await Promise.all([
        supabase
          .from("umkm_directory")
          .select("id, name, category, description, location")
          .eq("is_published", true)
          .eq("consent_verified", true)
          .order("name", { ascending: true }),

        supabase
          .from("umkm_businesses")
          .select("id, name, category, description, location, status")
          .eq("status", "active")
          .order("created_at", { ascending: false }),
      ]);

      if (directoryResult.error && accountResult.error) {
        throw new Error(
          `${directoryResult.error.message}. ${accountResult.error.message}`
        );
      }

      const directoryRows = directoryResult.error
        ? []
        : directoryResult.data || [];

      const accountRows = accountResult.error
        ? []
        : accountResult.data || [];

      const combined = [
        ...accountRows.map((row) => normalizeBusiness(row, "managed")),
        ...directoryRows.map((row) => normalizeBusiness(row, "directory")),
      ];

      const seenNames = new Set();

      const unique = combined.filter((item) => {
        const name = item.name.toLowerCase().replace(/\s+/g, " ").trim();

        if (!name || seenNames.has(name)) return false;

        seenNames.add(name);
        return true;
      });

      setBusinesses(unique);

      if (directoryResult.error || accountResult.error) {
        setError(
          "Sebagian sumber data tidak dapat dimuat. Data dari sumber yang berhasil diakses tetap ditampilkan."
        );
      }
    } catch (err) {
      setError(err?.message || "Data UMKM gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBusinesses();
  }, [loadBusinesses]);

  // Mencari koordinat alamat untuk ditampilkan pada peta.
  useEffect(() => {
    let cancelled = false;

    async function locateBusinesses() {
      if (!businesses.length) {
        setCoordinates({});
        setGeocoding(false);
        return;
      }

      setGeocoding(true);
      setProgress("");

      let cache = {};

      try {
        cache = JSON.parse(
          window.localStorage.getItem("lokara-geocode-cache-v1") || "{}"
        );
      } catch {
        cache = {};
      }

      const locations = [
        ...new Set(
          businesses
            .map((item) => item.location.trim())
            .filter((location) => location.length >= 3)
        ),
      ];

      const found = {};
      let completed = 0;

      for (const location of locations) {
        if (cancelled) return;

        const key = location.toLowerCase();

        if (cache[key]) {
          found[key] = cache[key];
        } else {
          try {
            const response = await fetch(
              `/api/geocode?q=${encodeURIComponent(location)}`
            );

            if (response.ok) {
              const result = await response.json();

              if (
                Number.isFinite(result.lat) &&
                Number.isFinite(result.lng)
              ) {
                found[key] = {
                  lat: result.lat,
                  lng: result.lng,
                };

                cache[key] = found[key];
              }
            }
          } catch (err) {
            console.warn("Gagal mencari koordinat:", location, err);
          }
        }

        completed += 1;
        setProgress(`${completed} dari ${locations.length} alamat`);

        if (completed < locations.length) {
          await new Promise((resolve) => setTimeout(resolve, 1100));
        }
      }

      if (cancelled) return;

      try {
        window.localStorage.setItem(
          "lokara-geocode-cache-v1",
          JSON.stringify(cache)
        );
      } catch {
        // Peta tetap dapat digunakan tanpa cache browser.
      }

      setCoordinates(found);
      setGeocoding(false);
    }

    locateBusinesses();

    return () => {
      cancelled = true;
    };
  }, [businesses]);

  const locatedBusinesses = useMemo(() => {
    return businesses
      .filter((item) => {
        const key = item.location.toLowerCase();
        return Boolean(coordinates[key]);
      })
      .map((item) => ({
        ...item,
        ...coordinates[item.location.toLowerCase()],
      }));
  }, [businesses, coordinates]);

  const filteredBusinesses = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("id-ID");

    return locatedBusinesses.filter((item) => {
      const matchesCategory =
        category === "Semua" || item.category === category;

      const searchable = [
        item.name,
        item.category,
        item.location,
        item.description,
      ]
        .join(" ")
        .toLocaleLowerCase("id-ID");

      return matchesCategory && (!keyword || searchable.includes(keyword));
    });
  }, [locatedBusinesses, search, category]);

  const selectedBusiness =
    filteredBusinesses.find((item) => item.key === selected) || null;

  const navLinkClass =
    "whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-blue-50 hover:text-blue-800";

  return (
    <main className="min-h-screen bg-[#f7f9fc] text-slate-900">
      {/* NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-3 px-5 py-4 md:grid-cols-[1fr_auto_1fr]">
          <Link
            href="/"
            className="justify-self-center text-2xl font-black tracking-[-0.06em] text-[#10264a] md:justify-self-start"
          >
            LOKARA<span className="text-blue-600">.</span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="flex flex-wrap items-center justify-center gap-1 sm:gap-2"
          >
            <Link href="/" className={navLinkClass}>
              Beranda
            </Link>

            <Link href="/umkm" className={navLinkClass}>
              Jelajahi UMKM
            </Link>

            <Link
              href="/peta-umkm"
              aria-current="page"
              className="whitespace-nowrap rounded-lg bg-blue-50 px-3 py-2 text-sm font-bold text-blue-800"
            >
              Peta UMKM
            </Link>

            {user && authLoaded && (
              <Link href="/asisten" className={navLinkClass}>
                Asisten AI
              </Link>
            )}

            {user && authLoaded && userRole === "pemilik_umkm" && (
              <Link href="/kolaborasi" className={navLinkClass}>
                Kolaborasi
              </Link>
            )}
          </nav>

          <div className="hidden justify-self-end md:block">
            {user ? (
              <Link
                href={
                  userRole === "pemilik_umkm" ? "/dashboard" : "/"
                }
                className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-[#10264a] transition hover:border-blue-200 hover:bg-blue-50"
              >
                Akun Saya
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center rounded-xl bg-[#123b7a] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0e2f63]"
              >
                Masuk
              </Link>
            )}
          </div>

          <div className="flex justify-center md:hidden">
            {user ? (
              <Link
                href={
                  userRole === "pemilik_umkm" ? "/dashboard" : "/"
                }
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-[#10264a]"
              >
                Akun Saya
              </Link>
            ) : (
              <Link
                href="/login"
                className="rounded-xl bg-[#123b7a] px-4 py-2 text-sm font-bold text-white"
              >
                Masuk
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="border-b border-blue-100 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:py-14">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
            Direktori berbasis lokasi
          </p>

          <h1 className="mt-3 max-w-3xl text-3xl font-black tracking-tight text-[#10264a] sm:text-5xl">
            Temukan UMKM melalui peta.
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
            Jelajahi usaha lokal melalui penanda lokasi, kenali produk mereka,
            dan buka petunjuk arah menuju tempat usaha.
          </p>

          <Link
            href="/umkm"
            className="mt-6 inline-flex rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-900 transition hover:bg-blue-100"
          >
            Lihat direktori →
          </Link>
        </div>
      </section>

      {/* PENCARIAN DAN PETA */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[1fr_240px]">
          <label>
            <span className="mb-2 block text-xs font-bold text-slate-600">
              Cari usaha atau lokasi
            </span>

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Contoh: kopi, kerajinan, Sekaran..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
            />
          </label>

          <label>
            <span className="mb-2 block text-xs font-bold text-slate-600">
              Kategori
            </span>

            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            >
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item === "Semua" ? "Semua kategori" : item}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
            {error}
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_350px]">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4">
              <div>
                <h2 className="font-black text-[#10264a]">
                  Peta lokasi UMKM
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Klik pin untuk melihat detail usaha.
                </p>
              </div>

              <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-800">
                {filteredBusinesses.length} lokasi
              </span>
            </div>

            <div className="h-[480px] sm:h-[600px]">
              <MapCanvas
                businesses={filteredBusinesses}
                selected={selectedBusiness}
                onSelect={(item) => setSelected(item.key)}
              />
            </div>

            <div className="border-t border-slate-100 px-4 py-3 text-xs leading-5 text-slate-500">
              Peta © OpenStreetMap contributors. Akurasi pin bergantung pada
              alamat yang tersedia.
            </div>
          </section>

          {/* DAFTAR LOKASI */}
          <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-4">
              <h2 className="font-black text-[#10264a]">Daftar lokasi</h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Pilih usaha untuk memusatkan peta.
              </p>
            </div>

            {loading ? (
              <p className="p-5 text-sm text-slate-500">
                Memuat data UMKM...
              </p>
            ) : geocoding ? (
              <div className="p-5">
                <p className="text-sm font-semibold text-slate-700">
                  Menentukan koordinat alamat...
                </p>

                <p className="mt-2 text-xs text-slate-500">{progress}</p>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-1/2 animate-pulse rounded-full bg-blue-600" />
                </div>
              </div>
            ) : filteredBusinesses.length === 0 ? (
              <div className="p-6 text-center">
                <div className="text-3xl">⌖</div>

                <p className="mt-3 font-bold text-slate-800">
                  Belum ada lokasi yang ditemukan
                </p>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Coba kata kunci lain atau periksa kelengkapan alamat usaha.
                </p>

                <button
                  type="button"
                  onClick={loadBusinesses}
                  className="mt-4 rounded-xl bg-blue-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-900"
                >
                  Muat ulang data
                </button>
              </div>
            ) : (
              <div className="max-h-[650px] divide-y divide-slate-100 overflow-y-auto">
                {filteredBusinesses.map((item) => (
                  <button
                    type="button"
                    key={item.key}
                    onClick={() => setSelected(item.key)}
                    className={`block w-full p-4 text-left transition hover:bg-blue-50 ${
                      selected === item.key ? "bg-blue-50" : "bg-white"
                    }`}
                  >
                    <span className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-lg">
                        📍
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block font-bold text-[#10264a]">
                          {item.name}
                        </span>

                        <span className="mt-1 block text-xs font-semibold text-blue-700">
                          {item.category}
                        </span>

                        <span className="mt-2 block text-xs leading-5 text-slate-500">
                          {item.location}
                        </span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </aside>
        </div>

        {/* DETAIL USAHA */}
        {selectedBusiness && (
          <section className="mt-5 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
              Detail usaha terpilih
            </p>

            <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
              <div className="min-w-0">
                <h2 className="text-2xl font-black text-[#10264a]">
                  {selectedBusiness.name}
                </h2>

                <p className="mt-1 text-sm font-semibold text-blue-800">
                  {selectedBusiness.category}
                </p>

                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {selectedBusiness.description ||
                    "Deskripsi usaha belum tersedia."}
                </p>

                <p className="mt-3 text-sm leading-6 text-slate-600">
                  <strong className="text-slate-800">Alamat:</strong>{" "}
                  {selectedBusiness.location}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                <a
                  href={mapsUrl(selectedBusiness.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl bg-[#123b7a] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#0e2f63]"
                >
                  Petunjuk arah ↗
                </a>

                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Tutup
                </button>
              </div>
            </div>
          </section>
        )}
      </section>

      <footer className="border-t border-slate-200 bg-white px-5 py-7 text-center text-sm text-slate-500">
        <p className="font-black text-[#10264a]">
          LOKARA<span className="text-blue-600">.</span>
        </p>
        <p className="mt-2">Usaha lokal, peluang lebih besar.</p>
      </footer>
    </main>
  );
}

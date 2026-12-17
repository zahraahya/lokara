
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const FAVORITES_KEY = "lokara_umkm_favorites";

const styles = `
  .umkm-page { min-height: 100vh; background: #f7f9fc; color: #142b4a; }
  .umkm-container { width: min(1160px, calc(100% - 40px)); margin: 0 auto; }
  .umkm-nav { display:flex; align-items:center; justify-content:space-between; gap:20px; padding:22px 0; }
  .umkm-brand { font-size:22px; font-weight:850; letter-spacing:-1px; color:#123b70; text-decoration:none; flex-shrink:0; }
  .umkm-navlinks { display:flex; align-items:center; gap:22px; flex-wrap:wrap; }
  .umkm-navlinks a { color:#536780; text-decoration:none; font-size:14px; font-weight:650; transition:color .2s; }
  .umkm-navlinks a:hover { color:#1559a6; }
  .umkm-navlinks a.active { color:#1559a6; font-weight:850; }
  .umkm-account-actions { display:flex; align-items:center; gap:9px; flex-shrink:0; }
  .umkm-login { display:inline-flex; align-items:center; justify-content:center; border:1px solid #d8e2ef; border-radius:999px; padding:10px 17px; background:white; color:#123b70; font-size:13px; font-weight:750; text-decoration:none; white-space:nowrap; }
  .umkm-login.primary { background:#174b86; border-color:#174b86; color:white; }
  .umkm-hero { position:relative; overflow:hidden; padding:65px 50px; border-radius:28px; background:linear-gradient(120deg,#102f59,#1559a6 68%,#4e88cf); color:white; }
  .umkm-eyebrow { font-size:11px; font-weight:800; letter-spacing:2.5px; opacity:.8; }
  .umkm-hero h1 { max-width:720px; margin:18px 0; font-size:clamp(36px,5vw,62px); line-height:1.08; letter-spacing:-2px; }
  .umkm-hero p { max-width:620px; color:#e1edff; line-height:1.8; font-size:15px; }
  .umkm-pills { display:flex; gap:10px; flex-wrap:wrap; margin-top:25px; }
  .umkm-pill { padding:9px 13px; border:1px solid #ffffff45; border-radius:999px; font-size:12px; color:white; }
  .umkm-section { padding:58px 0 72px; }
  .umkm-section-top { display:flex; justify-content:space-between; align-items:flex-end; gap:20px; flex-wrap:wrap; margin-bottom:25px; }
  .umkm-eyebrow-blue { color:#3473b8; font-size:11px; font-weight:800; letter-spacing:2px; }
  .umkm-section h2 { margin:9px 0; font-size:clamp(28px,4vw,38px); letter-spacing:-1.2px; }
  .umkm-muted { color:#718198; line-height:1.7; font-size:14px; }
  .umkm-search { width:100%; max-width:420px; border:1px solid #dce5ef; background:white; border-radius:13px; padding:14px 16px; font-size:14px; color:#142b4a; outline:none; }
  .umkm-search:focus { border-color:#4385cf; box-shadow:0 0 0 3px #4385cf18; }
  .umkm-filters { display:flex; align-items:center; gap:9px; flex-wrap:wrap; margin:24px 0 28px; }
  .umkm-filter { cursor:pointer; border:1px solid #dce5ef; border-radius:999px; padding:10px 16px; background:white; color:#50627a; font-size:13px; font-weight:700; }
  .umkm-filter.active { background:#143f73; border-color:#143f73; color:white; }
  .umkm-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:22px; }
  .umkm-card { min-width:0; overflow:hidden; background:white; border:1px solid #e5ebf3; border-radius:19px; transition:transform .2s,box-shadow .2s; }
  .umkm-card:hover { transform:translateY(-3px); box-shadow:0 14px 35px #18375b0c; }
  .umkm-photo { height:210px; position:relative; overflow:hidden; background:#eaf1f9; }
  .umkm-photo img { width:100%; height:100%; object-fit:cover; display:block; }
  .umkm-photo-placeholder { height:100%; display:flex; align-items:center; justify-content:center; flex-direction:column; gap:8px; color:#6683a8; background:linear-gradient(135deg,#eaf2fb,#dce8f7); }
  .umkm-photo-placeholder span:first-child { font-size:42px; }
  .umkm-category { position:absolute; top:13px; left:13px; border-radius:999px; background:#ffffffed; padding:7px 11px; color:#254e7f; font-size:11px; font-weight:800; }
  .umkm-fav { position:absolute; top:11px; right:11px; display:grid; place-items:center; width:37px; height:37px; border:0; border-radius:50%; background:#ffffffed; cursor:pointer; color:#23466f; font-size:20px; }
  .umkm-fav.selected { color:#d43f67; }
  .umkm-card-content { padding:19px; }
  .umkm-card h3 { margin:0 0 9px; font-size:19px; letter-spacing:-.3px; overflow-wrap:anywhere; }
  .umkm-location { color:#72839a; font-size:12px; margin-bottom:12px; }
  .umkm-description { color:#62748b; font-size:13px; line-height:1.75; min-height:45px; overflow-wrap:anywhere; }
  .umkm-price { margin:14px 0; font-size:13px; color:#244d7c; font-weight:800; }
  .umkm-card-actions { display:flex; gap:9px; margin-top:16px; }
  .umkm-button { display:inline-flex; justify-content:center; align-items:center; gap:7px; border-radius:10px; padding:11px 13px; font-size:12px; font-weight:800; text-decoration:none; cursor:pointer; border:1px solid #dbe5f1; background:white; color:#244b7b; }
  .umkm-button.primary { background:#174b86; border-color:#174b86; color:white; }
  .umkm-button:disabled { opacity:.55; cursor:not-allowed; }
  .umkm-card-actions .umkm-button { flex:1; }
  .umkm-state { border:1px solid #e1e9f3; background:white; border-radius:16px; padding:34px 22px; text-align:center; color:#64768d; line-height:1.8; overflow-wrap:anywhere; }
  .umkm-retry { margin-top:15px; }
  .umkm-footer { border-top:1px solid #e2e9f2; background:white; padding:30px 0; }
  .umkm-footer-inner { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; }
  .umkm-footer p { color:#75849a; font-size:12px; margin:6px 0 0; }
  .umkm-modal-backdrop { position:fixed; inset:0; z-index:50; display:flex; align-items:center; justify-content:center; padding:20px; background:#0b1e35a8; overflow-y:auto; }
  .umkm-modal { position:relative; width:min(680px,100%); max-height:90vh; overflow:auto; border-radius:22px; background:white; }
  .umkm-modal-photo { height:260px; background:#eaf1f9; }
  .umkm-modal-photo img { width:100%; height:100%; object-fit:cover; display:block; }
  .umkm-modal-body { padding:26px; }
  .umkm-modal-body h2 { font-size:28px; margin:8px 0 12px; overflow-wrap:anywhere; }
  .umkm-modal-close { position:absolute; top:13px; right:13px; z-index:2; width:39px; height:39px; border:0; border-radius:50%; background:white; color:#18385d; font-size:22px; cursor:pointer; }
  .umkm-detail-row { padding:14px 0; border-bottom:1px solid #e8eef5; }
  .umkm-detail-label { color:#8190a3; font-size:11px; font-weight:800; letter-spacing:1px; text-transform:uppercase; margin-bottom:6px; }
  .umkm-detail-value { color:#354d69; font-size:14px; line-height:1.8; white-space:pre-wrap; overflow-wrap:anywhere; }
  .umkm-detail-value a { color:#1559a6; }
  @media(max-width:1050px) {
    .umkm-nav { flex-wrap:wrap; }
    .umkm-navlinks { order:3; width:100%; justify-content:center; padding-top:8px; }
    .umkm-account-actions { margin-left:auto; }
  }
  @media(max-width:850px) {
    .umkm-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
    .umkm-hero { padding:45px 30px; }
  }
  @media(max-width:600px) {
    .umkm-container { width:calc(100% - 28px); }
    .umkm-nav { align-items:center; gap:13px; }
    .umkm-brand { font-size:20px; }
    .umkm-account-actions { gap:6px; }
    .umkm-login { padding:9px 12px; font-size:12px; }
    .umkm-navlinks { justify-content:flex-start; gap:10px 18px; padding:7px 0 2px; }
    .umkm-navlinks a { font-size:13px; }
    .umkm-hero { padding:35px 23px; border-radius:20px; }
    .umkm-hero h1 { letter-spacing:-1.2px; }
    .umkm-section { padding:42px 0 52px; }
    .umkm-grid { grid-template-columns:1fr; }
    .umkm-photo { height:230px; }
    .umkm-footer-inner { align-items:flex-start; flex-direction:column; }
    .umkm-modal-backdrop { padding:10px; }
    .umkm-modal-body { padding:20px; }
    .umkm-modal-body h2 { font-size:24px; }
    .umkm-modal-photo { height:210px; }
  }
`;

function cleanText(value) {
  if (Array.isArray(value)) return value.filter(Boolean).join(", ");
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function normalizeProducts(value) {
  if (Array.isArray(value)) return value.filter(Boolean).join(", ");
  if (typeof value === "string") return value;
  return "";
}

function normalizeDirectory(row) {
  return {
    id: `directory-${row.id}`,
    source_id: row.id,
    source: "directory",
    name: row.name || "Usaha Lokal",
    slug: row.slug || "",
    category: row.category || "UMKM",
    description: row.description || "",
    location: row.location || "",
    price_range: row.price_range || "",
    contact_whatsapp: row.contact_whatsapp || "",
    contact_email: row.contact_email || "",
    products: normalizeProducts(row.products),
    operating_hours: row.operating_hours || "",
    social_media: row.social_media || "",
    image_url: row.image_url || null,
    maps_url: row.maps_url || "",
    created_at: row.created_at || null,
  };
}

function normalizeBusiness(row) {
  return {
    id: `business-${row.id}`,
    source_id: row.id,
    source: "business",
    owner_id: row.owner_id || null,
    name: row.name || "Usaha Lokal",
    slug: row.slug || "",
    category: row.category || "UMKM",
    description: row.description || "",
    location: row.location || "",
    price_range: row.price_range || "",
    contact_whatsapp: row.contact_whatsapp || "",
    contact_email: row.contact_email || "",
    products: normalizeProducts(row.products),
    operating_hours: row.operating_hours || "",
    social_media: row.social_media || "",
    image_url: row.image_url || null,
    maps_url: row.maps_url || "",
    created_at: row.created_at || null,
  };
}

function normalizePhone(value) {
  let phone = cleanText(value).replace(/[^\d+]/g, "");
  if (phone.startsWith("0")) phone = `62${phone.slice(1)}`;
  if (phone.startsWith("+")) phone = phone.slice(1);
  return phone;
}

function makeWhatsAppLink(phone, name) {
  const normalized = normalizePhone(phone);
  if (!normalized) return "";

  const message = encodeURIComponent(
    `Halo, saya menemukan ${name} melalui LOKARA. Saya ingin bertanya tentang produk atau layanan yang tersedia.`
  );

  return `https://wa.me/${normalized}?text=${message}`;
}

function makeMapsLink(item) {
  const directLink = cleanText(item.maps_url);
  if (directLink) return directLink;

  const location = cleanText(item.location);
  const query = [item.name, location].filter(Boolean).join(" ");

  if (!query) return "";

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function isSameBusiness(a, b) {
  const sameName =
    cleanText(a.name).toLowerCase() === cleanText(b.name).toLowerCase();

  const locationA = cleanText(a.location).toLowerCase();
  const locationB = cleanText(b.location).toLowerCase();

  return sameName && (!locationA || !locationB || locationA === locationB);
}

function ImageArea({ item, large = false }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [item?.image_url]);

  return (
    <div className={large ? "umkm-modal-photo" : "umkm-photo"}>
      {item?.image_url && !failed ? (
        <img
          src={item.image_url}
          alt={`Foto ${item.name}`}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="umkm-photo-placeholder">
          <span aria-hidden="true">🏪</span>
          <span>Usaha Lokal</span>
        </div>
      )}

      {!large && (
        <span className="umkm-category">
          {item?.category || "UMKM"}
        </span>
      )}
    </div>
  );
}

export default function UmkmPage() {
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [showFavorites, setShowFavorites] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState("");

  useEffect(() => {
    let active = true;

    try {
      const saved = window.localStorage.getItem(FAVORITES_KEY);

      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && active) setFavorites(parsed);
      }
    } catch (error) {
      console.warn("Favorit lokal tidak dapat dibaca:", error);
    }

    async function loadUser() {
      const { data, error } = await supabase.auth.getUser();

      if (!active) return;

      if (error || !data?.user) {
        setUser(null);
        setUserRole("");
        return;
      }

      setUser(data.user);

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (!active) return;

      if (profileError) {
        console.error("Gagal memuat role pengguna:", profileError);
        setUserRole("");
      } else {
        setUserRole(profile?.role || "");
      }
    }

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;

      const nextUser = session?.user || null;
      setUser(nextUser);

      if (!nextUser) {
        setUserRole("");
      } else {
        Promise.resolve().then(async () => {
          const { data: profile, error } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", nextUser.id)
            .maybeSingle();

          if (!active) return;

          if (error) {
            console.error("Gagal memuat role pengguna:", error);
            setUserRole("");
          } else {
            setUserRole(profile?.role || "");
          }
        });
      }
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  const loadBusinesses = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const [directoryResult, businessResult] = await Promise.all([
        supabase
          .from("umkm_directory")
          .select("*")
          .eq("is_published", true)
          .eq("consent_verified", true),

        supabase
          .from("umkm_businesses")
          .select("*")
          .eq("status", "active"),
      ]);

      if (directoryResult.error && businessResult.error) {
        throw new Error(
          `${directoryResult.error.message}; ${businessResult.error.message}`
        );
      }

      if (directoryResult.error) {
        console.error("Direktori UMKM:", directoryResult.error);
      }

      if (businessResult.error) {
        console.error("Profil pemilik UMKM:", businessResult.error);
      }

      const directoryRows = (directoryResult.data || []).map(
        normalizeDirectory
      );

      const businessRows = (businessResult.data || []).map(
        normalizeBusiness
      );

      const merged = [...businessRows];

      for (const directoryItem of directoryRows) {
        const existingIndex = merged.findIndex((businessItem) =>
          isSameBusiness(businessItem, directoryItem)
        );

        if (existingIndex === -1) {
          merged.push(directoryItem);
          continue;
        }

        const existing = merged[existingIndex];

        merged[existingIndex] = {
          ...directoryItem,
          ...existing,
          image_url: existing.image_url || directoryItem.image_url || null,
          maps_url: existing.maps_url || directoryItem.maps_url || "",
          contact_whatsapp:
            existing.contact_whatsapp || directoryItem.contact_whatsapp || "",
          contact_email:
            existing.contact_email || directoryItem.contact_email || "",
          products: existing.products || directoryItem.products || "",
          operating_hours:
            existing.operating_hours || directoryItem.operating_hours || "",
          social_media:
            existing.social_media || directoryItem.social_media || "",
          description: existing.description || directoryItem.description || "",
          location: existing.location || directoryItem.location || "",
          price_range: existing.price_range || directoryItem.price_range || "",
        };
      }

      merged.sort((a, b) =>
        cleanText(a.name).localeCompare(cleanText(b.name), "id")
      );

      setBusinesses(merged);
    } catch (error) {
      console.error("Gagal memuat UMKM:", error);
      setErrorMessage(
        error?.message || "Terjadi kesalahan saat mengambil data UMKM."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBusinesses();
  }, [loadBusinesses]);

  const categories = useMemo(() => {
    const values = businesses
      .map((item) => cleanText(item.category))
      .filter(Boolean);

    return ["Semua", ...new Set(values)];
  }, [businesses]);

  const filteredBusinesses = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return businesses.filter((item) => {
      const matchesCategory =
        activeCategory === "Semua" || item.category === activeCategory;

      const matchesFavorite =
        !showFavorites || favorites.includes(item.id);

      const searchable = [
        item.name,
        item.category,
        item.description,
        item.location,
        item.products,
      ]
        .map(cleanText)
        .join(" ")
        .toLowerCase();

      return (
        matchesCategory &&
        matchesFavorite &&
        (!keyword || searchable.includes(keyword))
      );
    });
  }, [businesses, search, activeCategory, showFavorites, favorites]);

  function toggleFavorite(item) {
    const nextFavorites = favorites.includes(item.id)
      ? favorites.filter((id) => id !== item.id)
      : [...favorites, item.id];

    setFavorites(nextFavorites);

    try {
      window.localStorage.setItem(
        FAVORITES_KEY,
        JSON.stringify(nextFavorites)
      );
    } catch (error) {
      console.warn("Favorit tidak dapat disimpan:", error);
    }
  }

  return (
    <>
      <style>{styles}</style>

      <main className="umkm-page">
        <div className="umkm-container">
          <header className="umkm-nav">
            <Link className="umkm-brand" href="/">
              LOKARA.
            </Link>

            <nav className="umkm-navlinks" aria-label="Navigasi utama">
              <Link href="/">Beranda</Link>

              <Link href="/umkm" className="active" aria-current="page">
                Jelajahi UMKM
              </Link>

              <Link href="/peta-umkm">Peta UMKM</Link>

              {/* Asisten AI dapat diakses oleh semua pengguna yang sudah login. */}
              {user && <Link href="/asisten">Asisten AI</Link>}

              {/* Kolaborasi khusus pemilik UMKM. */}
              {user && userRole === "pemilik_umkm" && (
                <Link href="/kolaborasi">Kolaborasi</Link>
              )}
            </nav>

            <div className="umkm-account-actions">
              {user && userRole === "pemilik_umkm" ? (
                <Link className="umkm-login primary" href="/dashboard">
                  Dashboard
                </Link>
              ) : !user ? (
                <Link className="umkm-login" href="/login">
                  Masuk
                </Link>
              ) : null}
            </div>
          </header>

          <section className="umkm-hero">
            <div className="umkm-eyebrow">EKOSISTEM USAHA LOKAL</div>

            <h1>
              Temukan usaha lokal.
              <br />
              Dukung pertumbuhannya.
            </h1>

            <p>
              Jelajahi produk dan layanan UMKM di sekitar Anda. Satu pilihan
              kecil dapat membantu usaha lokal tumbuh lebih besar.
            </p>

            <div className="umkm-pills">
              <span className="umkm-pill">✓ Usaha lokal</span>
              <span className="umkm-pill">✓ Informasi produk</span>
              <span className="umkm-pill">✓ Kontak langsung</span>
            </div>
          </section>

          <section className="umkm-section">
            <div className="umkm-section-top">
              <div>
                <div className="umkm-eyebrow-blue">DIREKTORI LOKAL</div>
                <h2>Jelajahi UMKM</h2>

                <p className="umkm-muted">
                  Temukan usaha, lihat informasi produknya, lalu hubungi
                  pemilik secara langsung.
                </p>
              </div>

              <input
                className="umkm-search"
                type="search"
                placeholder="Cari nama usaha, produk, atau lokasi..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Cari UMKM"
              />
            </div>

            <div className="umkm-filters">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={`umkm-filter ${
                    activeCategory === category ? "active" : ""
                  }`}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}

              <button
                type="button"
                className={`umkm-filter ${showFavorites ? "active" : ""}`}
                onClick={() => setShowFavorites((current) => !current)}
              >
                ♡ Favorit saya
              </button>
            </div>

            {loading ? (
              <div className="umkm-state">Memuat direktori UMKM...</div>
            ) : errorMessage ? (
              <div className="umkm-state">
                <strong>Data belum berhasil dimuat</strong>
                <div>{errorMessage}</div>

                <button
                  className="umkm-button primary umkm-retry"
                  type="button"
                  onClick={loadBusinesses}
                >
                  Coba lagi
                </button>
              </div>
            ) : filteredBusinesses.length === 0 ? (
              <div className="umkm-state">
                <strong>
                  {showFavorites
                    ? "Belum ada UMKM favorit"
                    : "UMKM tidak ditemukan"}
                </strong>

                <div>
                  {showFavorites
                    ? "Tekan ikon hati pada kartu usaha untuk menyimpannya sebagai favorit."
                    : "Coba gunakan kata kunci lain atau pilih kategori Semua."}
                </div>

                {(search || activeCategory !== "Semua" || showFavorites) && (
                  <button
                    className="umkm-button primary umkm-retry"
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setActiveCategory("Semua");
                      setShowFavorites(false);
                    }}
                  >
                    Reset filter
                  </button>
                )}
              </div>
            ) : (
              <>
                <p className="umkm-muted" style={{ marginBottom: 18 }}>
                  Menampilkan {filteredBusinesses.length} usaha lokal
                </p>

                <div className="umkm-grid">
                  {filteredBusinesses.map((item) => {
                    const isFavorite = favorites.includes(item.id);
                    const whatsappLink = makeWhatsAppLink(
                      item.contact_whatsapp,
                      item.name
                    );

                    return (
                      <article className="umkm-card" key={item.id}>
                        <div style={{ position: "relative" }}>
                          <ImageArea item={item} />

                          <button
                            type="button"
                            className={`umkm-fav ${
                              isFavorite ? "selected" : ""
                            }`}
                            aria-label={
                              isFavorite
                                ? "Hapus dari favorit"
                                : "Tambahkan ke favorit"
                            }
                            title={
                              isFavorite
                                ? "Hapus dari favorit"
                                : "Tambahkan ke favorit"
                            }
                            onClick={() => toggleFavorite(item)}
                          >
                            {isFavorite ? "♥" : "♡"}
                          </button>
                        </div>

                        <div className="umkm-card-content">
                          <h3>{item.name}</h3>

                          <div className="umkm-location">
                            📍 {item.location || "Lokasi belum dicantumkan"}
                          </div>

                          <p className="umkm-description">
                            {item.description ||
                              (item.products
                                ? `Produk: ${item.products}`
                                : "Informasi usaha lokal di LOKARA.")}
                          </p>

                          {item.price_range && (
                            <div className="umkm-price">
                              {item.price_range}
                            </div>
                          )}

                          <div className="umkm-card-actions">
                            <button
                              type="button"
                              className="umkm-button primary"
                              onClick={() => setSelectedBusiness(item)}
                            >
                              Lihat detail
                            </button>

                            {whatsappLink ? (
                              <a
                                className="umkm-button"
                                href={whatsappLink}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                WhatsApp
                              </a>
                            ) : (
                              <button
                                className="umkm-button"
                                type="button"
                                disabled
                                title="Nomor WhatsApp belum tersedia"
                              >
                                WhatsApp
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </div>

        <footer className="umkm-footer">
          <div className="umkm-container umkm-footer-inner">
            <div>
              <Link className="umkm-brand" href="/">
                LOKARA.
              </Link>
              <p>Usaha Lokal, Peluang Lebih Besar.</p>
            </div>

            <p>© 2026 LOKARA</p>
          </div>
        </footer>

        {selectedBusiness && (
          <div
            className="umkm-modal-backdrop"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setSelectedBusiness(null);
              }
            }}
          >
            <section
              className="umkm-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="umkm-modal-title"
            >
              <button
                type="button"
                className="umkm-modal-close"
                aria-label="Tutup detail"
                onClick={() => setSelectedBusiness(null)}
              >
                ×
              </button>

              <ImageArea item={selectedBusiness} large />

              <div className="umkm-modal-body">
                <div className="umkm-eyebrow-blue">
                  {selectedBusiness.category || "USAHA LOKAL"}
                </div>

                <h2 id="umkm-modal-title">{selectedBusiness.name}</h2>

                <p className="umkm-muted">
                  {selectedBusiness.description ||
                    "Informasi usaha lokal di LOKARA."}
                </p>

                <div className="umkm-detail-row">
                  <div className="umkm-detail-label">Lokasi</div>
                  <div className="umkm-detail-value">
                    {selectedBusiness.location || "Belum dicantumkan"}
                  </div>
                </div>

                <div className="umkm-detail-row">
                  <div className="umkm-detail-label">
                    Produk atau layanan
                  </div>
                  <div className="umkm-detail-value">
                    {selectedBusiness.products || "Belum dicantumkan"}
                  </div>
                </div>

                <div className="umkm-detail-row">
                  <div className="umkm-detail-label">Rentang harga</div>
                  <div className="umkm-detail-value">
                    {selectedBusiness.price_range ||
                      "Hubungi pemilik usaha"}
                  </div>
                </div>

                <div className="umkm-detail-row">
                  <div className="umkm-detail-label">Jam operasional</div>
                  <div className="umkm-detail-value">
                    {selectedBusiness.operating_hours ||
                      "Belum dicantumkan"}
                  </div>
                </div>

                {selectedBusiness.contact_email && (
                  <div className="umkm-detail-row">
                    <div className="umkm-detail-label">Email</div>
                    <div className="umkm-detail-value">
                      <a href={`mailto:${selectedBusiness.contact_email}`}>
                        {selectedBusiness.contact_email}
                      </a>
                    </div>
                  </div>
                )}

                {selectedBusiness.social_media && (
                  <div className="umkm-detail-row">
                    <div className="umkm-detail-label">Media sosial</div>
                    <div className="umkm-detail-value">
                      {selectedBusiness.social_media}
                    </div>
                  </div>
                )}

                <div className="umkm-card-actions" style={{ marginTop: 22 }}>
                  {makeWhatsAppLink(
                    selectedBusiness.contact_whatsapp,
                    selectedBusiness.name
                  ) && (
                    <a
                      className="umkm-button primary"
                      href={makeWhatsAppLink(
                        selectedBusiness.contact_whatsapp,
                        selectedBusiness.name
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Hubungi via WhatsApp
                    </a>
                  )}

                  {makeMapsLink(selectedBusiness) && (
                    <a
                      className="umkm-button"
                      href={makeMapsLink(selectedBusiness)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Lihat di Google Maps
                    </a>
                  )}
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </>
  );
}

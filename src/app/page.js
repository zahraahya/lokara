
"use client";

import { useEffect, useState } from "react";
import AccountMenu from "@/components/AccountMenu";
import { supabase } from "@/lib/supabase";

const featureLinks = [
  {
    number: "01",
    title: "Jelajahi UMKM",
    description:
      "Temukan produk lokal, kenali ceritanya, dan hubungi usaha yang sesuai kebutuhanmu.",
    href: "/umkm",
    action: "Lihat direktori",
    image:
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1100&q=85",
    imageAlt: "Pemilik usaha melayani pelanggan di toko",
  },
  {
    number: "02",
    title: "Peta UMKM",
    description:
      "Jelajahi persebaran usaha lokal melalui peta interaktif dan temukan lokasi yang ingin kamu kunjungi.",
    href: "/peta-umkm",
    action: "Buka peta",
    image:
      "https://images.unsplash.com/photo-1524666041070-9fc1a0b1a7f0?auto=format&fit=crop&w=1100&q=85",
    imageAlt: "Peta untuk menemukan lokasi usaha lokal",
  },
  {
    number: "03",
    title: "Kolaborasi usaha",
    description:
      "Buka peluang baru dengan menemukan mitra, pemasok, dan pelaku usaha yang sejalan.",
    href: "/kolaborasi",
    action: "Temukan peluang",
    image:
      "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1100&q=85",
    imageAlt: "Tim usaha berdiskusi dan bekerja sama",
    ownerOnly: true,
  },
  {
    number: "04",
    title: "Kelola bisnis",
    description:
      "Catat transaksi dan pahami arus keuangan usaha dari satu tempat.",
    href: "/dashboard",
    action: "Buka dashboard",
    image:
      "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1100&q=85",
    imageAlt: "Pencatatan keuangan dan dokumen bisnis",
    ownerOnly: true,
  },
  {
    number: "05",
    title: "Asisten usaha",
    description:
      "Diskusikan strategi pemasaran, operasional, dan ide pengembangan dengan AI.",
    href: "/asisten",
    action: "Mulai berdiskusi",
    image:
      "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1100&q=85",
    imageAlt: "Pelaku usaha merancang strategi bersama",
    loginRequired: true,
  },
];

const stories = [
  {
    name: "Ruang usaha, ruang tumbuh",
    type: "CERITA UMKM",
    title: "Setiap usaha punya cerita. Setiap cerita layak ditemukan.",
    image:
      "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=1400&q=85",
    alt: "Suasana toko kecil dengan produk yang tertata",
    href: "/umkm",
  },
  {
    name: "Kolaborasi yang bermakna",
    type: "PELUANG KOLABORASI",
    title: "Langkah kecil menjadi lebih kuat saat dilakukan bersama.",
    image:
      "https://images.unsplash.com/photo-1556761175-4b46a572b786?auto=format&fit=crop&w=1400&q=85",
    alt: "Rekan kerja berdiskusi dan membangun kerja sama",
    href: "/kolaborasi",
    ownerOnly: true,
  },
];

export default function HomePage() {
  const [role, setRole] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [roleLoaded, setRoleLoaded] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setRoleLoaded(true);
      return undefined;
    }

    let mounted = true;

    async function loadRole(user) {
      if (!user) {
        if (mounted) {
          setRole(null);
          setIsLoggedIn(false);
          setRoleLoaded(true);
        }
        return;
      }

      if (mounted) {
        setIsLoggedIn(true);
      }

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        if (error) {
          console.error("Gagal membaca role akun:", error.message);
        }

        if (mounted) {
          setRole(data?.role || "pelanggan");
          setIsLoggedIn(true);
          setRoleLoaded(true);
        }
      } catch (error) {
        console.error("Gagal memuat role akun:", error);

        if (mounted) {
          setRole("pelanggan");
          setIsLoggedIn(true);
          setRoleLoaded(true);
        }
      }
    }

    supabase.auth
      .getSession()
      .then(({ data }) => loadRole(data?.session?.user || null))
      .catch((error) => {
        console.error("Gagal membaca sesi:", error);

        if (mounted) {
          setRole(null);
          setIsLoggedIn(false);
          setRoleLoaded(true);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      queueMicrotask(() => {
        void loadRole(session?.user || null);
      });
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const isOwner = role === "pemilik_umkm";

  // Asisten AI tersedia untuk semua pengguna yang sudah login.
  // Kolaborasi dan Dashboard tetap khusus pemilik UMKM.
  const visibleFeatures = featureLinks.filter((item) => {
    if (item.ownerOnly) return isOwner;
    if (item.loginRequired) return isLoggedIn;
    return true;
  });

  const visibleStories = stories.filter(
    (story) => !story.ownerOnly || isOwner
  );

  return (
    <main className="lokara-home">
      <header className="lokara-header">
        <nav className="lokara-nav" aria-label="Navigasi utama">
          <a href="/" className="lokara-brand" aria-label="LOKARA beranda">
            lokara<span>.</span>
          </a>

          <div className="lokara-nav-links">
            <a href="/umkm">Jelajahi UMKM</a>
            <a href="/peta-umkm">Peta UMKM</a>

            {isLoggedIn && <a href="/asisten">Asisten AI</a>}

            {isOwner && <a href="/kolaborasi">Kolaborasi</a>}

            {isOwner && <a href="/dashboard">Dashboard</a>}
          </div>

          <div className="lokara-nav-action">
            <AccountMenu />
          </div>
        </nav>
      </header>

      <section className="lokara-hero">
        <div className="lokara-hero-copy">
          <p className="lokara-eyebrow">
            <span className="lokara-eyebrow-dot" />
            EKOSISTEM USAHA LOKAL INDONESIA
          </p>

          <h1>
            Usaha lokal.
            <br />
            <em>Peluang lebih besar.</em>
          </h1>

          <p className="lokara-hero-description">
            Temukan usaha di sekitarmu, bangun kolaborasi, dan kelola bisnis
            dengan lebih terarah. Semua dimulai dari koneksi yang tepat.
          </p>

          <div className="lokara-hero-actions">
            <a className="lokara-button lokara-button-primary" href="/umkm">
              Jelajahi usaha <span aria-hidden="true">↗</span>
            </a>

            {isOwner && (
              <a className="lokara-text-link" href="/kolaborasi">
                Lihat peluang kolaborasi <span aria-hidden="true">→</span>
              </a>
            )}
          </div>

          <div className="lokara-hero-note">
            <span className="lokara-note-line" />
            Ruang digital untuk usaha yang ingin terus bertumbuh.
          </div>
        </div>

        <div className="lokara-hero-visual">
          <div className="lokara-hero-photo">
            <img
              src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1500&q=90"
              alt="Pemilik usaha melayani pelanggan di toko lokal"
              fetchPriority="high"
            />

            <div className="lokara-photo-caption">
              <span>EKONOMI LOKAL, DAMPAK NYATA</span>
              <strong>Dimulai dari sekitar kita.</strong>
            </div>
          </div>

          <div className="lokara-floating-note">
            <span className="lokara-floating-mark">↗</span>
            <div>
              <strong>Temukan koneksi baru</strong>
              <small>Usaha, pelanggan, dan mitra.</small>
            </div>
          </div>

          <div className="lokara-hero-index">
            01 <span>—</span> TUMBUH BERSAMA
          </div>
        </div>
      </section>

      <section className="lokara-proof-strip" aria-label="Fokus LOKARA">
        <p>LEBIH DARI SEKADAR DIREKTORI</p>
        <div>
          <span>01</span> Temukan usaha
        </div>
        <div>
          <span>02</span> Bangun kolaborasi
        </div>
        <div>
          <span>03</span> Kembangkan bisnis
        </div>
      </section>

      <section className="lokara-section lokara-discover" id="fitur">
        <div className="lokara-section-heading">
          <div>
            <p className="lokara-eyebrow">
              SATU PLATFORM, BANYAK KEMUNGKINAN
            </p>
            <h2>
              Semua yang dibutuhkan
              <br />
              untuk <em>melangkah maju.</em>
            </h2>
          </div>

          <p className="lokara-section-intro">
            Dari menemukan produk lokal hingga membaca perkembangan usaha,
            LOKARA menghubungkan hal-hal penting dalam perjalanan bisnis.
          </p>
        </div>

        <div className="lokara-feature-grid">
          {visibleFeatures.map((item) => (
            <a href={item.href} className="lokara-feature" key={item.number}>
              <div className="lokara-feature-image">
                <img src={item.image} alt={item.imageAlt} loading="lazy" />
                <span className="lokara-feature-number">{item.number}</span>
                <span className="lokara-feature-arrow" aria-hidden="true">
                  ↗
                </span>
              </div>

              <div className="lokara-feature-body">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <span className="lokara-feature-action">
                  {item.action} <span aria-hidden="true">→</span>
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="lokara-story-band">
        <div className="lokara-story-heading">
          <p className="lokara-eyebrow">TUMBUH BERSAMA</p>

          <h2>
            Ekonomi lokal lebih kuat
            <br />
            ketika kita <em>saling terhubung.</em>
          </h2>

          <p>
            Potensi ada di sekitar kita. LOKARA membantu mempertemukan usaha,
            ide, dan kesempatan agar potensi itu punya ruang untuk berkembang.
          </p>

          <a className="lokara-button lokara-button-light" href="/umkm">
            Kenali usaha lokal <span aria-hidden="true">↗</span>
          </a>
        </div>

        <div className="lokara-story-image">
          <img
            src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1400&q=85"
            alt="Sekelompok orang berbincang dan membangun koneksi"
            loading="lazy"
          />
          <div className="lokara-story-image-label">
            KONEKSI YANG MEMBUKA PELUANG
          </div>
        </div>
      </section>

      <section className="lokara-section lokara-stories">
        <div className="lokara-section-heading">
          <div>
            <p className="lokara-eyebrow">JELAJAHI LEBIH JAUH</p>
            <h2>Mulai dari satu langkah.</h2>
          </div>

          <p className="lokara-section-intro">
            Kenali pelaku usaha dan temukan ruang kolaborasi yang bisa kamu
            mulai hari ini.
          </p>
        </div>

        <div className="lokara-story-grid">
          {visibleStories.map((story) => (
            <a
              className="lokara-story-card"
              href={story.href}
              key={story.type}
            >
              <div className="lokara-story-card-image">
                <img src={story.image} alt={story.alt} loading="lazy" />
              </div>

              <div className="lokara-story-card-content">
                <p className="lokara-eyebrow">{story.type}</p>
                <h3>{story.title}</h3>
                <span>
                  {story.name} <b aria-hidden="true">↗</b>
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="lokara-final-cta">
        <div>
          <p className="lokara-eyebrow">RUANG UNTUK BERTUMBUH</p>
          <h2>
            Usahamu punya
            <br />
            <em>langkah berikutnya.</em>
          </h2>
          <p>
            Temukan peluang yang tepat dan mulai bangun koneksi bersama LOKARA.
          </p>
        </div>

        <div className="lokara-final-actions">
          <a className="lokara-button lokara-button-light" href="/login">
            Mulai bersama LOKARA <span aria-hidden="true">↗</span>
          </a>

          {isLoggedIn && (
            <a className="lokara-final-secondary" href="/asisten">
              Butuh ide? Bicara dengan Asisten AI →
            </a>
          )}
        </div>
      </section>

      <footer className="lokara-footer">
        <div className="lokara-footer-main">
          <div className="lokara-footer-brand">
            <a href="/" className="lokara-brand">
              lokara<span>.</span>
            </a>
            <p>
              Ekosistem digital untuk usaha lokal yang ingin terhubung,
              berkolaborasi, dan berkembang.
            </p>
          </div>

          <div className="lokara-footer-column">
            <h3>Jelajahi</h3>
            <a href="/umkm">Direktori UMKM</a>
            <a href="/peta-umkm">Peta UMKM</a>
            {isOwner && <a href="/kolaborasi">Peluang kolaborasi</a>}
          </div>

          <div className="lokara-footer-column">
            <h3>Kelola usaha</h3>
            {isOwner && <a href="/dashboard">Dashboard</a>}
            {isLoggedIn && <a href="/asisten">Asisten AI</a>}
            <a href="/login">Masuk / Daftar</a>
          </div>
        </div>

        <div className="lokara-footer-bottom">
          <span>© 2026 LOKARA</span>
          <span>Dirancang untuk tumbuh bersama usaha lokal Indonesia.</span>
        </div>
      </footer>
    </main>
  );
}

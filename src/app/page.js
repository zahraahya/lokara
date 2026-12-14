
import AccountMenu from "@/components/AccountMenu";

const features = [
  {
    number: "01",
    icon: "🔎",
    title: "Jelajahi UMKM",
    description:
      "Temukan produk dan layanan usaha lokal berdasarkan kategori dan kebutuhanmu.",
    href: "/umkm",
    action: "Jelajahi usaha",
    color: "bg-sky-50",
  },
  {
    number: "02",
    icon: "🤝",
    title: "Kolaborasi Usaha",
    description:
      "Temukan peluang kerja sama, kebutuhan pemasok, dan mitra potensial.",
    href: "/kolaborasi",
    action: "Temukan mitra",
    color: "bg-indigo-50",
  },
  {
    number: "03",
    icon: "📊",
    title: "Dashboard UMKM",
    description:
      "Pantau pemasukan, pengeluaran, transaksi, dan perkembangan usahamu.",
    href: "/dashboard",
    action: "Kelola usaha",
    color: "bg-emerald-50",
  },
  {
    number: "04",
    icon: "✨",
    title: "Asisten AI",
    description:
      "Cari inspirasi strategi pemasaran, pengelolaan keuangan, dan pengembangan bisnis.",
    href: "/asisten",
    action: "Tanya asisten",
    color: "bg-violet-50",
  },
];

const steps = [
  {
    number: "01",
    title: "Temukan",
    description:
      "Jelajahi berbagai usaha lokal dan temukan produk atau layanan yang kamu butuhkan.",
  },
  {
    number: "02",
    title: "Terhubung",
    description:
      "Temukan peluang kolaborasi dan bangun hubungan bisnis yang saling menguntungkan.",
  },
  {
    number: "03",
    title: "Bertumbuh",
    description:
      "Kelola usaha, pantau keuangan, dan cari strategi untuk mengembangkan bisnismu.",
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-800">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <a href="/" className="text-2xl font-black tracking-tight text-blue-700">
            LOKARA<span className="text-slate-800">.</span>
          </a>

          <div className="hidden items-center gap-7 text-sm font-semibold text-slate-600 lg:flex">
            <a href="/umkm" className="transition hover:text-blue-700">
              Jelajahi UMKM
            </a>
            <a href="/kolaborasi" className="transition hover:text-blue-700">
              Kolaborasi
            </a>
            <a href="/asisten" className="transition hover:text-blue-700">
              Asisten AI ✨
            </a>
            <a href="/dashboard" className="transition hover:text-blue-700">
              Dashboard
            </a>
            <a href="#tentang" className="transition hover:text-blue-700">
              Tentang LOKARA
            </a>
          </div>

          <AccountMenu />
        </nav>

        <div className="flex gap-2 overflow-x-auto border-t border-slate-200 px-5 py-3 lg:hidden">
          {[
            { label: "Beranda", href: "/" },
            { label: "Jelajahi UMKM", href: "/umkm" },
            { label: "Kolaborasi", href: "/kolaborasi" },
            { label: "Asisten AI ✨", href: "/asisten" },
            { label: "Dashboard", href: "/dashboard" },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-blue-100 hover:text-blue-700"
            >
              {item.label}
            </a>
          ))}
        </div>
      </header>

      <section className="relative isolate overflow-hidden bg-gradient-to-br from-blue-50 via-white to-sky-50">
        <div className="absolute -right-32 -top-32 -z-10 h-96 w-96 rounded-full bg-blue-200/30 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 -z-10 h-96 w-96 rounded-full bg-sky-200/40 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 md:py-24 lg:grid-cols-2 lg:px-8 lg:py-28">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-blue-800 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              Satu Ekosistem untuk UMKM Lokal
            </div>

            <h1 className="mt-7 text-4xl font-black leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Usaha Lokal,
              <span className="block text-blue-700">Peluang Lebih Besar.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 md:text-lg">
              LOKARA hadir untuk membantu UMKM menemukan pelanggan, membangun
              kolaborasi, mengelola usaha, dan membuka peluang pertumbuhan
              melalui satu platform digital.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="/umkm"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-4 font-bold text-white shadow-lg shadow-blue-700/20 transition hover:-translate-y-0.5 hover:bg-blue-800"
              >
                Jelajahi UMKM <span>→</span>
              </a>
              <a
                href="/asisten"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-4 font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
              >
                ✨ Coba Asisten AI
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-600">
              <span>✓ Direktori usaha</span>
              <span>✓ Peluang kolaborasi</span>
              <span>✓ Pengelolaan bisnis</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -inset-4 rounded-[2rem] bg-blue-200/40 blur-2xl" />

            <div className="relative rounded-[2rem] border border-slate-200 bg-white p-5 shadow-2xl shadow-blue-950/10 sm:p-7">
              <div className="flex items-center justify-between border-b border-slate-200 pb-5">
                <div>
                  <p className="text-sm text-slate-600">Selamat datang di</p>
                  <h2 className="mt-1 text-2xl font-black text-blue-700">
                    LOKARA.
                  </h2>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-2xl">
                  🌱
                </div>
              </div>

              <div className="mt-5 rounded-2xl bg-blue-700 p-5 text-white">
                <p className="text-sm text-blue-100">Bersama membangun</p>
                <h3 className="mt-1 text-2xl font-black">
                  Ekosistem UMKM yang lebih kuat.
                </h3>
                <p className="mt-3 text-sm leading-6 text-blue-100">
                  Temukan koneksi, kelola bisnis, dan kembangkan peluangmu.
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <a
                  href="/umkm"
                  className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-300 hover:bg-blue-50"
                >
                  <span className="text-2xl">🏪</span>
                  <p className="mt-3 font-bold">Direktori UMKM</p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    Temukan usaha lokal
                  </p>
                </a>
                <a
                  href="/kolaborasi"
                  className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-300 hover:bg-blue-50"
                >
                  <span className="text-2xl">🤝</span>
                  <p className="mt-3 font-bold">Kolaborasi</p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    Terhubung dengan mitra
                  </p>
                </a>
                <a
                  href="/dashboard"
                  className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-300 hover:bg-blue-50"
                >
                  <span className="text-2xl">📊</span>
                  <p className="mt-3 font-bold">Dashboard</p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    Pantau perkembangan usaha
                  </p>
                </a>
                <a
                  href="/asisten"
                  className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-300 hover:bg-blue-50"
                >
                  <span className="text-2xl">✨</span>
                  <p className="mt-3 font-bold">Asisten AI</p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    Cari inspirasi bisnis
                  </p>
                </a>
              </div>
            </div>

            <div className="absolute -right-3 top-24 hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:block">
              <p className="text-xs text-slate-600">Fokus utama</p>
              <p className="mt-1 font-bold text-blue-700">
                Tumbuh Bersama 🌱
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="fitur" className="scroll-mt-28 px-5 py-16 md:py-24">
        <div className="mx-auto max-w-7xl lg:px-3">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-700">
              Solusi dalam Satu Platform
            </p>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-900 md:text-4xl">
              Semua kebutuhan usaha,
              <span className="block text-blue-700">lebih terhubung.</span>
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Dari menemukan mitra hingga mengelola keuangan, LOKARA dirancang
              untuk mendukung perjalanan UMKM.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <article
                key={feature.number}
                className="group flex flex-col rounded-3xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-950/5"
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl text-3xl ${feature.color}`}
                  >
                    {feature.icon}
                  </div>
                  <span className="text-sm font-bold text-slate-400">
                    {feature.number}
                  </span>
                </div>

                <h3 className="mt-6 text-xl font-black">{feature.title}</h3>
                <p className="mt-3 flex-1 text-sm leading-7 text-slate-600">
                  {feature.description}
                </p>

                <a
                  href={feature.href}
                  className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-blue-700 transition group-hover:gap-3"
                >
                  {feature.action} <span>→</span>
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        id="tentang"
        className="scroll-mt-28 bg-slate-50 px-5 py-16 md:py-24"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:px-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-700">
              Mengenal LOKARA
            </p>
            <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight md:text-4xl">
              Bukan sekadar direktori,
              <span className="block text-blue-700">
                tetapi ruang untuk bertumbuh.
              </span>
            </h2>
            <p className="mt-5 leading-8 text-slate-600">
              UMKM memiliki potensi besar, tetapi sering menghadapi tantangan
              dalam pemasaran, pengelolaan usaha, dan menemukan mitra yang
              tepat. LOKARA dirancang untuk mempertemukan kebutuhan tersebut
              dalam sebuah ekosistem digital yang saling mendukung.
            </p>
            <p className="mt-4 leading-8 text-slate-600">
              Melalui direktori usaha, peluang kolaborasi, dashboard bisnis,
              dan asisten pengembangan usaha, LOKARA mendorong UMKM agar lebih
              terhubung dan memiliki ruang untuk berkembang.
            </p>

            <a
              href="/umkm"
              className="mt-7 inline-flex items-center gap-2 font-bold text-blue-700 hover:gap-3"
            >
              Kenali UMKM lokal <span>→</span>
            </a>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-3xl bg-blue-700 p-6 text-white sm:p-8">
              <span className="text-4xl">🔗</span>
              <h3 className="mt-6 text-xl font-black">Keterhubungan</h3>
              <p className="mt-3 text-sm leading-6 text-blue-100">
                Mempertemukan pelaku usaha dengan calon pelanggan dan mitra.
              </p>
            </div>
            <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
              <span className="text-4xl">📈</span>
              <h3 className="mt-6 text-xl font-black">Pertumbuhan</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Mendukung pengelolaan dan pengembangan usaha yang lebih terarah.
              </p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
              <span className="text-4xl">💡</span>
              <h3 className="mt-6 text-xl font-black">Inovasi</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Membantu pelaku UMKM menemukan ide dan peluang baru.
              </p>
            </div>
            <div className="mt-8 rounded-3xl bg-sky-100 p-6 sm:p-8">
              <span className="text-4xl">🌱</span>
              <h3 className="mt-6 text-xl font-black">Keberlanjutan</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Mendorong hubungan bisnis yang saling mendukung dalam jangka panjang.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 md:py-24">
        <div className="mx-auto max-w-7xl lg:px-3">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-700">
              Mulai dari Sini
            </p>
            <h2 className="mt-4 text-3xl font-black md:text-4xl">
              Tiga langkah untuk bertumbuh
            </h2>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.number} className="relative">
                <span className="text-5xl font-black text-blue-200">
                  {step.number}
                </span>
                <h3 className="mt-4 text-xl font-black">{step.title}</h3>
                <p className="mt-3 leading-7 text-slate-600">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="mulai" className="scroll-mt-28 px-5 pb-16 md:pb-24">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-blue-700 px-6 py-12 text-center text-white md:px-12 md:py-16">
          <div className="absolute -right-20 -top-28 h-72 w-72 rounded-full bg-white/10" />
          <div className="absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-sky-300/10" />

          <div className="relative mx-auto max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-200">
              Langkah Pertama Dimulai di Sini
            </p>
            <h2 className="mt-4 text-3xl font-black md:text-5xl">
              Saatnya usahamu tumbuh lebih jauh.
            </h2>
            <p className="mt-5 leading-7 text-blue-100">
              Jelajahi usaha lokal, temukan peluang kolaborasi, dan mulai
              bangun strategi pengembangan bisnismu bersama LOKARA.
            </p>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <a
                href="/umkm"
                className="rounded-xl bg-white px-6 py-4 font-bold text-blue-700 transition hover:bg-blue-50"
              >
                Mulai Jelajahi UMKM →
              </a>
              <a
                href="/login"
                className="rounded-xl border border-white/40 px-6 py-4 font-bold text-white transition hover:bg-white/10"
              >
                Daftar Sekarang
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white px-5 py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <a href="/" className="text-2xl font-black text-blue-700">
              LOKARA<span className="text-slate-800">.</span>
            </a>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Ekosistem digital untuk membantu UMKM terhubung, berkolaborasi,
              dan berkembang bersama.
            </p>
          </div>

          <div>
            <h3 className="font-bold">Jelajahi</h3>
            <div className="mt-4 flex flex-col gap-3 text-sm text-slate-600">
              <a href="/umkm" className="hover:text-blue-700">Jelajahi UMKM</a>
              <a href="/kolaborasi" className="hover:text-blue-700">Kolaborasi</a>
              <a href="/dashboard" className="hover:text-blue-700">Dashboard UMKM</a>
              <a href="/asisten" className="hover:text-blue-700">Asisten AI</a>
            </div>
          </div>

          <div>
            <h3 className="font-bold">Akun</h3>
            <div className="mt-4 flex flex-col gap-3 text-sm text-slate-600">
              <a href="/login" className="hover:text-blue-700">Masuk / Daftar</a>
              <a href="#tentang" className="hover:text-blue-700">Tentang LOKARA</a>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-8 max-w-7xl border-t border-slate-200 pt-6 text-xs leading-6 text-slate-500 md:flex md:justify-between">
          <p>© 2026 LOKARA. Seluruh hak cipta dilindungi.</p>
        </div>
      </footer>
    </main>
  );
}

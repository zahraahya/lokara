
"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("umkm");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("error");
  const [loading, setLoading] = useState(false);

  function showMessage(message, type = "error") {
    setNotice(message);
    setNoticeType(type);
  }

  function getErrorMessage(error) {
    const message = error?.message || "";
    const lower = message.toLowerCase();

    if (lower.includes("invalid login credentials")) {
      return "Email atau kata sandi salah. Periksa kembali akunmu.";
    }

    if (lower.includes("email not confirmed")) {
      return "Email belum dikonfirmasi. Periksa emailmu terlebih dahulu.";
    }

    if (lower.includes("user already registered")) {
      return "Email ini sudah terdaftar. Silakan masuk.";
    }

    if (
      lower.includes("row-level security") ||
      lower.includes("permission denied")
    ) {
      return "Akses database ditolak. Periksa kebijakan RLS Supabase.";
    }

    if (lower.includes("email rate limit exceeded")) {
      return "Batas pengiriman email tercapai. Tunggu sebelum mencoba lagi.";
    }

    return message || "Terjadi kesalahan. Silakan coba lagi.";
  }

  async function handleGoogleLogin() {
    if (!supabase) {
      showMessage("Konfigurasi Supabase belum tersedia.");
      return;
    }

    setLoading(true);
    setNotice("");

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      showMessage(getErrorMessage(error));
      setLoading(false);
    }
  }

  async function prepareUser(user) {
    if (!user) {
      throw new Error("Data pengguna tidak ditemukan.");
    }

    const metadata = user.user_metadata || {};

    const { data: existingProfile, error: profileReadError } =
      await supabase
        .from("profiles")
        .select("id, full_name, role")
        .eq("id", user.id)
        .maybeSingle();

    if (profileReadError) throw profileReadError;

    let userRole = existingProfile?.role;

    if (!userRole) {
      if (
        metadata.role === "pemilik_umkm" ||
        metadata.role === "pelanggan"
      ) {
        userRole = metadata.role;
      } else {
        const { data: businesses, error: businessError } =
          await supabase
            .from("umkm_businesses")
            .select("id")
            .eq("owner_id", user.id)
            .limit(1);

        if (businessError) throw businessError;

        userRole =
          businesses?.length > 0 ? "pemilik_umkm" : "pelanggan";
      }
    }

    if (!existingProfile) {
      const { error } = await supabase.from("profiles").insert({
        id: user.id,
        full_name:
          metadata.full_name ||
          metadata.name ||
          user.email?.split("@")[0] ||
          "",
        role: userRole,
      });

      if (error) throw error;
    }

    if (userRole === "pemilik_umkm" && metadata.business_name) {
      const { data: businesses, error } = await supabase
        .from("umkm_businesses")
        .select("id")
        .eq("owner_id", user.id)
        .limit(1);

      if (error) throw error;

      if (!businesses?.length) {
        const { error: insertError } = await supabase
          .from("umkm_businesses")
          .insert({
            owner_id: user.id,
            name: metadata.business_name,
            category: "Lainnya",
            description: "",
            location: "",
            products: [],
            status: "draft",
          });

        if (insertError) throw insertError;
      }
    }

    return userRole;
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!supabase) {
      showMessage("Konfigurasi Supabase belum tersedia.");
      return;
    }

    setLoading(true);
    setNotice("");

    try {
      if (mode === "register") {
        const selectedRole =
          role === "umkm" ? "pemilik_umkm" : "pelanggan";

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: {
              full_name: fullName.trim(),
              role: selectedRole,
              ...(role === "umkm"
                ? { business_name: businessName.trim() }
                : {}),
            },
          },
        });

        if (error) throw error;

        if (!data.user) {
          throw new Error("Pendaftaran belum berhasil. Coba kembali.");
        }

        if (data.session) {
          const userRole = await prepareUser(data.user);

          window.location.assign(
            userRole === "pemilik_umkm" ? "/dashboard" : "/"
          );
          return;
        }

        showMessage(
          "Pendaftaran berhasil. Periksa email untuk konfirmasi akun, lalu masuk kembali.",
          "success"
        );

        setMode("login");
        setPassword("");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        const userRole = await prepareUser(data.user);

        window.location.assign(
          userRole === "pemilik_umkm" ? "/dashboard" : "/"
        );
      }
    } catch (error) {
      console.error("Autentikasi LOKARA:", error);
      showMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 font-normal outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-blue-700 to-blue-950 p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <a href="/" className="text-3xl font-black tracking-tight">
          LOKA<span className="text-blue-300">RA</span>
        </a>

        <div className="relative z-10 max-w-xl">
          <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm">
            Ekosistem Digital UMKM Lokal
          </span>

          <h1 className="mt-8 text-5xl font-black leading-tight xl:text-6xl">
            Saatnya usaha lokal tumbuh lebih besar.
          </h1>

          <p className="mt-6 max-w-md text-lg leading-8 text-blue-100">
            Kelola bisnis, temukan mitra, dan buka peluang baru bersama
            LOKARA.
          </p>

          <div className="mt-10 grid grid-cols-2 gap-4">
            {[
              ["⌕", "Jelajahi UMKM"],
              ["▥", "Kelola usaha"],
              ["⇄", "Kolaborasi"],
              ["✳", "Asisten bisnis"],
            ].map(([icon, label]) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 p-4"
              >
                <span className="text-2xl">{icon}</span>
                <span className="text-sm font-semibold">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-sm text-blue-200">
          LOKARA · Tumbuh bersama usaha lokal.
        </p>

        <div className="absolute -bottom-24 -right-20 h-80 w-80 rounded-full border-[50px] border-white/5" />
        <div className="absolute -right-16 top-24 h-52 w-52 rounded-full bg-blue-400/10 blur-2xl" />
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <a
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-700"
          >
            ← Kembali ke Beranda
          </a>

          <div className="mt-8 lg:mt-0">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-xl font-black text-white lg:hidden">
              L
            </div>

            <p className="mt-6 text-sm font-bold uppercase tracking-[0.2em] text-blue-600">
              Selamat datang di LOKARA
            </p>

            <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-900">
              {mode === "login"
                ? "Masuk ke akunmu."
                : "Mulai perjalananmu."}
            </h2>

            <p className="mt-3 leading-7 text-slate-500">
              {mode === "login"
                ? "Lanjutkan perjalanan untuk mengembangkan usaha bersama."
                : "Buat akun untuk mengakses fitur ekosistem UMKM."}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 rounded-xl bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setNotice("");
              }}
              className={`rounded-lg py-3 text-sm font-bold transition ${
                mode === "login"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-500"
              }`}
            >
              Masuk
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("register");
                setNotice("");
              }}
              className={`rounded-lg py-3 text-sm font-bold transition ${
                mode === "register"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-500"
              }`}
            >
              Daftar
            </button>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-60"
          >
            <svg
              viewBox="0 0 48 48"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 3 13.3l7.8 6.1C12.5 13.6 17.8 9.5 24 9.5Z" />
              <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.6Z" />
              <path fill="#FBBC05" d="M10.8 28.6a14.5 14.5 0 0 1 0-9.2L3 13.3a24 24 0 0 0 0 21.4l7.8-6.1Z" />
              <path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.9l-7.6-5.9c-2.1 1.4-4.6 2.2-7.6 2.2-6.2 0-11.5-4.1-13.2-9.9L3 34.7C6.5 42.6 14.6 48 24 48Z" />
            </svg>
            {loading ? "Memproses..." : "Lanjutkan dengan Google"}
          </button>

          <div className="my-5 flex items-center gap-4">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-medium text-slate-400">
              ATAU DENGAN EMAIL
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === "register" && (
              <>
                <label className="block text-sm font-bold text-slate-700">
                  Nama lengkap
                  <input
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Masukkan nama lengkap"
                    className={inputClass}
                  />
                </label>

                <fieldset>
                  <legend className="text-sm font-bold text-slate-700">
                    Jenis akun
                  </legend>

                  <div className="mt-3 grid grid-cols-2 gap-3">
                    {[
                      {
                        value: "umkm",
                        title: "Pemilik UMKM",
                        desc: "Kelola usaha",
                      },
                      {
                        value: "masyarakat",
                        title: "Masyarakat",
                        desc: "Jelajahi usaha",
                      },
                    ].map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setRole(item.value)}
                        className={`rounded-xl border p-3 text-left transition ${
                          role === item.value
                            ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                            : "border-slate-200 bg-white hover:border-blue-200"
                        }`}
                      >
                        <span className="block text-sm font-bold">
                          {item.title}
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          {item.desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </fieldset>

                {role === "umkm" && (
                  <label className="block text-sm font-bold text-slate-700">
                    Nama usaha
                    <input
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Contoh: Dapur Bu Rina"
                      className={inputClass}
                    />
                  </label>
                )}
              </>
            )}

            <label className="block text-sm font-bold text-slate-700">
              Email
              <input
                required
                autoComplete="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className={inputClass}
              />
            </label>

            <label className="block text-sm font-bold text-slate-700">
              <span className="flex items-center justify-between gap-2">
                <span>Kata sandi</span>

                {mode === "login" && (
                  <a
                    href="/forgot-password"
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                  >
                    Lupa kata sandi?
                  </a>
                )}
              </span>

              <div className="relative mt-2">
                <input
                  required
                  minLength={6}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className={`${inputClass} mt-0 pr-24`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-blue-700"
                >
                  {showPassword ? "Sembunyikan" : "Lihat"}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 px-5 py-4 font-bold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Memproses..."
                : mode === "login"
                  ? "Masuk ke LOKARA →"
                  : "Buat Akun →"}
            </button>
          </form>

          {notice && (
            <div
              role="status"
              aria-live="polite"
              className={`mt-5 rounded-xl border p-4 text-sm leading-6 ${
                noticeType === "success"
                  ? "border-green-200 bg-green-50 text-green-800"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {notice}
            </div>
          )}

          <p className="mt-6 text-center text-xs leading-6 text-slate-400">
            Dengan melanjutkan, kamu menyetujui ketentuan penggunaan LOKARA.
            Gunakan kata sandi yang aman.
          </p>
        </div>
      </section>
    </main>
  );
}

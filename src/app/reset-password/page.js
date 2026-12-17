
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [validSession, setValidSession] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    if (!supabase) {
      setMessage("Konfigurasi Supabase belum tersedia.");
      setLoading(false);
      return;
    }

    async function checkSession() {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        setMessage(error.message);
      } else if (session?.user) {
        setValidSession(true);
      } else {
        setMessage(
          "Sesi pemulihan tidak ditemukan atau sudah kedaluwarsa. Minta tautan pemulihan baru."
        );
      }

      setLoading(false);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (
        event === "PASSWORD_RECOVERY" ||
        (event === "SIGNED_IN" && session?.user)
      ) {
        setValidSession(true);
        setMessage("");
      }
    });

    checkSession();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!supabase) {
      setMessage("Konfigurasi Supabase belum tersedia.");
      return;
    }

    if (password.length < 6) {
      setMessage("Kata sandi harus terdiri dari minimal 6 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) throw error;

      setSuccess(true);
      setMessage("Kata sandi berhasil diperbarui. Silakan masuk kembali.");

      await supabase.auth.signOut();

      setTimeout(() => {
        router.replace("/login");
      }, 1500);
    } catch (error) {
      console.error("Reset kata sandi:", error);
      setSuccess(false);
      setMessage(error.message || "Kata sandi gagal diperbarui.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">Memeriksa tautan pemulihan...</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <a href="/" className="text-2xl font-black text-blue-700">
          LOKARA
        </a>

        <h1 className="mt-8 text-3xl font-black text-slate-900">
          Buat kata sandi baru
        </h1>

        <p className="mt-3 leading-7 text-slate-500">
          Gunakan kata sandi baru yang kuat dan tidak digunakan di akun lain.
        </p>

        {validSession && !success ? (
          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <label className="block text-sm font-bold text-slate-700">
              Kata sandi baru
              <input
                required
                minLength={6}
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Minimal 6 karakter"
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3.5 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
            </label>

            <label className="block text-sm font-bold text-slate-700">
              Konfirmasi kata sandi
              <input
                required
                minLength={6}
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Ulangi kata sandi baru"
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3.5 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
            </label>

            {message && (
              <p
                role="status"
                className={`rounded-xl border p-3 text-sm leading-6 ${
                  success
                    ? "border-green-200 bg-green-50 text-green-800"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-blue-600 px-5 py-4 font-bold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan kata sandi baru"}
            </button>
          </form>
        ) : (
          <div className="mt-6">
            {message && (
              <p
                role="status"
                className={`rounded-xl border p-3 text-sm leading-6 ${
                  success
                    ? "border-green-200 bg-green-50 text-green-800"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {message}
              </p>
            )}

            <a
              href="/forgot-password"
              className="mt-5 inline-flex font-bold text-blue-700 hover:text-blue-900"
            >
              Minta tautan baru →
            </a>
          </div>
        )}

        <a
          href="/login"
          className="mt-6 block text-center text-sm font-semibold text-blue-700 hover:text-blue-900"
        >
          Kembali ke login
        </a>
      </div>
    </main>
  );
}

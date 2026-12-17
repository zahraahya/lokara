
"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!supabase) {
      setMessage("Konfigurasi Supabase belum tersedia.");
      setSuccess(false);
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/reset-password`,
        }
      );

      if (error) throw error;

      setSuccess(true);
      setMessage(
        "Jika email tersebut terdaftar, tautan pemulihan akan dikirim. Periksa kotak masuk dan folder spam."
      );
    } catch (error) {
      console.error("Permintaan reset kata sandi:", error);
      setSuccess(false);

      if (error.message?.toLowerCase().includes("rate limit")) {
        setMessage(
          "Batas pengiriman email tercapai. Tunggu beberapa saat sebelum mencoba kembali."
        );
      } else {
        setMessage(error.message || "Gagal meminta tautan pemulihan.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <a href="/" className="text-2xl font-black text-blue-700">
          LOKARA
        </a>

        <h1 className="mt-8 text-3xl font-black text-slate-900">
          Lupa kata sandi?
        </h1>

        <p className="mt-3 leading-7 text-slate-500">
          Masukkan email akunmu. Kami akan membantumu memulihkan akses.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <label className="block text-sm font-bold text-slate-700">
            Email
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@email.com"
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
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 px-5 py-4 font-bold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? "Mengirim..." : "Kirim tautan pemulihan"}
          </button>
        </form>

        <a
          href="/login"
          className="mt-6 block text-center text-sm font-semibold text-blue-700 hover:text-blue-900"
        >
          ← Kembali ke halaman masuk
        </a>
      </div>
    </main>
  );
}

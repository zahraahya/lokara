
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Memverifikasi akun Google...");

  useEffect(() => {
    let cancelled = false;

    async function finishAuthentication() {
      try {
        if (!supabase) {
          throw new Error("Konfigurasi Supabase belum tersedia.");
        }

        const url = new URL(window.location.href);
        const authError =
          url.searchParams.get("error_description") ||
          url.searchParams.get("error");

        if (authError) {
          throw new Error(decodeURIComponent(authError.replace(/\+/g, " ")));
        }

        const code = url.searchParams.get("code");

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        }

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (!session?.user) {
          throw new Error(
            "Sesi login tidak ditemukan. Silakan coba masuk dengan Google lagi."
          );
        }

        const user = session.user;

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("id, role")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        if (cancelled) return;

        if (!profile?.role) {
          router.replace("/onboarding");
          return;
        }

        router.replace(
          profile.role === "pemilik_umkm" ? "/dashboard" : "/umkm"
        );
      } catch (error) {
        console.error("Callback autentikasi LOKARA:", error);

        if (!cancelled) {
          setMessage(
            error?.message ||
              "Autentikasi gagal. Silakan kembali ke halaman login."
          );
        }
      }
    }

    finishAuthentication();

    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-2xl font-black text-white">
          L
        </div>

        <h1 className="mt-6 text-2xl font-black text-slate-900">
          Autentikasi LOKARA
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-500">{message}</p>

        <a
          href="/login"
          className="mt-6 inline-flex rounded-xl bg-blue-600 px-5 py-3 font-bold text-white hover:bg-blue-700"
        >
          Kembali ke login
        </a>
      </div>
    </main>
  );
}

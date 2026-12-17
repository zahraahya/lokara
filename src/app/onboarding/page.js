
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function OnboardingPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("masyarakat");
  const [businessName, setBusinessName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        if (!supabase) {
          throw new Error("Konfigurasi Supabase belum tersedia.");
        }

        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) throw error;

        if (!session?.user) {
          router.replace("/login");
          return;
        }

        const currentUser = session.user;

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("id, full_name, role")
          .eq("id", currentUser.id)
          .maybeSingle();

        if (profileError) throw profileError;

        if (!active) return;

        if (profile?.role) {
          router.replace(
            profile.role === "pemilik_umkm" ? "/dashboard" : "/umkm"
          );
          return;
        }

        setUser(currentUser);
        setFullName(
          profile?.full_name ||
            currentUser.user_metadata?.full_name ||
            currentUser.user_metadata?.name ||
            ""
        );
      } catch (error) {
        console.error("Memuat onboarding:", error);
        if (active) setNotice(error.message || "Gagal memuat akun.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadUser();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!supabase || !user) {
      setNotice("Sesi akun tidak ditemukan. Silakan masuk kembali.");
      return;
    }

    if (role === "umkm" && !businessName.trim()) {
      setNotice("Nama usaha wajib diisi untuk akun pemilik UMKM.");
      return;
    }

    setSaving(true);
    setNotice("");

    try {
      const selectedRole =
        role === "umkm" ? "pemilik_umkm" : "pelanggan";

      const { error: profileError } = await supabase.from("profiles").upsert(
        {
          id: user.id,
          full_name: fullName.trim(),
          role: selectedRole,
        },
        { onConflict: "id" }
      );

      if (profileError) throw profileError;

      if (selectedRole === "pemilik_umkm") {
        const { data: businesses, error: businessReadError } =
          await supabase
            .from("umkm_businesses")
            .select("id")
            .eq("owner_id", user.id)
            .limit(1);

        if (businessReadError) throw businessReadError;

        if (!businesses?.length) {
          const { error: businessInsertError } = await supabase
            .from("umkm_businesses")
            .insert({
              owner_id: user.id,
              name: businessName.trim(),
              category: "Lainnya",
              description: "",
              location: "",
              products: [],
              status: "draft",
            });

          if (businessInsertError) throw businessInsertError;
        }
      }

      router.replace(selectedRole === "pemilik_umkm" ? "/dashboard" : "/umkm");
    } catch (error) {
      console.error("Menyimpan profil LOKARA:", error);
      setNotice(
        error?.message ||
          "Profil gagal disimpan. Periksa kebijakan akses database Supabase."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">Memuat akun...</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <a href="/" className="text-2xl font-black tracking-tight text-blue-700">
          LOKARA
        </a>

        <p className="mt-8 text-sm font-bold uppercase tracking-widest text-blue-600">
          Langkah terakhir
        </p>

        <h1 className="mt-3 text-3xl font-black text-slate-900">
          Lengkapi profilmu
        </h1>

        <p className="mt-3 leading-7 text-slate-500">
          Pilih jenis akun agar LOKARA dapat menampilkan fitur yang sesuai.
        </p>

        {user && (
          <p className="mt-5 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
            Akun Google: <strong>{user.email}</strong>
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <label className="block text-sm font-bold text-slate-700">
            Nama lengkap
            <input
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
              placeholder="Masukkan nama lengkap"
            />
          </label>

          <fieldset>
            <legend className="text-sm font-bold text-slate-700">
              Saya ingin menggunakan LOKARA sebagai
            </legend>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setRole("umkm")}
                className={`rounded-xl border p-4 text-left ${
                  role === "umkm"
                    ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                    : "border-slate-200"
                }`}
              >
                <span className="block font-bold text-slate-900">
                  Pemilik UMKM
                </span>
                <span className="mt-1 block text-sm text-slate-500">
                  Mengelola profil dan usaha.
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRole("masyarakat")}
                className={`rounded-xl border p-4 text-left ${
                  role === "masyarakat"
                    ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                    : "border-slate-200"
                }`}
              >
                <span className="block font-bold text-slate-900">
                  Masyarakat
                </span>
                <span className="mt-1 block text-sm text-slate-500">
                  Menjelajahi usaha lokal.
                </span>
              </button>
            </div>
          </fieldset>

          {role === "umkm" && (
            <label className="block text-sm font-bold text-slate-700">
              Nama usaha
              <input
                required
                value={businessName}
                onChange={(event) => setBusinessName(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500"
                placeholder="Contoh: Dapur Bu Rina"
              />
            </label>
          )}

          {notice && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={saving || !user}
            className="w-full rounded-xl bg-blue-600 px-5 py-4 font-bold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? "Menyimpan profil..." : "Simpan dan lanjutkan →"}
          </button>
        </form>
      </div>
    </main>
  );
}


"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

function initials(name) {
  return (
    String(name || "LOKARA")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "L"
  );
}

const menuLinkClass =
  "flex w-full items-center rounded-xl px-3.5 py-3 text-left text-sm font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600";

export default function AccountMenu() {
  const [account, setAccount] = useState(null);
  const [initialized, setInitialized] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [menuError, setMenuError] = useState("");
  const containerRef = useRef(null);

  useEffect(() => {
    if (!supabase) {
      setInitialized(true);
      return undefined;
    }

    let mounted = true;

    async function loadAccount(user) {
      if (!user) {
        if (mounted) {
          setAccount(null);
          setInitialized(true);
          setMenuOpen(false);
        }
        return;
      }

      const metadata = user.user_metadata || {};
      const emailName = user.email?.split("@")[0] || "Akun Saya";

      let fullName = metadata.full_name || metadata.name || emailName;
      let role = metadata.role || "pelanggan";
      let businessName = "";

      try {
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("full_name, role")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) {
          console.warn(
            "Profil menu akun belum dapat dimuat:",
            profileError.message
          );
        }

        if (profile) {
          fullName = profile.full_name || fullName;
          role = profile.role || role;
        }

        if (role === "pemilik_umkm") {
          const { data: business, error: businessError } = await supabase
            .from("umkm_businesses")
            .select("name")
            .eq("owner_id", user.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (businessError) {
            console.warn(
              "Nama usaha belum dapat dimuat:",
              businessError.message
            );
          }

          businessName = business?.name || metadata.business_name || "";
        }
      } catch (error) {
        console.warn("Menu akun menggunakan informasi sesi:", error);
      }

      if (!mounted) return;

      const displayName = businessName || fullName;

      setAccount({
        id: user.id,
        email: user.email || "",
        name: displayName,
        detail:
          role === "admin"
            ? "Administrator LOKARA"
            : businessName
              ? fullName
              : role === "pemilik_umkm"
                ? "Pemilik UMKM"
                : "Akun LOKARA",
        role,
        initials: initials(displayName),
      });

      setInitialized(true);
    }

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) {
          console.warn("Sesi akun belum dapat dibaca:", error.message);
        }

        return loadAccount(data?.session?.user || null);
      })
      .catch((error) => {
        console.warn("Gagal memuat sesi akun:", error);

        if (mounted) setInitialized(true);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        queueMicrotask(() => {
          void loadAccount(session?.user || null);
        });
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;

    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  async function handleSignOut() {
    if (!supabase || signingOut) return;

    setSigningOut(true);
    setMenuError("");

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      window.location.assign("/login");
    } catch (error) {
      console.error("Gagal keluar dari LOKARA:", error);

      setMenuError(
        error?.message || "Gagal keluar. Silakan coba lagi."
      );

      setSigningOut(false);
    }
  }

  if (!initialized) {
    return (
      <span
        aria-hidden="true"
        className="inline-block h-11 w-32 animate-pulse rounded-full bg-slate-100"
      />
    );
  }

  if (!account) {
    return (
      <a
        href="/login"
        className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#123b7a] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0e2f63] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:px-5"
      >
        Masuk / Daftar
      </a>
    );
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-label="Buka menu akun"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-controls="lokara-account-menu"
        onClick={() => {
          setMenuError("");
          setMenuOpen((open) => !open);
        }}
        className="inline-flex max-w-[220px] items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pl-1.5 pr-3 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:gap-3"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#123b7a] text-xs font-black text-white sm:h-10 sm:w-10 sm:text-sm">
          {account.initials}
        </span>

        <span className="min-w-0 text-left">
          <span className="block max-w-28 truncate text-xs font-bold text-slate-900 sm:max-w-36 sm:text-sm">
            {account.name}
          </span>

          <span className="block max-w-28 truncate text-[10px] font-medium text-slate-500 sm:max-w-36 sm:text-[11px]">
            {account.detail}
          </span>
        </span>

        <span
          aria-hidden="true"
          className="ml-0.5 text-xs text-slate-500"
        >
          {menuOpen ? "▴" : "▾"}
        </span>
      </button>

      {menuOpen && (
        <div
          id="lokara-account-menu"
          role="menu"
          aria-label="Menu akun LOKARA"
          className="absolute right-0 top-full z-[60] mt-3 w-[min(19rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-2.5 shadow-2xl shadow-slate-900/15"
        >
          <div className="rounded-xl bg-slate-50 px-3.5 py-3">
            <p className="truncate text-sm font-bold text-slate-900">
              {account.name}
            </p>

            <p className="mt-0.5 truncate text-xs text-slate-500">
              {account.email}
            </p>
          </div>

          <div className="my-2 h-px bg-slate-100" />

          {account.role === "admin" && (
            <>
              <div className="px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-blue-700">
                Administrasi
              </div>

              <a
                role="menuitem"
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center rounded-xl bg-blue-50 px-3.5 py-3 text-left text-sm font-bold text-blue-800 transition hover:bg-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                <span>Panel Admin</span>
                <span className="ml-auto">↗</span>
              </a>

              <div className="my-2 h-px bg-slate-100" />
            </>
          )}

          {account.role === "pemilik_umkm" && (
            <>
              <a
                role="menuitem"
                href="/dashboard"
                onClick={() => setMenuOpen(false)}
                className={menuLinkClass}
              >
                Dashboard usaha
                <span className="ml-auto text-slate-400">↗</span>
              </a>

              <a
                role="menuitem"
                href="/dashboard/profil"
                onClick={() => setMenuOpen(false)}
                className={menuLinkClass}
              >
                Edit profil usaha
                <span className="ml-auto text-slate-400">↗</span>
              </a>
            </>
          )}

          <a
            role="menuitem"
            href="/umkm"
            onClick={() => setMenuOpen(false)}
            className={menuLinkClass}
          >
            Jelajahi UMKM
            <span className="ml-auto text-slate-400">↗</span>
          </a>

          <a
            role="menuitem"
            href="/kolaborasi"
            onClick={() => setMenuOpen(false)}
            className={menuLinkClass}
          >
            Kolaborasi usaha
            <span className="ml-auto text-slate-400">↗</span>
          </a>

          <a
            role="menuitem"
            href="/asisten"
            onClick={() => setMenuOpen(false)}
            className={menuLinkClass}
          >
            Asisten AI
            <span className="ml-auto text-slate-400">↗</span>
          </a>

          <div className="my-2 h-px bg-slate-100" />

          {menuError && (
            <p
              role="alert"
              className="mb-2 rounded-xl bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700"
            >
              {menuError}
            </p>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex w-full items-center rounded-xl px-3.5 py-3 text-left text-sm font-bold text-rose-700 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60"
          >
            {signingOut ? "Keluar..." : "Keluar dari akun"}
            <span className="ml-auto" aria-hidden="true">
              ↗
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

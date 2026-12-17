
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function dateISO(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatTanggal(value) {
  if (!value) return "-";

  const [year, month, day] = String(value).slice(0, 10).split("-");

  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    12
  ).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getErrorMessage(error) {
  if (!error) return "Terjadi kesalahan yang tidak diketahui.";

  return (
    error.message ||
    error.details ||
    error.hint ||
    JSON.stringify(error) ||
    "Terjadi kesalahan yang tidak diketahui."
  );
}

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [businessName, setBusinessName] = useState("Usaha Saya");
  const [businesses, setBusinesses] = useState([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const [showModal, setShowModal] = useState(false);
  const [today, setToday] = useState("");

  const [form, setForm] = useState({
    name: "",
    type: "income",
    amount: "",
  });

  const showNotice = useCallback((message, type = "success") => {
    setNotice(message);
    setNoticeType(type);
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);

    try {
      if (!supabase) {
        router.replace("/login");
        return;
      }

      const {
        data: { user: currentUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!currentUser) {
        router.replace("/login");
        return;
      }

      // Verifikasi role langsung dari tabel profiles.
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, role")
        .eq("id", currentUser.id)
        .maybeSingle();

      if (profileError) {
        console.error("Gagal mengambil profil:", profileError);
        showNotice(
          "Status akun tidak dapat diverifikasi. Silakan coba lagi.",
          "error"
        );
        return;
      }

      // Tolak akses jika profil tidak ditemukan atau bukan pemilik UMKM.
      if (!profile || profile.role !== "pemilik_umkm") {
        router.replace("/");
        return;
      }

      setUser(currentUser);

      // Ambil hanya UMKM milik pengguna yang sedang login.
      const { data: businessData, error: businessError } = await supabase
        .from("umkm_businesses")
        .select("id, owner_id, name, category, status, image_url")
        .eq("owner_id", currentUser.id)
        .order("created_at", { ascending: false });

      if (businessError) throw businessError;

      const ownedBusinesses = businessData || [];
      setBusinesses(ownedBusinesses);

      if (ownedBusinesses.length === 0) {
        setSelectedBusinessId("");
        setBusinessName("Usaha Saya");
        setTransactions([]);
        return;
      }

      const storageKey = `lokara:selected-business:${currentUser.id}`;
      const savedBusinessId = window.localStorage.getItem(storageKey);

      const activeBusiness =
        ownedBusinesses.find((item) => item.id === savedBusinessId) ||
        ownedBusinesses[0];

      setSelectedBusinessId(activeBusiness.id);
      window.localStorage.setItem(storageKey, activeBusiness.id);
      setBusinessName(activeBusiness.name || "Usaha Saya");

      // Tampilkan transaksi hanya untuk UMKM yang dipilih.
      const { data: transactionData, error: transactionError } =
        await supabase
          .from("transactions")
          .select(
            "id, owner_id, business_id, title, type, amount, transaction_date, created_at"
          )
          .eq("owner_id", currentUser.id)
          .eq("business_id", activeBusiness.id)
          .order("transaction_date", { ascending: false })
          .order("created_at", { ascending: false });

      if (transactionError) throw transactionError;

      setTransactions(transactionData || []);
    } catch (error) {
      console.error("Gagal memuat dashboard:", error);

      showNotice(
        `Gagal memuat dashboard: ${getErrorMessage(error)}`,
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [router, showNotice]);

  useEffect(() => {
    setToday(dateISO());
    void loadDashboard();
  }, [loadDashboard]);

  const totals = useMemo(() => {
    const income = transactions
      .filter((item) => item.type === "income")
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);

    const expense = transactions
      .filter((item) => item.type === "expense")
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);

    return {
      income,
      expense,
      profit: income - expense,
      count: transactions.length,
    };
  }, [transactions]);

  const salesData = useMemo(() => {
    if (!today) return [];

    const [year, month, day] = today.split("-").map(Number);

    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(year, month - 1, day - (6 - index), 12);
      const isoDate = dateISO(date);

      const income = transactions
        .filter(
          (item) =>
            item.type === "income" &&
            String(item.transaction_date).slice(0, 10) === isoDate
        )
        .reduce((sum, item) => sum + Number(item.amount || 0), 0);

      return {
        date: isoDate,
        label: date.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
        }),
        income,
      };
    });
  }, [transactions, today]);

  const maxSales = Math.max(1, ...salesData.map((item) => item.income));

  function handleBusinessChange(event) {
    const nextBusinessId = event.target.value;

    if (
      !nextBusinessId ||
      !businesses.some((item) => item.id === nextBusinessId)
    ) {
      return;
    }

    if (user?.id) {
      window.localStorage.setItem(
        `lokara:selected-business:${user.id}`,
        nextBusinessId
      );
    }

    setSelectedBusinessId(nextBusinessId);

    const selectedBusiness = businesses.find(
      (item) => item.id === nextBusinessId
    );

    setBusinessName(selectedBusiness?.name || "Usaha Saya");

    // Muat ulang dashboard agar transaksi mengikuti UMKM pilihan.
    void loadDashboard();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!user) {
      showNotice(
        "Sesi login tidak ditemukan. Silakan login kembali.",
        "error"
      );
      return;
    }

    const title = form.name.trim();
    const amount = Number(form.amount);

    if (!title) {
      showNotice("Nama transaksi wajib diisi.", "error");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      showNotice("Nominal transaksi harus lebih dari Rp0.", "error");
      return;
    }

    if (!["income", "expense"].includes(form.type)) {
      showNotice("Jenis transaksi tidak valid.", "error");
      return;
    }

    if (
      !selectedBusinessId ||
      !businesses.some((item) => item.id === selectedBusinessId)
    ) {
      showNotice(
        "Pilih UMKM terlebih dahulu sebelum mencatat transaksi.",
        "error"
      );
      return;
    }

    setSaving(true);
    setNotice("");

    try {
      const {
        data: { user: currentUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!currentUser) {
        router.replace("/login");
        return;
      }

      // Periksa kembali role sebelum menyimpan transaksi.
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", currentUser.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (!profile || profile.role !== "pemilik_umkm") {
        router.replace("/");
        return;
      }

      const payload = {
        owner_id: currentUser.id,
        business_id: selectedBusinessId,
        title,
        type: form.type,
        amount,
        transaction_date: dateISO(),
      };

      const { data, error } = await supabase
        .from("transactions")
        .insert(payload)
        .select(
          "id, owner_id, business_id, title, type, amount, transaction_date, created_at"
        )
        .single();

      if (error) throw error;

      setTransactions((previous) => [data, ...previous]);

      setForm({
        name: "",
        type: "income",
        amount: "",
      });

      setShowModal(false);
      showNotice("Transaksi berhasil disimpan!");
    } catch (error) {
      console.error("Gagal menyimpan transaksi:", error);

      showNotice(
        `Gagal menyimpan transaksi: ${getErrorMessage(error)}`,
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(transactionId) {
    const confirmed = window.confirm(
      "Yakin ingin menghapus transaksi ini?"
    );

    if (!confirmed) return;

    setDeletingId(transactionId);
    setNotice("");

    try {
      const {
        data: { user: currentUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!currentUser) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", currentUser.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (!profile || profile.role !== "pemilik_umkm") {
        router.replace("/");
        return;
      }

      const { error } = await supabase
        .from("transactions")
        .delete()
        .eq("id", transactionId)
        .eq("owner_id", currentUser.id)
        .eq("business_id", selectedBusinessId);

      if (error) throw error;

      setTransactions((previous) =>
        previous.filter((item) => item.id !== transactionId)
      );

      showNotice("Transaksi berhasil dihapus.");
    } catch (error) {
      console.error("Gagal menghapus transaksi:", error);

      showNotice(
        `Gagal menghapus transaksi: ${getErrorMessage(error)}`,
        "error"
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function handleLogout() {
    if (!supabase) {
      router.replace("/");
      return;
    }

    const { error } = await supabase.auth.signOut();

    if (error) {
      showNotice(`Gagal logout: ${getErrorMessage(error)}`, "error");
      return;
    }

    router.replace("/login");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          <p className="text-sm font-medium text-slate-600">
            Memverifikasi akses dashboard...
          </p>
        </div>
      </main>
    );
  }

  // Hindari menampilkan dashboard jika pengguna tidak terverifikasi.
  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <div className="text-center">
          <h1 className="text-xl font-bold text-slate-900">
            Mengarahkan kembali...
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Silakan tunggu sebentar.
          </p>
          <a
            href="/"
            className="mt-5 inline-flex items-center gap-2 font-semibold text-blue-700 hover:text-blue-900"
          >
            <span aria-hidden="true">⌂</span>
            Kembali ke Beranda
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <a
            href="/"
            className="text-2xl font-black tracking-tight text-blue-700"
            aria-label="Kembali ke Beranda LOKARA"
          >
            LOKARA<span className="text-slate-800">.</span>
          </a>

          <nav
            aria-label="Navigasi dashboard"
            className="flex items-center gap-2 sm:gap-3"
          >
            <a
              href="/"
              className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              <span aria-hidden="true">⌂</span>
              <span className="hidden sm:inline"> Beranda</span>
            </a>

            <a
              href="/umkm"
              className="hidden rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 sm:block"
            >
              Jelajahi UMKM
            </a>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              Keluar
            </button>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        <section className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm font-semibold text-blue-700">
              DASHBOARD PEMILIK UMKM
            </p>

            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              Halo, {businessName}!
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Pantau kondisi keuangan dan kelola transaksi usahamu dalam satu
              tempat.
            </p>

            {businesses.length > 0 && (
              <label className="mt-5 block max-w-md text-sm font-semibold text-slate-700">
                UMKM yang sedang dikelola
                <select
                  value={selectedBusinessId}
                  onChange={handleBusinessChange}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  {businesses.map((business) => (
                    <option key={business.id} value={business.id}>
                      {business.name || "Usaha tanpa nama"}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard/profil")}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-100"
            >
              Edit Profil Usaha
            </button>

            <button
              type="button"
              onClick={() => {
                if (!selectedBusinessId) {
                  showNotice(
                    "Buat profil UMKM terlebih dahulu sebelum mencatat transaksi.",
                    "error"
                  );
                  return;
                }

                setShowModal(true);
              }}
              className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800"
            >
              + Catat Transaksi
            </button>
          </div>
        </section>

        {businesses.length === 0 && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-900">
            Akun ini belum memiliki UMKM. Buka{" "}
            <strong>Edit Profil Usaha</strong> untuk membuat profil usaha
            terlebih dahulu.
          </div>
        )}

        {notice && (
          <div
            role="status"
            className={`mb-6 rounded-xl border px-4 py-3 text-sm ${
              noticeType === "error"
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="break-words">{notice}</p>
              <button
                type="button"
                onClick={() => setNotice("")}
                className="shrink-0 font-bold"
                aria-label="Tutup pemberitahuan"
              >
                ×
              </button>
            </div>
          </div>
        )}

        <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Total Pemasukan
              </p>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-xl">
                ↗
              </span>
            </div>
            <p className="text-2xl font-black text-emerald-700">
              {formatRupiah(totals.income)}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Akumulasi seluruh pemasukan
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Total Pengeluaran
              </p>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-xl">
                ↘
              </span>
            </div>
            <p className="text-2xl font-black text-red-600">
              {formatRupiah(totals.expense)}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Akumulasi seluruh pengeluaran
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Keuntungan Bersih
              </p>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-xl">
                ◈
              </span>
            </div>
            <p
              className={`text-2xl font-black ${
                totals.profit >= 0 ? "text-blue-700" : "text-red-600"
              }`}
            >
              {formatRupiah(totals.profit)}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Pemasukan dikurangi pengeluaran
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Total Transaksi
              </p>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-xl">
                ▤
              </span>
            </div>
            <p className="text-2xl font-black text-slate-800">
              {totals.count}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Semua transaksi yang tercatat
            </p>
          </article>
        </section>

        <section className="mb-8 grid gap-6 lg:grid-cols-5">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-3">
            <div className="mb-6">
              <h2 className="text-lg font-bold">Grafik Pemasukan</h2>
              <p className="mt-1 text-sm text-slate-500">
                Pemasukan selama tujuh hari terakhir
              </p>
            </div>

            <div className="flex h-56 items-end gap-3 border-b border-slate-100 pb-2">
              {salesData.map((item) => {
                const height =
                  item.income > 0
                    ? Math.max((item.income / maxSales) * 100, 5)
                    : 0;

                return (
                  <div
                    key={item.date}
                    className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                  >
                    <div className="flex h-full w-full items-end justify-center">
                      <div
                        title={`${item.label}: ${formatRupiah(item.income)}`}
                        className="w-full max-w-12 rounded-t-lg bg-blue-600 transition-all hover:bg-blue-700"
                        style={{ height: `${height}%` }}
                      />
                    </div>
                    <span className="whitespace-nowrap text-[10px] text-slate-500 sm:text-xs">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="mt-4 text-xs text-slate-400">
              Grafik dihitung berdasarkan transaksi bertipe income.
            </p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <h2 className="text-lg font-bold">Ringkasan Keuangan</h2>
            <p className="mt-1 text-sm text-slate-500">
              Gambaran kondisi keuangan usahamu
            </p>

            <div className="mt-6 space-y-5">
              <div>
                <div className="mb-2 flex justify-between gap-3 text-sm">
                  <span className="text-slate-500">Pemasukan</span>
                  <span className="font-bold text-emerald-700">
                    {formatRupiah(totals.income)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{
                      width: `${
                        totals.income + totals.expense > 0
                          ? (totals.income /
                              (totals.income + totals.expense)) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex justify-between gap-3 text-sm">
                  <span className="text-slate-500">Pengeluaran</span>
                  <span className="font-bold text-red-600">
                    {formatRupiah(totals.expense)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-red-500"
                    style={{
                      width: `${
                        totals.income + totals.expense > 0
                          ? (totals.expense /
                              (totals.income + totals.expense)) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div className="rounded-xl bg-blue-50 p-4">
                <p className="text-sm text-blue-700">Saldo bersih usaha</p>
                <p className="mt-1 text-xl font-black text-blue-800">
                  {formatRupiah(totals.profit)}
                </p>
              </div>
            </div>
          </article>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold">Riwayat Transaksi</h2>
              <p className="mt-1 text-sm text-slate-500">
                Catatan pemasukan dan pengeluaran usaha
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!selectedBusinessId) {
                  showNotice(
                    "Buat profil UMKM terlebih dahulu sebelum mencatat transaksi.",
                    "error"
                  );
                  return;
                }

                setShowModal(true);
              }}
              className="self-start rounded-xl bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700 transition hover:bg-blue-100 sm:self-auto"
            >
              + Tambah Transaksi
            </button>
          </div>

          {transactions.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
                ▤
              </div>
              <h3 className="font-bold text-slate-800">
                Belum ada transaksi
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                Mulai catat pemasukan atau pengeluaran agar kondisi keuangan
                usahamu dapat dipantau.
              </p>
              <button
                type="button"
                onClick={() => {
                  if (!selectedBusinessId) {
                    showNotice(
                      "Buat profil UMKM terlebih dahulu sebelum mencatat transaksi.",
                      "error"
                    );
                    return;
                  }

                  setShowModal(true);
                }}
                className="mt-5 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800"
              >
                Catat Transaksi Pertama
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Nama Transaksi</th>
                    <th className="px-6 py-4 font-semibold">Jenis</th>
                    <th className="px-6 py-4 font-semibold">Tanggal</th>
                    <th className="px-6 py-4 text-right font-semibold">
                      Nominal
                    </th>
                    <th className="px-6 py-4 text-center font-semibold">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-semibold text-slate-800">
                        {item.title}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                            item.type === "income"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {item.type === "income"
                            ? "Pemasukan"
                            : "Pengeluaran"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {formatTanggal(item.transaction_date)}
                      </td>
                      <td
                        className={`px-6 py-4 text-right font-bold ${
                          item.type === "income"
                            ? "text-emerald-700"
                            : "text-red-600"
                        }`}
                      >
                        {item.type === "income" ? "+" : "−"}
                        {formatRupiah(item.amount)}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => handleDelete(item.id)}
                          className="rounded-lg px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {deletingId === item.id ? "Menghapus..." : "Hapus"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="py-8 text-center text-xs text-slate-400">
          © {today ? today.slice(0, 4) : "LOKARA"} LOKARA. Dashboard UMKM.
        </footer>
      </div>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowModal(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="transaction-modal-title"
            className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  KEUANGAN UMKM
                </p>
                <h2
                  id="transaction-modal-title"
                  className="mt-2 text-2xl font-black"
                >
                  Catat Transaksi
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Masukkan detail transaksi yang ingin dicatat.
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setShowModal(false)}
                className="rounded-lg px-3 py-1 text-2xl text-slate-400 hover:bg-slate-100 disabled:opacity-50"
                aria-label="Tutup formulir"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="transaction-name"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Nama transaksi
                </label>
                <input
                  id="transaction-name"
                  type="text"
                  required
                  maxLength={150}
                  value={form.name}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      name: event.target.value,
                    }))
                  }
                  placeholder="Contoh: Penjualan produk"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div>
                <label
                  htmlFor="transaction-type"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Jenis transaksi
                </label>
                <select
                  id="transaction-type"
                  required
                  value={form.type}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      type: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                >
                  <option value="income">Pemasukan</option>
                  <option value="expense">Pengeluaran</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="transaction-amount"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Nominal (Rp)
                </label>
                <input
                  id="transaction-amount"
                  type="number"
                  required
                  min="1"
                  step="1"
                  value={form.amount}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      amount: event.target.value,
                    }))
                  }
                  placeholder="Contoh: 50000"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Transaksi"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

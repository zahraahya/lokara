
"use client";

import { useCallback, useEffect, useState } from "react";
import AccountMenu from "@/components/AccountMenu";
import { supabase } from "@/lib/supabase";

const ownerSuggestions = [
  "Bagaimana cara meningkatkan penjualan UMKM?",
  "Buatkan strategi promosi dengan modal kecil",
  "Bagaimana mengatur keuangan usaha?",
  "Buatkan ide konten media sosial untuk usahaku",
];

const customerSuggestions = [
  "Rekomendasikan makanan sesuai budget saya",
  "Aku ingin mencari UMKM makanan lokal",
  "Bantu cari makanan di daerah saya",
  "Rekomendasikan oleh-oleh khas daerah",
];

/* Normalisasi Markdown dari respons AI */
function normalizeMarkdown(text) {
  return String(text || "")
    .replace(/\r\n?/g, "\n")
    // Ubah Markdown yang dikirim dengan backslash menjadi Markdown normal.
    .replace(/\\([*_#`])/g, "$1")
    // Rapikan bullet yang menggunakan simbol bullet Unicode.
    .replace(/^\s*[•●▪]\s*/gm, "- ")
    .trim();
}

/* Render teks AI menjadi elemen React tanpa HTML mentah */
function renderInline(text, keyPrefix = "") {
  const pattern =
    /(\*\*[\s\S]+?\*\*|__[\s\S]+?__|(?<!\*)\*(?!\*)(?=\S)[\s\S]*?\S\*(?!\*)|(?<!_)_(?!_)(?=\S)[\s\S]*?\S_(?!_))/g;

  const parts = String(text).split(pattern);

  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;

    if (
      (part.startsWith("**") && part.endsWith("**")) ||
      (part.startsWith("__") && part.endsWith("__"))
    ) {
      return (
        <strong key={key} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (
      (part.startsWith("*") &&
        part.endsWith("*") &&
        !part.startsWith("**")) ||
      (part.startsWith("_") &&
        part.endsWith("_") &&
        !part.startsWith("__"))
    ) {
      return (
        <em key={key} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }

    return <span key={key}>{part}</span>;
  });
}

/* Menangani judul, daftar, paragraf, dan Markdown */
function AssistantMarkdown({ text }) {
  const normalized = normalizeMarkdown(text);
  const lines = normalized.split("\n");
  const blocks = [];
  let listItems = [];
  let listType = null;

  function flushList() {
    if (!listItems.length) return;

    const ListTag = listType === "ordered" ? "ol" : "ul";

    blocks.push(
      <ListTag
        key={`list-${blocks.length}`}
        className={`space-y-2 pl-5 ${
          listType === "ordered" ? "list-decimal" : "list-disc"
        }`}
      >
        {listItems.map((item, index) => (
          <li key={index}>{renderInline(item, `list-${index}`)}</li>
        ))}
      </ListTag>
    );

    listItems = [];
    listType = null;
  }

  lines.forEach((originalLine, index) => {
    const line = originalLine.trim();

    if (!line) {
      flushList();
      return;
    }

    // Judul Markdown: #, ##, ###
    const heading = line.match(/^(#{1,3})\s+(.+)$/);

    if (heading) {
      flushList();

      const level = heading[1].length;
      const headingClass =
        level === 1
          ? "text-lg font-extrabold text-slate-900"
          : level === 2
            ? "text-base font-extrabold text-slate-900"
            : "text-sm font-bold text-slate-900";

      blocks.push(
        <h3 key={`heading-${index}`} className={headingClass}>
          {renderInline(heading[2], `heading-${index}`)}
        </h3>
      );

      return;
    }

    // Garis pemisah Markdown.
    if (/^([-*_])\1{2,}$/.test(line.replace(/\s/g, ""))) {
      flushList();

      blocks.push(
        <hr
          key={`hr-${index}`}
          className="my-3 border-slate-200"
        />
      );

      return;
    }

    // Daftar dengan bullet atau nomor.
    const unordered = line.match(/^[-*+]\s+(.+)$/);
    const ordered = line.match(/^\d+[.)]\s+(.+)$/);

    if (unordered || ordered) {
      const nextType = ordered ? "ordered" : "unordered";

      if (listType && listType !== nextType) {
        flushList();
      }

      listType = nextType;
      listItems.push((unordered || ordered)[1]);
      return;
    }

    flushList();

    // Hapus backtick untuk inline code agar tidak terlihat sebagai simbol.
    const cleanLine = line.replace(/`([^`]+)`/g, "$1");

    blocks.push(
      <p key={`paragraph-${index}`} className="leading-7">
        {renderInline(cleanLine, `paragraph-${index}`)}
      </p>
    );
  });

  flushList();

  return <div className="space-y-3 break-words">{blocks}</div>;
}

function getInitialMessage(isOwner) {
  return {
    role: "assistant",
    text: isOwner
      ? "Halo, Sobat UMKM! 👋\n\nAku Asisten LOKARA, teman diskusi untuk membantu kamu mengembangkan usaha.\n\nKita bisa membahas strategi promosi, penjualan, keuangan, pelayanan pelanggan, dan ide pengembangan bisnis. Apa yang ingin kamu diskusikan?"
      : "Halo! 👋 Selamat datang di Asisten LOKARA.\n\nAku bisa membantumu menemukan inspirasi makanan dan UMKM lokal sesuai kebutuhan, kisaran harga, kategori, dan daerah yang kamu inginkan.\n\nKamu sedang ingin mencari apa hari ini? Kalau ingin rekomendasi terdekat, sebutkan juga daerah atau patokan lokasimu ya.",
  };
}

export default function AsistenPage() {
  const [userRole, setUserRole] = useState(null);
  const [accessToken, setAccessToken] = useState("");
  const [roleChecked, setRoleChecked] = useState(false);

  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [aiMode, setAiMode] = useState("ready");
  const [location, setLocation] = useState("");

  const isOwner = userRole === "pemilik_umkm";

  const loadUser = useCallback(async () => {
    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      if (!session?.user) {
        setAccessToken("");
        setUserRole("pelanggan");
        return;
      }

      setAccessToken(session.access_token || "");

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", session.user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      setUserRole(
        profile?.role === "pemilik_umkm"
          ? "pemilik_umkm"
          : "pelanggan"
      );
    } catch (error) {
      console.error("Gagal memeriksa akun Asisten:", error);
      setAccessToken("");
      setUserRole("pelanggan");
    } finally {
      setRoleChecked(true);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (!session?.user) {
          if (active) {
            setAccessToken("");
            setUserRole("pelanggan");
            setRoleChecked(true);
          }
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        if (active) {
          setAccessToken(session.access_token || "");
          setUserRole(
            profile?.role === "pemilik_umkm"
              ? "pemilik_umkm"
              : "pelanggan"
          );
          setRoleChecked(true);
        }
      } catch (error) {
        console.error("Gagal memeriksa akun Asisten:", error);

        if (active) {
          setAccessToken("");
          setUserRole("pelanggan");
          setRoleChecked(true);
        }
      }
    }

    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (event === "SIGNED_OUT" || !session?.user) {
        setAccessToken("");
        setUserRole("pelanggan");
        setRoleChecked(true);
        return;
      }

      setAccessToken(session.access_token || "");

      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        setTimeout(() => {
          if (active) loadUser();
        }, 0);
      }
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [loadUser]);

  useEffect(() => {
    if (!roleChecked) return;

    setMessages([getInitialMessage(isOwner)]);
    setQuestion("");
    setAiMode("ready");
  }, [roleChecked, isOwner]);

  async function sendMessage(text = question) {
    const value = text.trim();

    if (!value || sending || !roleChecked) return;

    setQuestion("");
    setSending(true);
    setAiMode("ready");

    const prompt =
      !isOwner && location.trim()
        ? `Lokasi atau daerah pilihan pengguna: ${location.trim()}.\n\nPertanyaan pengguna: ${value}`
        : value;

    setMessages((previous) => [
      ...previous,
      { role: "user", text: value },
    ]);

    try {
      const response = await fetch("/api/asisten", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          question: prompt,
          accessToken: accessToken || undefined,
        }),
      });

      const rawResponse = await response.text();
      let result;

      try {
        result = JSON.parse(rawResponse);
      } catch {
        console.error(
          "Respons API Asisten bukan JSON:",
          response.status,
          rawResponse.slice(0, 500)
        );

        if (rawResponse.trimStart().startsWith("<")) {
          if (response.status === 404) {
            throw new Error(
              "Endpoint /api/asisten tidak ditemukan. Periksa src/app/api/asisten/route.js."
            );
          }

          throw new Error(
            `Server mengembalikan HTML, bukan JSON (HTTP ${response.status}). Periksa terminal server.`
          );
        }

        throw new Error(
          `Respons API tidak valid (HTTP ${response.status}).`
        );
      }

      if (!response.ok) {
        throw new Error(
          result?.error ||
            `Permintaan gagal dengan status HTTP ${response.status}.`
        );
      }

      if (
        typeof result?.answer !== "string" ||
        !result.answer.trim()
      ) {
        throw new Error(
          result?.error || "Asisten belum menghasilkan jawaban."
        );
      }

      setAiMode("ai");

      setMessages((previous) => [
        ...previous,
        { role: "assistant", text: result.answer },
      ]);
    } catch (error) {
      console.error("Gagal mengirim pertanyaan Asisten:", error);

      setAiMode("error");

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text:
            error instanceof TypeError
              ? "Tidak dapat terhubung ke server LOKARA. Pastikan server berjalan dan coba lagi."
              : error.message || "Terjadi kesalahan. Silakan coba lagi.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  const suggestions = isOwner
    ? ownerSuggestions
    : customerSuggestions;

  const featureCards = isOwner
    ? [
        {
          icon: "📈",
          title: "Strategi Penjualan",
          desc: "Temukan ide untuk menarik pelanggan.",
        },
        {
          icon: "💰",
          title: "Keuangan Usaha",
          desc: "Pelajari cara mengelola uang bisnis.",
        },
        {
          icon: "🤝",
          title: "Peluang Kolaborasi",
          desc: "Kembangkan jaringan antarpelaku UMKM.",
        },
      ]
    : [
        {
          icon: "🍜",
          title: "Cari Makanan",
          desc: "Temukan inspirasi makanan sesuai selera.",
        },
        {
          icon: "📍",
          title: "Pilih Daerah",
          desc: "Cari usaha berdasarkan daerah tujuan.",
        },
        {
          icon: "🛍️",
          title: "Dukung UMKM Lokal",
          desc: "Jelajahi usaha lokal yang tercantum di LOKARA.",
        },
      ];

  if (!roleChecked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 text-slate-800">
        <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-blue-950/5">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-2xl">
            ✦
          </div>
          <h1 className="text-xl font-black text-blue-700">
            LOKARA<span className="text-slate-800">.</span>
          </h1>
          <p className="mt-3 font-semibold">
            Menyiapkan Asisten AI...
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Kami sedang memeriksa akun dan menyiapkan asisten yang sesuai.
          </p>
          <div className="mx-auto mt-5 h-1.5 w-24 overflow-hidden rounded-full bg-blue-100">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-blue-600" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <nav className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <a
            href="/"
            className="text-2xl font-black tracking-tight text-blue-700"
          >
            LOKARA<span className="text-slate-800">.</span>
          </a>

          <div className="hidden items-center gap-6 text-sm font-medium md:flex">
            <a href="/" className="hover:text-blue-700">
              Beranda
            </a>
            <a href="/umkm" className="hover:text-blue-700">
              Jelajahi UMKM
            </a>

            {!isOwner && (
              <a href="/peta-umkm" className="hover:text-blue-700">
                Peta UMKM
              </a>
            )}

            {isOwner && (
              <>
                <a href="/kolaborasi" className="hover:text-blue-700">
                  Kolaborasi
                </a>
                <a href="/dashboard" className="hover:text-blue-700">
                  Dashboard
                </a>
              </>
            )}
          </div>

          <AccountMenu />
        </div>
      </nav>

      <section className="mx-auto max-w-5xl px-5 py-10 md:py-14">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-3xl">
            {isOwner ? "✨" : "🍜"}
          </div>

          <p className="mb-2 text-sm font-bold uppercase tracking-widest text-blue-700">
            {isOwner
              ? "Smart Business Assistant"
              : "Local Discovery Assistant"}
          </p>

          <h1 className="text-3xl font-black tracking-tight md:text-5xl">
            {isOwner ? (
              <>
                Teman Bertumbuh{" "}
                <span className="text-blue-700">UMKM</span>
              </>
            ) : (
              <>
                Temukan UMKM{" "}
                <span className="text-blue-700">Lokal</span>
              </>
            )}
          </h1>

          <p className="mx-auto mt-4 max-w-2xl leading-7 text-slate-600">
            {isOwner
              ? "Temukan ide, susun strategi, dan kembangkan usahamu bersama Asisten LOKARA."
              : "Cari inspirasi makanan dan usaha lokal berdasarkan kebutuhan serta daerah pilihanmu."}
          </p>
        </div>

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-blue-950/5">
          <div className="flex items-center gap-3 border-b border-slate-200 bg-blue-50 px-5 py-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-700 text-xl text-white">
              ✦
            </div>

            <div className="flex-1">
              <h2 className="font-bold">Asisten LOKARA</h2>
              <p className="text-xs text-slate-600">
                {isOwner
                  ? "Pendamping pengembangan usaha"
                  : "Rekomendasi UMKM dan makanan lokal"}
              </p>
            </div>

            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                aiMode === "error"
                  ? "bg-rose-100 text-rose-800"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {aiMode === "error"
                ? "Perlu pemeriksaan"
                : aiMode === "ai"
                  ? "AI terhubung"
                  : "Siap membantu"}
            </span>
          </div>

          <div className="flex h-[420px] flex-col gap-5 overflow-y-auto p-5 md:p-7">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.role === "user"
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3.5 text-sm leading-7 md:max-w-[78%] ${
                    message.role === "user"
                      ? "whitespace-pre-wrap rounded-br-sm bg-blue-700 text-white"
                      : "rounded-bl-sm border border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  {message.role === "assistant" ? (
                    <AssistantMarkdown text={message.text} />
                  ) : (
                    message.text
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  Asisten sedang menyiapkan jawaban...
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 p-4 md:p-6">
            {!isOwner && (
              <div className="mb-5 rounded-2xl border border-blue-100 bg-blue-50 p-4">
                <label
                  htmlFor="lokasi-rekomendasi"
                  className="mb-2 block text-sm font-bold text-slate-800"
                >
                  📍 Daerah yang ingin kamu cari
                </label>

                <input
                  id="lokasi-rekomendasi"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="Contoh: Sekaran, Gunungpati, Semarang"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-2 text-xs leading-5 text-slate-600">
                  Opsional. Isi daerah atau patokan lokasi agar rekomendasi lebih sesuai.
                </p>
              </div>
            )}

            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
              {isOwner ? "Coba konsultasikan" : "Coba cari"}
            </p>

            <div className="mb-5 flex flex-wrap gap-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(suggestion)}
                  className="rounded-full border border-blue-200 bg-white px-3 py-2 text-left text-xs font-medium text-blue-800 transition hover:border-blue-500 hover:bg-blue-50 disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2 rounded-2xl border border-slate-300 bg-slate-50 p-2 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100"
            >
              <input
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder={
                  isOwner
                    ? "Ceritakan kendala atau ide bisnismu..."
                    : "Mau mencari makanan atau UMKM apa?"
                }
                className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm outline-none"
              />

              <button
                type="submit"
                disabled={!question.trim() || sending}
                className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {sending ? "Menjawab..." : "Kirim ↗"}
              </button>
            </form>

            <p className="mt-3 text-center text-xs text-slate-600">
              {isOwner
                ? "Asisten LOKARA membantu memberikan ide pengembangan usaha."
                : "Rekomendasi menggunakan katalog UMKM publik yang tersedia di LOKARA."}
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {featureCards.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <span className="text-2xl">{item.icon}</span>
              <h3 className="mt-3 font-bold">{item.title}</h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        {isOwner && (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 text-center">
            <h2 className="text-lg font-bold text-slate-900">
              Kembangkan usaha bersama UMKM lain
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-600">
              Temukan peluang kerja sama yang sesuai dengan kebutuhan bisnismu.
            </p>
            <a
              href="/kolaborasi"
              className="mt-4 inline-flex items-center font-bold text-blue-700 transition hover:text-blue-900"
            >
              Jelajahi Kolaborasi →
            </a>
          </div>
        )}
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-6 text-center text-sm text-slate-500">
          LOKARA — Bersama UMKM, tumbuh lebih kuat.
        </div>
      </footer>
    </main>
  );
}

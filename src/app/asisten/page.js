
"use client";

import { useEffect, useState } from "react";
import AccountMenu from "@/components/AccountMenu";
import { supabase } from "@/lib/supabase";

const suggestions = [
  "Bagaimana cara meningkatkan penjualan UMKM?",
  "Buatkan strategi promosi dengan modal kecil",
  "Bagaimana mengatur keuangan usaha?",
  "Bagaimana cara promosi lewat media sosial?",
];

function normalizeMarkdown(value) {
  return String(value || "")
    .replace(/\r\n?/g, "\n")
    .replace(/\\([`*_{}\[\]()#+\-.!>])/g, "$1");
}

function renderInline(text, keyPrefix = "inline") {
  const pattern =
    /(\*\*[\s\S]+?\*\*|__[\s\S]+?__|`[^`\n]+`|\*[^*\n]+?\*|_[^_\n]+?_)/g;

  const parts = String(text).split(pattern);

  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;

    if (
      part.startsWith("**") &&
      part.endsWith("**") &&
      part.length >= 4
    ) {
      return (
        <strong key={key} className="font-bold text-slate-900">
          {renderInline(part.slice(2, -2), key)}
        </strong>
      );
    }

    if (
      part.startsWith("__") &&
      part.endsWith("__") &&
      part.length >= 4
    ) {
      return (
        <strong key={key} className="font-bold text-slate-900">
          {renderInline(part.slice(2, -2), key)}
        </strong>
      );
    }

    if (
      part.startsWith("`") &&
      part.endsWith("`") &&
      part.length >= 2
    ) {
      return (
        <code
          key={key}
          className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[0.9em] text-blue-800"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith("*") && part.endsWith("*") && part.length >= 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }

    if (part.startsWith("_") && part.endsWith("_") && part.length >= 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }

    return part;
  });
}

function AssistantMarkdown({ text }) {
  const markdown = normalizeMarkdown(text);
  const lines = markdown.split("\n");
  const blocks = [];

  let index = 0;
  let blockNumber = 0;

  const makeKey = (prefix) => {
    blockNumber += 1;
    return `${prefix}-${blockNumber}`;
  };

  const isBullet = (line) => /^[-*+]\s+/.test(line);
  const isNumbered = (line) => /^\d+[.)]\s+/.test(line);
  const isHeading = (line) => /^#{1,6}\s+/.test(line);
  const isHorizontalRule = (line) =>
    /^(-{3,}|\*{3,}|_{3,})$/.test(line.trim());

  const isBlockStart = (line) => {
    const value = line.trim();

    return (
      isHeading(value) ||
      isBullet(value) ||
      isNumbered(value) ||
      value.startsWith(">") ||
      value.startsWith("```") ||
      isHorizontalRule(value)
    );
  };

  while (index < lines.length) {
    const line = lines[index].trim();

    if (!line) {
      index += 1;
      continue;
    }

    if (line.startsWith("```")) {
      index += 1;
      const codeLines = [];

      while (
        index < lines.length &&
        !lines[index].trim().startsWith("```")
      ) {
        codeLines.push(lines[index]);
        index += 1;
      }

      if (
        index < lines.length &&
        lines[index].trim().startsWith("```")
      ) {
        index += 1;
      }

      blocks.push(
        <pre
          key={makeKey("code")}
          className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs leading-6 text-slate-100"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );

      continue;
    }

    if (isHorizontalRule(line)) {
      blocks.push(
        <hr key={makeKey("rule")} className="border-slate-200" />
      );

      index += 1;
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);

    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = headingMatch[2];
      const HeadingTag = level <= 2 ? "h3" : "h4";

      blocks.push(
        <HeadingTag
          key={makeKey("heading")}
          className={
            level <= 2
              ? "text-base font-extrabold leading-7 text-slate-900"
              : "text-sm font-bold leading-6 text-slate-900"
          }
        >
          {renderInline(headingText, `heading-${blockNumber}`)}
        </HeadingTag>
      );

      index += 1;
      continue;
    }

    if (isBullet(line)) {
      const items = [];

      while (index < lines.length && isBullet(lines[index].trim())) {
        items.push(
          lines[index].trim().replace(/^[-*+]\s+/, "")
        );
        index += 1;
      }

      blocks.push(
        <ul
          key={makeKey("list")}
          className="ml-5 list-disc space-y-1.5"
        >
          {items.map((item, itemIndex) => (
            <li key={itemIndex} className="pl-1">
              {renderInline(item, `bullet-${blockNumber}-${itemIndex}`)}
            </li>
          ))}
        </ul>
      );

      continue;
    }

    if (isNumbered(line)) {
      const items = [];

      while (index < lines.length && isNumbered(lines[index].trim())) {
        items.push(
          lines[index].trim().replace(/^\d+[.)]\s+/, "")
        );
        index += 1;
      }

      blocks.push(
        <ol
          key={makeKey("ordered-list")}
          className="ml-5 list-decimal space-y-1.5"
        >
          {items.map((item, itemIndex) => (
            <li key={itemIndex} className="pl-1">
              {renderInline(item, `number-${blockNumber}-${itemIndex}`)}
            </li>
          ))}
        </ol>
      );

      continue;
    }

    if (line.startsWith(">")) {
      const quoteLines = [];

      while (
        index < lines.length &&
        lines[index].trim().startsWith(">")
      ) {
        quoteLines.push(
          lines[index].trim().replace(/^>\s?/, "")
        );
        index += 1;
      }

      blocks.push(
        <blockquote
          key={makeKey("quote")}
          className="border-l-2 border-blue-300 pl-3 text-slate-600"
        >
          {quoteLines.map((quoteLine, quoteIndex) => (
            <p key={quoteIndex}>
              {renderInline(
                quoteLine,
                `quote-${blockNumber}-${quoteIndex}`
              )}
            </p>
          ))}
        </blockquote>
      );

      continue;
    }

    const paragraphLines = [line];
    index += 1;

    while (index < lines.length) {
      const nextLine = lines[index].trim();

      if (!nextLine || isBlockStart(nextLine)) {
        break;
      }

      paragraphLines.push(nextLine);
      index += 1;
    }

    blocks.push(
      <p key={makeKey("paragraph")} className="leading-7">
        {renderInline(
          paragraphLines.join(" "),
          `paragraph-${blockNumber}`
        )}
      </p>
    );
  }

  return <div className="space-y-3 break-words">{blocks}</div>;
}

export default function AsistenPage() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Halo, Sobat UMKM! 👋\n\nAku Asisten LOKARA, teman diskusi untuk membantu kamu mencari ide dan solusi pengembangan usaha.\n\nAda kendala apa yang sedang kamu hadapi dalam menjalankan bisnis?",
    },
  ]);

  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [aiMode, setAiMode] = useState("ready");
  const [userRole, setUserRole] = useState(null);
  const [roleChecked, setRoleChecked] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadUserRole() {
      try {
        if (!supabase) {
          if (active) setRoleChecked(true);
          return;
        }

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          if (active) {
            setUserRole(null);
            setRoleChecked(true);
          }
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        if (active) {
          setUserRole(
            !profileError && profile?.role === "pemilik_umkm"
              ? "pemilik_umkm"
              : "pelanggan"
          );
          setRoleChecked(true);
        }
      } catch (error) {
        console.error("Gagal memeriksa role pengguna:", error);

        if (active) {
          setUserRole("pelanggan");
          setRoleChecked(true);
        }
      }
    }

    loadUserRole();

    return () => {
      active = false;
    };
  }, []);

  async function sendMessage(text = question) {
    const value = text.trim();

    if (!value || sending) return;

    setQuestion("");
    setSending(true);

    setMessages((previous) => [
      ...previous,
      { role: "user", text: value },
    ]);

    try {
      const response = await fetch("/api/asisten", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: value }),
      });

      const result = await response.json();

      if (!response.ok || !result.answer) {
        throw new Error(
          result.error || "AI belum bisa memberikan jawaban."
        );
      }

      setAiMode("ai");

      setMessages((previous) => [
        ...previous,
        { role: "assistant", text: result.answer },
      ]);
    } catch (error) {
      setAiMode("error");

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: `Maaf, pertanyaanmu belum berhasil diproses oleh Gemini. ${error.message || "Silakan coba lagi sebentar."}\n\nJika masalah berulang, periksa konfigurasi API Gemini dan terminal server.`,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  const isOwner = roleChecked && userRole === "pemilik_umkm";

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
            ✨
          </div>

          <p className="mb-2 text-sm font-bold uppercase tracking-widest text-blue-700">
            Smart Business Assistant
          </p>

          <h1 className="text-3xl font-black tracking-tight md:text-5xl">
            Teman Bertumbuh{" "}
            <span className="text-blue-700">UMKM</span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl leading-7 text-slate-600">
            Temukan ide, pelajari strategi, dan cari inspirasi untuk
            mengembangkan usahamu bersama Asisten LOKARA.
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
                Asisten pengembangan usaha
              </p>
            </div>

            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                aiMode === "error"
                  ? "bg-rose-100 text-rose-800"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {aiMode === "error" ? "Perlu pemeriksaan" : "Gemini AI"}
            </span>
          </div>

          <div className="flex h-[420px] flex-col gap-5 overflow-y-auto p-5 md:p-7">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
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
            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
              Coba tanyakan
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
                placeholder="Ceritakan kendala atau ide bisnismu..."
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
              Asisten LOKARA menggunakan Gemini AI untuk membantu
              pengembangan usaha.
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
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
          ].map((item) => (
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

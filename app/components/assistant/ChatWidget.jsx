"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles, X, Send, ShieldCheck } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { whatsappLink } from "@/app/lib/site";
import { track } from "@/app/lib/analytics";

const T = {
  en: {
    open: "Ask SmartInnovate AI", title: "SmartInnovate Assistant", sub: "AI answers about our services",
    hello: "Hi! I can answer questions about SmartInnovate's services and how to start a project. You can write in English or Sinhala.",
    placeholder: "Type your question…", send: "Send", thinking: "Thinking…",
    privacy: "Please don't share passwords, payment or personal details. Questions are processed by a third-party AI service.",
    human: "Talk to a person on WhatsApp", error: "Sorry, something went wrong. Please try again or use WhatsApp.",
    chips: ["What services do you offer?", "How do I start a project?", "Where are you located?"],
  },
  si: {
    open: "SmartInnovate AI ගෙන් අහන්න", title: "SmartInnovate සහායක", sub: "අපේ සේවා ගැන AI පිළිතුරු",
    hello: "ආයුබෝවන්! SmartInnovate සේවා සහ ව්‍යාපෘතියක් ආරම්භ කරන ආකාරය ගැන ප්‍රශ්නවලට මට පිළිතුරු දිය හැකියි. සිංහලෙන් හෝ ඉංග්‍රීසියෙන් ලියන්න.",
    placeholder: "ඔබේ ප්‍රශ්නය ලියන්න…", send: "යවන්න", thinking: "සිතමින්…",
    privacy: "කරුණාකර මුරපද, ගෙවීම් හෝ පෞද්ගලික විස්තර බෙදා නොගන්න. ප්‍රශ්න තෙවන පාර්ශ්ව AI සේවාවකින් සකසනු ලැබේ.",
    human: "WhatsApp හරහා කෙනෙකු සමඟ කතා කරන්න", error: "සමාවන්න, දෝෂයක් සිදු විය. නැවත උත්සාහ කරන්න හෝ WhatsApp භාවිතා කරන්න.",
    chips: ["ඔබ සපයන සේවා මොනවද?", "ව්‍යාපෘතියක් පටන් ගන්නේ කොහොමද?", "ඔබ ඉන්නේ කොහෙද?"],
  },
};

const HIDDEN = ["/admin", "/portal", "/login", "/register", "/forgot-password", "/reset-password", "/verify-email", "/auth/"];

/** Renders plain text with safe links for site paths (/contact) and https URLs. No HTML is injected. */
function Rich({ text }) {
  const parts = String(text).split(/(https?:\/\/[^\s)]+|(?<![\w/])\/[a-z][a-z0-9-]*(?:\/[a-z0-9-]+)*)/gi);
  return parts.map((p, i) => {
    if (/^https?:\/\//i.test(p)) return <a key={i} href={p} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold underline">{p}</a>;
    if (/^\/[a-z]/i.test(p)) return <Link key={i} href={p} className="font-semibold text-brand-blue underline">{p}</Link>;
    return <span key={i}>{p}</span>;
  });
}

export default function ChatWidget() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState("en");
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const t = T[lang];

  useEffect(() => { if (typeof navigator !== "undefined" && navigator.language?.startsWith("si")) setLang("si"); }, []);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [msgs, busy]);
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (HIDDEN.some((p) => pathname.startsWith(p))) return null;

  async function ask(question) {
    const q = question.trim();
    if (!q || busy) return;
    const history = msgs.map(({ role, content }) => ({ role, content }));
    setMsgs((m) => [...m, { role: "user", content: q }]);
    setInput("");
    setBusy(true);
    if (!history.length) track("assistant_question", { location: "chat_widget", page_path: pathname });
    try {
      const res = await fetch("/api/assistant", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: q, history }) });
      const data = await res.json().catch(() => ({}));
      setMsgs((m) => [...m, { role: "assistant", content: data.answer || data.message || t.error, source: data.source }]);
      if (data.lang && data.lang !== lang) setLang(data.lang);
    } catch {
      setMsgs((m) => [...m, { role: "assistant", content: t.error }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className="group fixed right-4 bottom-22 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-linear-to-r from-brand-blue to-brand-cyan pr-4 pl-3 text-sm font-semibold text-white shadow-lift ring-1 ring-white/20 backdrop-blur transition hover:scale-[1.03] sm:right-6 sm:bottom-24"
        >
          <span className="inline-flex size-8 items-center justify-center rounded-full bg-white/20"><Sparkles aria-hidden="true" className="size-4" /></span>
          <span className="hidden sm:inline">{t.open}</span>
          <span className="sr-only sm:hidden">{t.open}</span>
        </button>
      )}
      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby="ai-title"
          className="fixed inset-x-2 bottom-2 z-50 flex max-h-[calc(100dvh-1rem)] flex-col overflow-hidden rounded-3xl border border-white/60 bg-white/90 shadow-2xl ring-1 ring-black/5 backdrop-blur-xl sm:inset-x-auto sm:right-6 sm:bottom-6 sm:h-[36rem] sm:w-[24rem]"
        >
          <header className="flex items-center gap-3 bg-linear-to-r from-brand-blue to-brand-cyan px-4 py-3 text-white">
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-white/20"><Sparkles aria-hidden="true" className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <h2 id="ai-title" className="truncate text-sm font-bold">{t.title}</h2>
              <p className="truncate text-xs text-white/80">{t.sub}</p>
            </div>
            <div role="group" aria-label="Language" className="flex rounded-full bg-white/15 p-0.5 text-xs font-semibold">
              {["en", "si"].map((l) => (
                <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l} className={`rounded-full px-2.5 py-1 ${lang === l ? "bg-white text-brand-blue" : "text-white"}`}>{l === "en" ? "EN" : "සිං"}</button>
              ))}
            </div>
            <button type="button" onClick={() => setOpen(false)} className="inline-flex size-9 items-center justify-center rounded-full hover:bg-white/15" aria-label="Close assistant"><X aria-hidden="true" className="size-5" /></button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm" aria-live="polite">
            <div className="max-w-[88%] rounded-2xl rounded-tl-md bg-surface px-3.5 py-2.5 leading-relaxed text-ink">{t.hello}</div>
            {!msgs.length && (
              <div className="flex flex-wrap gap-2">
                {t.chips.map((c) => <button key={c} type="button" onClick={() => ask(c)} className="rounded-full border border-brand-blue/20 bg-white px-3 py-1.5 text-xs font-semibold text-brand-blue hover:bg-brand-blue/5">{c}</button>)}
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed whitespace-pre-line ${m.role === "user" ? "ml-auto rounded-tr-md bg-brand-blue text-white" : "rounded-tl-md bg-surface text-ink"}`}>
                {m.role === "user" ? m.content : <Rich text={m.content} />}
              </div>
            ))}
            {busy && <div className="inline-flex items-center gap-1 rounded-2xl bg-surface px-3.5 py-3" aria-label={t.thinking}><i className="size-1.5 animate-bounce rounded-full bg-ink-muted" /><i className="size-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:120ms]" /><i className="size-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:240ms]" /></div>}
          </div>

          <div className="border-t border-black/5 bg-white/70 px-3 pt-2 pb-3">
            <a href={whatsappLink("Hello SmartInnovate, I have a question.")} target="_blank" rel="noopener noreferrer" onClick={() => track("whatsapp_click", { location: "chat_widget" })} className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#128C7E] hover:underline">
              <FaWhatsapp aria-hidden="true" className="size-4" />{t.human}
            </a>
            <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="flex items-end gap-2">
              <label htmlFor="ai-input" className="sr-only">{t.placeholder}</label>
              <textarea
                id="ai-input" ref={inputRef} rows={1} value={input} maxLength={800}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input); } }}
                placeholder={t.placeholder}
                className="max-h-28 min-h-11 flex-1 resize-none rounded-2xl border border-black/10 bg-white px-3.5 py-2.5 text-base outline-none focus:border-brand-blue sm:text-sm"
              />
              <button type="submit" disabled={busy || !input.trim()} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-blue text-white transition disabled:opacity-40" aria-label={t.send}><Send aria-hidden="true" className="size-4" /></button>
            </form>
            <p className="mt-2 flex items-start gap-1.5 text-[0.7rem] leading-snug text-ink-muted"><ShieldCheck aria-hidden="true" className="mt-px size-3.5 shrink-0" />{t.privacy}</p>
          </div>
        </section>
      )}
    </>
  );
}

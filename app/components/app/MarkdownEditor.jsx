"use client";
import { useRef, useState } from "react";
import { Bold, Italic, Heading2, List, ListOrdered, Link2, Eye, Pencil } from "lucide-react";
import { renderMarkdown } from "@/app/lib/markdown";

/** Rich-text editor on a safe Markdown subset, with toolbar and live preview. */
export default function MarkdownEditor({ name = "body", defaultValue = "", label = "Content", rows = 16 }) {
  const [value, setValue] = useState(defaultValue);
  const [preview, setPreview] = useState(false);
  const ref = useRef(null);

  const wrap = (before, after = before, placeholder = "text") => {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const sel = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + sel + after + value.slice(e);
    setValue(next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, s + before.length + sel.length); });
  };
  const line = (prefix) => {
    const el = ref.current;
    const s = el.selectionStart;
    const start = value.lastIndexOf("\n", s - 1) + 1;
    setValue(value.slice(0, start) + prefix + value.slice(start));
    requestAnimationFrame(() => el.focus());
  };

  const tools = [
    { icon: Heading2, label: "Heading", run: () => line("## ") },
    { icon: Bold, label: "Bold", run: () => wrap("**") },
    { icon: Italic, label: "Italic", run: () => wrap("*") },
    { icon: List, label: "Bulleted list", run: () => line("- ") },
    { icon: ListOrdered, label: "Numbered list", run: () => line("1. ") },
    { icon: Link2, label: "Link", run: () => wrap("[", "](https://)", "link text") },
  ];

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={`md-${name}`} className="text-sm font-semibold">{label}</label>
        <button type="button" onClick={() => setPreview((p) => !p)} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-blue" aria-pressed={preview}>
          {preview ? <><Pencil className="size-4" aria-hidden="true" />Edit</> : <><Eye className="size-4" aria-hidden="true" />Preview</>}
        </button>
      </div>
      <div className="overflow-hidden rounded-2xl border border-black/10 dark:border-white/10">
        {!preview && (
          <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-1 border-b border-black/10 bg-black/[0.02] p-1.5 dark:border-white/10">
            {tools.map((t) => <button key={t.label} type="button" onClick={t.run} className="inline-flex size-9 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10" aria-label={t.label} title={t.label}><t.icon className="size-4" aria-hidden="true" /></button>)}
          </div>
        )}
        <textarea id={`md-${name}`} ref={ref} name={name} value={value} onChange={(e) => setValue(e.target.value)} rows={rows} className={`block w-full resize-y bg-transparent p-4 font-mono text-sm outline-none ${preview ? "hidden" : ""}`} />
        {preview && <div className="prose-site min-h-48 p-5" dangerouslySetInnerHTML={{ __html: renderMarkdown(value) || "<p>Nothing to preview.</p>" }} />}
      </div>
      <p className="mt-1 text-xs text-slate-500">Supports headings (##), **bold**, *italic*, lists and [links](https://…). HTML is not allowed and is shown as text.</p>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Download, FileImage, ImagePlus, Info, LoaderCircle, MapPin, Plus, Search, ShieldCheck, Tags, Trash2, Upload, X } from "lucide-react";
import { downloadBlob, formatBytes } from "@/lib/browser-utils";
import { EMPTY_IMAGE_METADATA, IMAGE_METADATA_LIMIT, inspectImageMetadata, rewriteImageMetadata, type ImageMetadataFields, type ImageMetadataReport } from "@/lib/image-metadata";

interface LoadedImage { file: File; bytes: Uint8Array; report: ImageMetadataReport; url: string }
interface ImageResult { bytes: Uint8Array; report: ImageMetadataReport; url: string; name: string; mode: "remove" | "edit" }
const fieldLabels: Record<keyof ImageMetadataFields, string> = { title: "Title", author: "Author / creator", description: "Description", copyright: "Copyright", keywords: "Keywords", created: "Date created", software: "Software" };
const inputClass = "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100";

export function ImageMetadataTool() {
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);
  const [result, setResult] = useState<ImageResult | null>(null);
  const [mode, setMode] = useState<"remove" | "edit">("remove");
  const [fields, setFields] = useState<ImageMetadataFields>({ ...EMPTY_IMAGE_METADATA });
  const [keepDisplay, setKeepDisplay] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [view, setView] = useState<"original" | "result">("original");
  const [details, setDetails] = useState(false);
  const [search, setSearch] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const operation = useRef(0);
  useEffect(() => () => { if (loaded) URL.revokeObjectURL(loaded.url); }, [loaded]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);
  useEffect(() => () => { operation.current++; }, []);

  const load = async (file?: File) => {
    if (!file) return;
    const token = ++operation.current; setBusy(true); setError(""); setResult(null); setView("original");
    try {
      if (file.size > IMAGE_METADATA_LIMIT) throw new Error("Choose an image smaller than 30 MB.");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const report = await inspectImageMetadata(bytes);
      if (token !== operation.current) return;
      setLoaded({ file, bytes, report, url: URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: report.image.mime })) });
      setFields({ ...report.fields }); setSearch(""); setDetails(false);
    } catch (reason) { if (token === operation.current) setError(reason instanceof Error ? reason.message : "Could not read this image."); }
    finally { if (token === operation.current) setBusy(false); if (input.current) input.current.value = ""; }
  };
  const reset = () => { operation.current++; setLoaded(null); setResult(null); setBusy(false); setError(""); setFields({ ...EMPTY_IMAGE_METADATA }); setView("original"); };
  const generate = async () => {
    if (!loaded || busy) return;
    const token = ++operation.current; setBusy(true); setError("");
    try {
      // Yield so the busy state is visible before the byte-level rewrite.
      await new Promise(resolve => setTimeout(resolve, 0));
      const bytes = rewriteImageMetadata(loaded.bytes, mode === "remove" ? EMPTY_IMAGE_METADATA : fields, keepDisplay);
      const report = await inspectImageMetadata(bytes);
      if (token !== operation.current) return;
      const extension = report.image.format === "jpeg" ? "jpg" : report.image.format;
      const base = loaded.file.name.replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]/g, "-") || "image";
      const name = `${base}-${mode === "remove" ? "clean" : "metadata"}.${extension}`;
      setResult({ bytes, report, url: URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: report.image.mime })), name, mode }); setView("result");
    } catch (reason) { if (token === operation.current) setError(reason instanceof Error ? reason.message : "Could not update the metadata."); }
    finally { if (token === operation.current) setBusy(false); }
  };
  const update = (key: keyof ImageMetadataFields, value: string) => { setFields(previous => ({ ...previous, [key]: value })); setResult(null); setView("original"); };
  const shown = view === "result" && result ? result.report : loaded?.report;
  const entries = shown?.entries.filter(entry => (entry.name + " " + entry.value).toLowerCase().includes(search.toLowerCase())) || [];

  return <div className="space-y-6">
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" aria-label="Choose image" className="hidden" onChange={event => void load(event.target.files?.[0])} />
    {error && <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}<button type="button" aria-label="Dismiss error" onClick={() => setError("")}><X size={16} /></button></div>}
    {!loaded ? <div onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); if (event.dataTransfer.files.length === 1) void load(event.dataTransfer.files[0]); else setError("Choose one image at a time."); }} className={"rounded-2xl border-2 border-dashed px-6 py-16 text-center transition " + (dragging ? "border-violet-400 bg-violet-50" : "border-slate-200 bg-white")}>
      <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-violet-50 text-violet-600"><ImagePlus size={30} strokeWidth={1.5} /></div>
      <h2 className="text-xl font-semibold tracking-tight text-slate-900">Your image. Your information.</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">See what’s stored inside an image, remove personal details, or add your own credits and description.</p>
      <button type="button" disabled={busy} onClick={() => input.current?.click()} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-violet-800 disabled:opacity-50">{busy ? <LoaderCircle size={17} className="animate-spin" /> : <Upload size={17} />}{busy ? "Reading image…" : "Choose image"}</button>
      <p className="mt-4 text-xs text-slate-400">or drop it here · JPEG, PNG, WebP · up to 30 MB</p>
      <div className="mt-8 inline-flex items-center gap-2 rounded-full bg-slate-50 px-4 py-2 text-xs text-slate-500"><ShieldCheck size={14} className="text-emerald-600" />Your image stays on your device</div>
    </div> : <>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <section aria-label="Image information" className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><FileImage size={16} className="text-violet-500" />Your image</h2><button type="button" disabled={busy} className="text-xs font-medium text-violet-700 hover:underline disabled:opacity-40" onClick={() => input.current?.click()}>Change image</button></div>
          <div className="relative flex h-60 items-center justify-center bg-slate-100 p-5 [background-image:linear-gradient(45deg,#e8ebf0_25%,transparent_25%),linear-gradient(-45deg,#e8ebf0_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e8ebf0_75%),linear-gradient(-45deg,transparent_75%,#e8ebf0_75%)] [background-size:18px_18px] [background-position:0_0,0_9px,9px_-9px,-9px_0]">
            {/* Local object URLs only; no image is uploaded or remotely optimized. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={view === "result" && result ? result.url : loaded.url} alt="Selected image preview" className="max-h-full max-w-full rounded object-contain shadow-sm" />
            <span className="absolute bottom-3 right-3 rounded-md bg-white/90 px-2 py-1 text-[10px] font-medium text-slate-600">{view === "result" && result ? "Updated copy" : "Original"}</span>
          </div>
          <div className="space-y-4 p-5"><div><p className="truncate text-sm font-medium text-slate-800" title={view === "result" && result ? result.name : loaded.file.name}>{view === "result" && result ? result.name : loaded.file.name}</p><p className="mt-1 text-xs text-slate-400">{loaded.report.image.format.toUpperCase()} · {loaded.report.image.width} × {loaded.report.image.height} px · {formatBytes(view === "result" && result ? result.bytes.length : loaded.file.size)}</p></div>
            <div className="flex flex-wrap gap-1.5">{shown?.groups.length ? shown.groups.map(group => <span key={group} className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600">{group}</span>) : <span className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-medium text-emerald-700">No embedded metadata detected</span>}</div>
            {shown?.hasGps && <p className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-800"><MapPin size={14} />Location information found in this image.</p>}
            {shown?.warning && <p className="text-xs leading-5 text-amber-700">{shown.warning}</p>}
            <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-600"><Trash2 size={12} />Remove image</button>
          </div>
        </section>

        <section aria-label="Metadata editor" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div role="tablist" aria-label="Metadata action" className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">{([{ value: "remove", label: "Remove metadata", icon: ShieldCheck }, { value: "edit", label: "Add / edit metadata", icon: Plus }] as const).map(item => <button type="button" key={item.value} role="tab" disabled={busy} id={"image-metadata-tab-" + item.value} aria-controls="image-metadata-settings" aria-selected={mode === item.value} onClick={() => { setMode(item.value); setResult(null); setView("original"); }} className={"flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold transition " + (mode === item.value ? "bg-white text-violet-800 shadow-sm" : "text-slate-500 hover:text-slate-800")}><item.icon size={14} />{item.label}</button>)}</div>
          <div role="tabpanel" id="image-metadata-settings" aria-labelledby={"image-metadata-tab-" + mode}>
            {mode === "remove" ? <div className="py-7"><div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><ShieldCheck size={23} /></div><h3 className="text-lg font-semibold tracking-tight text-slate-900">Share the image, not the details.</h3><p className="mt-2 text-sm leading-6 text-slate-500">Remove camera details, location data, author information, comments, and other embedded metadata.</p><div className="mt-5 space-y-2.5 text-xs text-slate-600">{["EXIF and GPS information", "XMP, IPTC, and descriptive text", "Embedded thumbnails and comments"].map(label => <div key={label} className="flex items-center gap-2"><Check size={14} className="text-emerald-500" />{label}</div>)}</div></div> : <div className="space-y-4 py-5"><p className="text-xs leading-5 text-slate-500">Save your credits and description inside the image. Existing camera, GPS, and other descriptive metadata are replaced by these fields.</p><div className="grid gap-4 sm:grid-cols-2">{(["title", "author", "copyright", "keywords", "created", "software"] as const).map(key => <label key={key} className="text-xs font-medium text-slate-600">{fieldLabels[key]}<input disabled={busy} value={fields[key]} onChange={event => update(key, event.target.value)} maxLength={1000} placeholder={key === "keywords" ? "nature, travel, portfolio" : key === "created" ? "2026-11-01T12:00:00" : "Optional"} className={inputClass} /></label>)}</div><label className="block text-xs font-medium text-slate-600">Description<textarea disabled={busy} value={fields.description} onChange={event => update("description", event.target.value)} maxLength={4000} rows={3} placeholder="What does this image show?" className={inputClass + " resize-y"} /></label><button type="button" disabled={busy} onClick={() => { setFields({ ...EMPTY_IMAGE_METADATA }); setResult(null); setView("original"); }} className="text-xs text-slate-400 hover:text-violet-700">Clear fields</button></div>}
            <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-3"><label className="flex cursor-pointer items-start gap-2.5 text-xs font-medium text-slate-600"><input type="checkbox" disabled={busy} checked={keepDisplay} onChange={event => { setKeepDisplay(event.target.checked); setResult(null); setView("original"); }} className="mt-0.5 accent-violet-600" /><span>Keep image orientation and color profile<span className="mt-1 block text-[11px] font-normal leading-5 text-slate-400">Recommended to preserve how the image looks. Only display-related information is kept from the original.</span></span></label></div>
            {!keepDisplay && <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-5 text-amber-700"><Info size={12} className="mt-1 shrink-0" />Removing orientation and color information can change how some images display.</p>}
            <button type="button" disabled={busy} onClick={() => void generate()} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-violet-800 disabled:opacity-50">{busy ? <LoaderCircle size={16} className="animate-spin" /> : mode === "remove" ? <ShieldCheck size={16} /> : <Tags size={16} />}{busy ? "Processing image…" : mode === "remove" ? "Remove metadata" : "Save metadata"}</button>
            <p className="mt-3 text-center text-[11px] text-slate-400">Same image format. No pixel recompression. Original file stays unchanged.</p>
          </div>
        </section>
      </div>
      {result && <section aria-label="Updated image" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-5"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-full bg-white text-emerald-600"><Check size={20} /></div><div><h2 className="text-sm font-semibold text-emerald-900">{result.mode === "remove" ? "Your clean image is ready" : "Metadata saved to your image"}</h2><p role="status" className="mt-1 text-xs text-emerald-700">{result.name} · {formatBytes(result.bytes.length)}{result.report.hasGps ? "" : " · No GPS metadata detected"}</p></div></div><button type="button" onClick={() => downloadBlob(new Blob([new Uint8Array(result.bytes)], { type: result.report.image.mime }), result.name)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"><Download size={16} />Download image</button></section>}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><button type="button" aria-expanded={details} aria-controls="image-metadata-details" onClick={() => setDetails(!details)} className="flex w-full items-center justify-between px-5 py-4 text-sm font-semibold text-slate-700"><span className="flex items-center gap-2"><Tags size={16} className="text-violet-500" />Inspect metadata<span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-normal text-slate-500">{shown?.entries.length || 0} fields</span></span><ChevronDown size={16} className={details ? "rotate-180" : ""} /></button>{details && <div id="image-metadata-details" className="border-t border-slate-100"><div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"><div className="flex gap-1 rounded-lg bg-slate-100 p-1"><button type="button" aria-pressed={view === "original"} onClick={() => setView("original")} className={"rounded-md px-3 py-1.5 text-xs " + (view === "original" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500")}>Original</button><button type="button" disabled={!result} aria-pressed={view === "result"} onClick={() => setView("result")} className={"rounded-md px-3 py-1.5 text-xs disabled:opacity-30 " + (view === "result" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500")}>Updated copy</button></div><label className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 text-slate-400"><Search size={13} /><input aria-label="Search metadata" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search fields" className="h-8 w-36 min-w-0 bg-transparent text-xs text-slate-600 outline-none" /></label></div><dl className="max-h-80 overflow-auto border-t border-slate-100">{entries.length ? entries.map((entry, index) => <div key={index} className="grid gap-1 border-b border-slate-100 px-5 py-3 text-xs last:border-b-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"><dt className="break-words font-medium text-slate-600">{entry.name}</dt><dd className="whitespace-pre-wrap break-words text-slate-500">{entry.value || "—"}</dd></div>) : <p className="px-5 py-6 text-center text-xs text-slate-400">{search ? "No matching fields." : "No readable embedded metadata."}</p>}</dl></div>}</section>
    </>}
  </div>;
}

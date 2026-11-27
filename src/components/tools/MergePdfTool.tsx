"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Download, FileStack, FileText, GripVertical, LoaderCircle, Lock, X } from "lucide-react";
import { downloadBlob, formatBytes } from "@/lib/browser-utils";
import { mergePdfInputs, PdfPasswordRequiredError, reorderList } from "@/lib/pdf-merge";

interface MergeFileItem {
  id: string;
  file: File;
  password: string;
  needsPassword: boolean;
}

export function MergePdfTool() {
  const [items, setItems] = useState<MergeFileItem[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [editingPasswordId, setEditingPasswordId] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [downloadName, setDownloadName] = useState<string>("merged.pdf");

  const handleFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    setResultBlob(null);
    const nextFiles = Array.from(incoming).filter(
      (file) => file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"),
    );

    if (nextFiles.length === 0) {
      setError("Please choose PDF files to merge.");
      return;
    }

    const added: MergeFileItem[] = nextFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      password: "",
      needsPassword: false,
    }));

    setItems((prev) => [...prev, ...added]);
    setError(null);
  };

  const moveItem = (fromIndex: number, toIndex: number) => {
    setResultBlob(null);
    setItems((prev) => reorderList(prev, fromIndex, toIndex));
  };

  const removeItem = (id: string) => {
    setResultBlob(null);
    setItems((prev) => prev.filter((item) => item.id !== id));
    setError(null);
  };

  const updatePassword = (id: string, password: string) => {
    setResultBlob(null);
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, password } : item)));
  };

  const clearAll = () => {
    setItems([]);
    setResultBlob(null);
    setError(null);
    setDragIndex(null);
    setDropIndex(null);
  };

  const merge = async () => {
    if (items.length < 2) {
      setError("Select at least two PDF files for merging.");
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      const inputs = await Promise.all(
        items.map(async (item) => ({
          name: item.file.name,
          bytes: await item.file.arrayBuffer(),
          password: item.password,
        })),
      );

      const mergedBytes = await mergePdfInputs(inputs);
      const buffer = mergedBytes.buffer.slice(
        mergedBytes.byteOffset,
        mergedBytes.byteOffset + mergedBytes.byteLength,
      ) as ArrayBuffer;
      const mergedBlob = new Blob([buffer], { type: "application/pdf" });
      setResultBlob(mergedBlob);
      setDownloadName(`merged-${Date.now()}.pdf`);
      setItems((prev) => prev.map((item) => ({ ...item, needsPassword: false })));
    } catch (err) {
      if (err instanceof PdfPasswordRequiredError) {
        setItems((prev) =>
          prev.map((item, idx) => (idx === err.fileIndex ? { ...item, needsPassword: true } : item)),
        );
      }
      setError(err instanceof Error ? err.message : "Merge failed.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-2xl bg-sky-100 p-2 text-sky-600">
          <FileStack className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Merge PDF</h2>
          <p className="text-sm text-slate-500">Combine multiple PDFs into a single file.</p>
        </div>
      </div>

      <input
        type="file"
        accept="application/pdf"
        multiple
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
        className="block w-full rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-700"
      />

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={merge}
          disabled={processing || items.length < 2}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 font-medium text-white disabled:cursor-not-allowed disabled:bg-sky-300"
        >
          {processing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {processing ? "Merging..." : "Merge PDFs"}
        </button>
        <button type="button" onClick={clearAll} className="rounded-xl border border-slate-200 px-4 py-2.5 font-medium text-slate-700">
          Clear
        </button>
      </div>

      {items.length > 0 && (
        <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-medium text-slate-900">Selected PDFs ({items.length})</div>
            <div className="text-xs text-slate-500">Drag cards or use arrows to set merge order</div>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {items.map((item, index) => {
              const isDragging = dragIndex === index;
              const isDropTarget = dropIndex === index && dragIndex !== null && dragIndex !== index;

              return (
                <li
                  key={item.id}
                  draggable={editingPasswordId !== item.id}
                  onDragStart={(e) => {
                    setDragIndex(index);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", String(index));
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dropIndex !== index) {
                      setDropIndex(index);
                    }
                  }}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    setDropIndex(index);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIndex !== null && dragIndex !== index) {
                      moveItem(dragIndex, index);
                    }
                    setDragIndex(null);
                    setDropIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDropIndex(null);
                  }}
                  className={`flex cursor-grab flex-col justify-between rounded-2xl border bg-white p-3 shadow-xs transition active:cursor-grabbing ${
                    isDragging
                      ? "border-sky-300 opacity-50"
                      : isDropTarget
                        ? "border-sky-500 bg-sky-50/70 ring-2 ring-sky-300"
                        : "border-slate-200 hover:border-slate-300 hover:shadow-sm"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400" title="Drag to reorder" aria-hidden="true">
                        <GripVertical className="h-3.5 w-3.5" />
                      </span>
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-semibold text-sky-700">
                        {index + 1}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      title="Remove"
                      className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="my-2.5 flex flex-col items-center text-center">
                    <div className="mb-2 rounded-xl bg-sky-50 p-2.5 text-sky-600">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="w-full truncate text-xs font-medium text-slate-800" title={item.file.name}>
                      {item.file.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{formatBytes(item.file.size)}</div>
                  </div>

                  <div className="flex items-center justify-center gap-1 border-t border-slate-100 pt-2">
                    <button
                      type="button"
                      onClick={() => moveItem(index, index - 1)}
                      disabled={index === 0}
                      aria-label={`Move ${item.file.name} earlier`}
                      title="Move earlier"
                      className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(index, index + 1)}
                      disabled={index === items.length - 1}
                      aria-label={`Move ${item.file.name} later`}
                      title="Move later"
                      className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {item.needsPassword && (
                    <div className="mt-2 flex items-center gap-1.5 border-t border-slate-100 pt-2">
                      <Lock className="h-3 w-3 shrink-0 text-amber-600" />
                      <input
                        type="password"
                        value={item.password}
                        onFocus={() => setEditingPasswordId(item.id)}
                        onBlur={() => setEditingPasswordId(null)}
                        onChange={(e) => updatePassword(item.id, e.target.value)}
                        placeholder="Password"
                        className="w-full min-w-0 rounded-md border border-amber-300 bg-amber-50/40 px-2 py-1 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {resultBlob && (
        <div className="mt-5">
          <button
            type="button"
            onClick={() => downloadBlob(resultBlob, downloadName)}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 font-medium text-white"
          >
            <Download className="h-4 w-4" />
            Download merged PDF
          </button>
        </div>
      )}

      {error && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">{error}</div>}
    </div>
  );
}

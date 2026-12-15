"use client";

import { useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  FileStack,
  FileText,
  FolderOpen,
  GripVertical,
  LoaderCircle,
  Lock,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import { downloadBlob, formatBytes } from "@/lib/browser-utils";
import { mergePdfInputs, PdfPasswordRequiredError, reorderList } from "@/lib/pdf-merge";

interface MergeFileItem {
  id: string;
  file: File;
  password: string;
  needsPassword: boolean;
}

export function MergePdfTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<MergeFileItem[]>([]);
  const [isDropzoneActive, setIsDropzoneActive] = useState(false);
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

  const totalBytes = items.reduce((sum, item) => sum + item.file.size, 0);

  return (
    <div className="flex flex-col gap-6 rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E7F2FF] text-[#0284C7]">
            <FileStack className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-[#0F172A]">Merge PDF</h2>
            <p className="text-[13px] text-[#3F465C]">Arrange files and export a single combined PDF</p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3.5 py-1.5 text-[13px] font-medium text-[#14532D]">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Runs locally in your browser</span>
        </div>
      </div>

      {/* Dashed Dropzone */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Drop PDFs here or click to browse"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (dragIndex === null) {
            setIsDropzoneActive(true);
          }
        }}
        onDragLeave={() => setIsDropzoneActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDropzoneActive(false);
          if (dragIndex === null && e.dataTransfer.files.length > 0) {
            handleFiles(e.dataTransfer.files);
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
          isDropzoneActive
            ? "border-[#7C3AED] bg-[#F7EDFF]/60"
            : "border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#7C3AED]"
        }`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F7EDFF] text-[#7C3AED]">
          <UploadCloud className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-base font-semibold text-[#0F172A]">Drop PDFs here or click to browse</p>
          <p className="text-[13px] text-[#3F465C]">Supports multi-file selection • No file size limits</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          multiple
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
          className="hidden"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#5A00C6]"
        >
          <FolderOpen className="h-4 w-4" aria-hidden="true" />
          Choose files
        </button>
      </div>

      {/* Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={merge}
            disabled={processing || items.length < 2}
            className="inline-flex items-center gap-2 rounded-xl bg-[#006398] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0284C7] disabled:cursor-not-allowed disabled:bg-sky-300"
          >
            {processing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {processing ? "Merging..." : "Merge PDFs"}
          </button>
          <button
            type="button"
            onClick={clearAll}
            className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#3F465C] transition-colors hover:border-[#0F172A] hover:text-[#0F172A]"
          >
            Clear
          </button>
        </div>

        {items.length > 0 && (
          <span className="font-mono text-xs font-medium text-[#3F465C] tabular-nums">
            {items.length} {items.length === 1 ? "file" : "files"} ready • {formatBytes(totalBytes)} total
          </span>
        )}
      </div>

      {/* Selected PDFs Small Card Grid */}
      {items.length > 0 && (
        <div className="flex flex-col gap-4 border-t border-[#E2E8F0] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[#0F172A]">Selected PDFs ({items.length})</h3>
            <span className="text-[13px] text-[#3F465C]">Drag cards or use arrows to reorder</span>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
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
                  className={`flex cursor-grab flex-col justify-between rounded-2xl border p-3.5 transition active:cursor-grabbing ${
                    isDragging
                      ? "border-[#7C3AED] bg-[#F8FAFC] opacity-50"
                      : isDropTarget
                        ? "border-[#7C3AED] bg-[#F7EDFF]/70 ring-2 ring-[#7C3AED]/30"
                        : "border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#7C3AED]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#3F465C]/60" title="Drag to reorder" aria-hidden="true">
                        <GripVertical className="h-4 w-4" />
                      </span>
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#7C3AED] text-[11px] font-semibold text-white tabular-nums">
                        {index + 1}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      title="Remove"
                      className="rounded-lg p-1 text-[#3F465C] transition-colors hover:bg-white hover:text-[#BA1A1A]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="my-3 flex flex-col items-center text-center">
                    <div
                      className={`mb-2 flex h-11 w-11 items-center justify-center rounded-xl ${
                        index % 2 === 0 ? "bg-[#F7EDFF] text-[#7C3AED]" : "bg-[#E7F2FF] text-[#0284C7]"
                      }`}
                    >
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="w-full truncate text-sm font-semibold text-[#0F172A]" title={item.file.name}>
                      {item.file.name}
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-[#3F465C] tabular-nums">
                      {formatBytes(item.file.size)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-2">
                    <button
                      type="button"
                      onClick={() => moveItem(index, index - 1)}
                      disabled={index === 0}
                      aria-label={`Move ${item.file.name} earlier`}
                      title="Move earlier"
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#3F465C] transition-colors hover:border-[#7C3AED] hover:text-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-[11px] font-semibold text-[#3F465C]">Reorder</span>
                    <button
                      type="button"
                      onClick={() => moveItem(index, index + 1)}
                      disabled={index === items.length - 1}
                      aria-label={`Move ${item.file.name} later`}
                      title="Move later"
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#3F465C] transition-colors hover:border-[#7C3AED] hover:text-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {item.needsPassword && (
                    <div className="mt-2.5 flex items-center gap-1.5 border-t border-[#E2E8F0] pt-2">
                      <Lock className="h-3.5 w-3.5 shrink-0 text-[#B56115]" />
                      <input
                        type="password"
                        value={item.password}
                        onFocus={() => setEditingPasswordId(item.id)}
                        onBlur={() => setEditingPasswordId(null)}
                        onChange={(e) => updatePassword(item.id, e.target.value)}
                        placeholder="Password"
                        className="w-full min-w-0 rounded-lg border border-amber-300 bg-white px-2 py-1 text-xs text-[#0F172A] placeholder:text-[#3F465C]/60 focus:border-[#7C3AED] focus:outline-none"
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#DCFCE7] px-4 py-3 text-[#14532D]">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Merged PDF is ready ({downloadName}) — processed locally.</span>
          </div>
          <button
            type="button"
            onClick={() => downloadBlob(resultBlob, downloadName)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#14532D]"
          >
            <Download className="h-4 w-4" />
            Download merged PDF
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#BA1A1A]">
          {error}
        </div>
      )}
    </div>
  );
}

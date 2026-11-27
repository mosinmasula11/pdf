import type { Metadata } from "next";
import { ImageMetadataTool } from "@/components/tools/ImageMetadataTool";
import { createToolMetadata } from "@/lib/seo";
export const metadata: Metadata = createToolMetadata("image-metadata-editor");
export default function Page() {
  return <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8"><div className="mb-7"><p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-violet-600">MSYN Tools / Image privacy</p><h1 className="text-3xl font-semibold tracking-tight text-slate-900">Image Metadata Editor</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">Inspect hidden image information. Remove personal metadata or add your own credits, copyright, and description.</p></div><ImageMetadataTool /></div>;
}

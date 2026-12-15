import type { Metadata } from "next";
import { MergePdfTool } from "@/components/tools/MergePdfTool";
import { createToolMetadata } from "@/lib/seo";

export const metadata: Metadata = createToolMetadata("merge-pdf");

export default function Page() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="flex flex-col gap-2">
        <h1 className="font-display text-[32px] font-bold leading-[38px] tracking-[-0.5px] text-[#0F172A] md:text-[44px] md:leading-[52px]">
          Merge PDF Files
        </h1>
        <p className="max-w-2xl text-base leading-7 text-[#3F465C] sm:text-lg">
          Combine multiple PDFs in the correct order and download the final document instantly.
        </p>
      </section>

      <MergePdfTool />
    </div>
  );
}

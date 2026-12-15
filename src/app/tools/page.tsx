import type { Metadata } from "next";
import { ToolGridCard } from "@/components/tools/ToolGridCard";
import { availableTools } from "@/lib/tool-registry";

export const metadata: Metadata = {
  title: "All Online PDF, Image & Utility Tools Directory | Free & Private",
  description:
    "Browse all 35+ free browser-based PDF, image and utility tools. Merge, compress, convert, edit, sign PDFs and resize images with 100% privacy and zero server uploads.",
  alternates: {
    canonical: "/tools",
  },
  keywords: [
    "all pdf tools",
    "pdf tool directory",
    "online pdf suite",
    "free image utilities",
    "browser document tools",
    "free pdf editor",
  ],
};

export default function ToolsPage() {
  const groupedByCategory = availableTools.reduce<Record<string, typeof availableTools>>((acc, tool) => {
    acc[tool.category] ??= [];
    acc[tool.category].push(tool);
    return acc;
  }, {});

  return (
    <div>
      <section className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="text-[13px] font-semibold uppercase tracking-wider text-[#7C3AED]">Tool directory</p>
          <h1 className="mt-2 font-display text-[32px] font-bold tracking-[-0.5px] text-[#0F172A] sm:text-[44px]">
            All online tools
          </h1>
          <p className="mt-3 max-w-2xl text-base text-[#3F465C]">
            Browse all {availableTools.length} browser-based PDF, image, and utility tools. Free, fast, and zero registration required.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-12">
          {Object.entries(groupedByCategory).map(([category, tools]) => {
            const groups = tools.reduce<Record<string, typeof tools>>((acc, tool) => {
              const subcategory = tool.subcategory ?? category;
              acc[subcategory] ??= [];
              acc[subcategory].push(tool);
              return acc;
            }, {});

            return (
              <section key={category} className="space-y-6">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                  <h2 className="font-display text-2xl font-bold text-[#0F172A]">{category}</h2>
                  <span className="font-mono text-xs text-[#3F465C] tabular-nums">{tools.length} tools</span>
                </div>
                <div className="space-y-8">
                  {Object.entries(groups).map(([subcategory, subcategoryTools]) => (
                    <section key={subcategory} className="space-y-3">
                      <h3 className="text-[13px] font-semibold uppercase tracking-wider text-[#7C3AED]">
                        {subcategory}
                      </h3>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {subcategoryTools.map((tool) => (
                          <ToolGridCard key={tool.id} tool={tool} />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

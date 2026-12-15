import { createElement } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ToolDefinition } from "@/lib/tool-registry";
import { getToolIcon } from "@/lib/tool-icons";

const categoryStyles: Record<ToolDefinition["category"], string> = {
  "PDF Tools": "bg-[#F7EDFF] text-[#7C3AED] group-hover:bg-[#7C3AED] group-hover:text-white",
  "Image Tools": "bg-[#E7F2FF] text-[#0284C7] group-hover:bg-[#0284C7] group-hover:text-white",
  Utilities: "bg-[#EEF0FF] text-[#7C3AED] group-hover:bg-[#7C3AED] group-hover:text-white",
};

export function ToolGridCard({ tool }: { tool: ToolDefinition }) {
  return (
    <Link
      href={tool.path}
      className="group relative flex h-full flex-col gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left transition-all duration-150 hover:border-[#7C3AED] hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-150 ${categoryStyles[tool.category]}`}
          >
            {createElement(getToolIcon(tool.id), {
              className: "h-5 w-5",
              strokeWidth: 1.9,
              "aria-hidden": true,
            })}
          </span>
          <h3 className="truncate text-base font-semibold leading-5 text-[#0F172A] group-hover:text-[#7C3AED]">
            {tool.name}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {tool.status === "beta" && (
            <span className="rounded-full bg-[#FFEDE4] px-2 py-0.5 text-[11px] font-semibold text-[#4F2500]">
              Beta
            </span>
          )}
          <ArrowUpRight
            className="h-4 w-4 text-[#7C3AED] opacity-0 transition-opacity duration-150 group-hover:opacity-100"
            aria-hidden="true"
          />
        </div>
      </div>

      <p className="text-[13px] leading-[18px] text-[#3F465C] line-clamp-2">
        {tool.description}
      </p>
    </Link>
  );
}

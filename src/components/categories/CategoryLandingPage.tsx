import Image from "next/image";
import { ShieldCheck } from "lucide-react";
import { ToolGridCard } from "@/components/tools/ToolGridCard";
import { availableTools, type ToolCategory } from "@/lib/tool-registry";

const accentClasses = {
  rose: "border-[#E2E8F0] bg-[#F7EDFF] text-[#3F008E]",
  sky: "border-[#E2E8F0] bg-[#E7F2FF] text-[#003351]",
  violet: "border-[#E2E8F0] bg-[#EEF0FF] text-[#3F008E]",
};

type CategoryLandingPageProps = {
  category: ToolCategory;
  title: string;
  description: string;
  image: string;
  accent: keyof typeof accentClasses;
};

export function CategoryLandingPage({
  category,
  title,
  description,
  image,
  accent,
}: CategoryLandingPageProps) {
  const tools = availableTools.filter((tool) => tool.category === category);
  const groupedTools = tools.reduce<Record<string, typeof tools>>((groups, tool) => {
    const groupName = tool.subcategory ?? category;
    groups[groupName] ??= [];
    groups[groupName].push(tool);
    return groups;
  }, {});

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <section className="relative isolate overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white px-6 py-8 shadow-sm sm:px-10 sm:py-10">
        <div className="grid items-center gap-8 md:grid-cols-[1fr_220px]">
          <div>
            <div className={`inline-flex rounded-full border px-3.5 py-1 text-xs font-semibold ${accentClasses[accent]}`}>
              {tools.length} available tools
            </div>
            <h1 className="mt-4 font-display text-4xl font-bold tracking-[-0.5px] text-[#0F172A] sm:text-5xl sm:leading-[56px]">
              {title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[#3F465C] sm:text-lg">{description}</p>
            <p className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#3F465C]">
              <ShieldCheck className="h-4 w-4 text-[#15803D]" />
              Files are processed locally in your browser.
            </p>
          </div>
          <Image
            src={image}
            alt=""
            width={220}
            height={220}
            priority
            className="mx-auto h-40 w-40 object-contain md:h-52 md:w-52"
          />
        </div>
      </section>

      <section className="mt-10">
        {Object.entries(groupedTools).map(([groupName, groupTools]) => (
          <section key={groupName} className="mb-10 last:mb-0">
            <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-2">
              <h2 className="text-[13px] font-semibold uppercase tracking-wider text-[#7C3AED]">{groupName}</h2>
              <span className="font-mono text-xs text-[#3F465C] tabular-nums">{groupTools.length} tools</span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {groupTools.map((tool) => (
                <ToolGridCard key={tool.id} tool={tool} />
              ))}
            </div>
          </section>
        ))}
      </section>
    </div>
  );
}

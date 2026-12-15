import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Scissors, Search, Shield, Sparkles, Zap } from "lucide-react";
import { ToolGridCard } from "@/components/tools/ToolGridCard";
import { availableTools, featuredTools } from "@/lib/tool-registry";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Free Online PDF, Image & Utility Tools",
  description:
    "Compress, convert, merge, split, edit and sign PDF files and resize images in your browser with 100% privacy. Zero server uploads, no limits, and completely free.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "MSYN Tools - Free Online PDF, Image & Utility Tools",
    description:
      "All-in-one private file tools. Merge, split, compress, convert, edit, and sign PDFs & optimize images locally on your device with 100% privacy and zero uploads.",
    url: siteConfig.url,
  },
};

export default function HomePage() {
  const toolsByCategory = availableTools.reduce<Record<string, typeof availableTools>>((groups, tool) => {
    groups[tool.category] ??= [];
    groups[tool.category].push(tool);
    return groups;
  }, {});

  const categories = [
    {
      name: "PDF Tools",
      description: "Convert, merge, split and rotate PDF documents.",
      href: "/pdf-tools",
      image: "/images/categories/pdf-tools.png",
      count: availableTools.filter((tool) => tool.category === "PDF Tools").length,
      badgeClass: "bg-[#F7EDFF] text-[#7C3AED]",
    },
    {
      name: "Image Tools",
      description: "Compress and resize images for sharing or upload.",
      href: "/image-tools",
      image: "/images/categories/image-tools.png",
      count: availableTools.filter((tool) => tool.category === "Image Tools").length,
      badgeClass: "bg-[#E7F2FF] text-[#0284C7]",
    },
    {
      name: "Utility Tools",
      description: "Quick everyday helpers for text and structured data.",
      href: "/utility-tools",
      image: "/images/categories/utility-tools.png",
      count: availableTools.filter((tool) => tool.category === "Utilities").length,
      badgeClass: "bg-[#EEF0FF] text-[#7C3AED]",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <section className="overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-sm">
        <div className="grid items-center lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <div className="px-6 py-8 sm:px-9 lg:py-10">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F7EDFF] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3F008E] sm:text-xs">
                <Sparkles className="h-3.5 w-3.5 text-[#7C3AED]" />
                Free, fast and private
              </div>
              <h1 className="max-w-xl font-display text-4xl font-bold tracking-[-0.5px] text-[#0F172A] sm:text-5xl sm:leading-[56px]">
                Your files. Your device.{" "}
                <span className="text-[#7C3AED]">Your tools.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-[#3F465C] sm:text-lg sm:leading-8">
                Convert, compress and manage PDFs and images with simple tools that run right in your browser.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <label className="flex flex-1 items-center gap-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 focus-within:border-[#7C3AED] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#7C3AED]/20">
                  <Search className="h-5 w-5 text-[#3F465C]" />
                  <input
                    aria-label="Search all tools"
                    placeholder="Search tools"
                    className="w-full border-0 bg-transparent text-sm text-[#0F172A] outline-none placeholder:text-[#3F465C]/70"
                  />
                </label>
                <Link
                  href="/tools"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#5A00C6]"
                >
                  Explore tools <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[#3F465C]">
                <span className="inline-flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-[#15803D]" />
                  Files stay on your device
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-[#0284C7]" />
                  No account needed
                </span>
              </div>
            </div>
          </div>

          <div className="relative min-h-72 bg-[#F8FAFC] sm:min-h-96 lg:min-h-[31rem]">
            <Image
              src="/images/homepage-hero.webp"
              alt="MSYN Tools helps you manage PDFs and images with private file tools"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-contain object-center"
            />
          </div>
        </div>
      </section>

      <section className="mt-14">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7C3AED]">Browse by category</p>
          <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.25px] text-[#0F172A]">
            Find the right tool for the job
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category.name}
              href={category.href}
              className="group flex min-h-48 items-center gap-4 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-all duration-150 hover:border-[#7C3AED] hover:shadow-md"
            >
              <Image
                src={category.image}
                alt=""
                width={112}
                height={112}
                sizes="112px"
                className="h-24 w-24 shrink-0 object-contain transition group-hover:scale-105 sm:h-28 sm:w-28"
              />
              <div>
                <div className="text-lg font-semibold text-[#0F172A] group-hover:text-[#7C3AED]">
                  {category.name}
                </div>
                <p className="mt-1 text-sm leading-5 text-[#3F465C]">{category.description}</p>
                <div className={`mt-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${category.badgeClass}`}>
                  {category.count} tools <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-16">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7C3AED]">Popular tools</p>
            <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.25px] text-[#0F172A]">
              Most used utilities
            </h2>
          </div>
          <Link href="/tools" className="inline-flex items-center gap-2 text-sm font-semibold text-[#7C3AED] hover:text-[#5A00C6]">
            View all tools <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featuredTools.map((tool) => (
            <ToolGridCard key={tool.id} tool={tool} />
          ))}
        </div>
      </section>

      <section className="mt-16 rounded-3xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7C3AED]">Why choose us</p>
          <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.25px] text-[#0F172A]">
            Built for privacy and speed
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              title: "Local processing",
              description: "PDF and image tools process files in your browser. Translation sends extracted text to MyMemory only with your permission.",
              icon: Shield,
              badgeClass: "bg-[#F7EDFF] text-[#7C3AED]",
            },
            {
              title: "No account needed",
              description: "Use the tools immediately without creating an account, password or profile.",
              icon: Zap,
              badgeClass: "bg-[#E7F2FF] text-[#0284C7]",
            },
            {
              title: "Optimized workflow",
              description: "Fast, drag-and-drop tools with simple controls for mobile and desktop users.",
              icon: Scissors,
              badgeClass: "bg-[#F7EDFF] text-[#7C3AED]",
            },
          ].map(({ title, description, icon: Icon, badgeClass }) => (
            <div key={title} className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
              <div className={`mb-4 inline-flex rounded-xl p-2.5 ${badgeClass}`}>
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-[#0F172A]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#3F465C]">{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-[28px] font-bold tracking-[-0.25px] text-[#0F172A]">Available tools</h2>
        <div className="mt-6 space-y-12">
          {Object.entries(toolsByCategory).map(([category, tools]) => {
            const toolsBySubcategory = tools.reduce<Record<string, typeof tools>>((groups, tool) => {
              const subcategory = tool.subcategory ?? category;
              groups[subcategory] ??= [];
              groups[subcategory].push(tool);
              return groups;
            }, {});

            return (
              <section key={category}>
                <div className="mb-5 flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                  <h3 className="font-display text-2xl font-bold text-[#0F172A]">{category}</h3>
                  <span className="font-mono text-xs text-[#3F465C] tabular-nums">{tools.length} tools</span>
                </div>
                <div className="space-y-7">
                  {Object.entries(toolsBySubcategory).map(([subcategory, subcategoryTools]) => (
                    <section key={subcategory}>
                      <h4 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-[#7C3AED]">
                        {subcategory}
                      </h4>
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
      </section>

      <section className="mt-16 rounded-3xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7C3AED]">How it works</p>
            <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.25px] text-[#0F172A]">
              Create, adjust and download in minutes
            </h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                "Select a tool",
                "Choose files",
                "Configure options",
                "Process locally",
                "Download the result",
              ].map((step, index) => (
                <div
                  key={step}
                  className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm font-medium text-[#0F172A]"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#7C3AED] text-xs font-semibold text-white">
                    {index + 1}
                  </div>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F7EDFF]/60 p-6">
            <h3 className="text-base font-semibold text-[#0F172A]">Trust and privacy</h3>
            <ul className="mt-4 space-y-3 text-sm text-[#3F465C]">
              <li>• Files stay on your device. Translation shares extracted text only with your permission.</li>
              <li>• No registration or login required.</li>
              <li>• No backend file uploads.</li>
              <li>• Free access with no hidden fees.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

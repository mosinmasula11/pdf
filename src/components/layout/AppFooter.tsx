import Link from "next/link";
import Image from "next/image";
import { Mail, Globe } from "lucide-react";
import { siteConfig } from "@/lib/site-config";

export function AppFooter() {
  return (
    <footer className="border-t border-[#E2E8F0] bg-white text-[#3F465C]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid grid-cols-4 gap-x-2 gap-y-5 sm:gap-x-6 sm:gap-y-8 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr] lg:gap-10">
          {/* Brand Info & Contacts */}
          <div className="col-span-4 lg:col-span-1">
            <Link href="/" aria-label={`${siteConfig.brandName} home`} className="mb-2.5 inline-flex">
              <Image
                src="/branding/msyn-tools-logo.png"
                alt={siteConfig.brandName}
                width={894}
                height={300}
                className="h-auto w-36 sm:w-44"
              />
            </Link>
            <p className="max-w-sm text-xs leading-5 text-[#3F465C] sm:text-sm sm:leading-6">
              Free, private browser-first file tools for PDFs, images, and developer workflows. Part of the{" "}
              <a
                href={siteConfig.mainSiteUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[#7C3AED] hover:text-[#5A00C6] hover:underline"
              >
                msyn.in
              </a>{" "}
              network.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-[#3F465C] sm:text-xs">
              <div className="flex items-center gap-1.5">
                <Mail className="h-3 w-3 shrink-0 text-[#7C3AED]" />
                <a href={`mailto:${siteConfig.supportEmail}`} className="hover:text-[#7C3AED]">
                  {siteConfig.supportEmail}
                </a>
              </div>
              <div className="flex items-center gap-1.5">
                <Mail className="h-3 w-3 shrink-0 text-[#0284C7]" />
                <a href={`mailto:${siteConfig.techEmail}`} className="hover:text-[#0284C7]">
                  {siteConfig.techEmail}
                </a>
              </div>
              <div className="flex items-center gap-1.5">
                <Globe className="h-3 w-3 shrink-0 text-[#15803D]" />
                <a href={siteConfig.mainSiteUrl} target="_blank" rel="noreferrer" className="hover:text-[#7C3AED]">
                  msyn.in
                </a>
              </div>
            </div>
          </div>

          {/* Col 1: PDF Tools */}
          <div>
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#0F172A] sm:mb-3 sm:text-xs">
              PDF Tools
            </h3>
            <ul className="space-y-1 text-[11px] text-[#3F465C] sm:space-y-2 sm:text-xs">
              <li><Link href="/pdf-tools" className="transition hover:text-[#7C3AED]">All PDF Tools</Link></li>
              <li><Link href="/merge-pdf" className="transition hover:text-[#7C3AED]">Merge PDF</Link></li>
              <li><Link href="/split-pdf" className="transition hover:text-[#7C3AED]">Split PDF</Link></li>
              <li><Link href="/compress-pdf" className="transition hover:text-[#7C3AED]">Compress PDF</Link></li>
              <li><Link href="/flatten-pdf" className="transition hover:text-[#7C3AED]">Flatten PDF</Link></li>
            </ul>
          </div>

          {/* Col 2: Image Tools */}
          <div>
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#0F172A] sm:mb-3 sm:text-xs">
              Image Tools
            </h3>
            <ul className="space-y-1 text-[11px] text-[#3F465C] sm:space-y-2 sm:text-xs">
              <li><Link href="/image-tools" className="transition hover:text-[#7C3AED]">All Image Tools</Link></li>
              <li><Link href="/image-to-ico" className="transition hover:text-[#7C3AED]">Image to ICO</Link></li>
              <li><Link href="/svg-to-png" className="transition hover:text-[#7C3AED]">SVG to PNG</Link></li>
              <li><Link href="/image-converter" className="transition hover:text-[#7C3AED]">Image Converter</Link></li>
              <li><Link href="/compress-image" className="transition hover:text-[#7C3AED]">Compress Image</Link></li>
              <li><Link href="/webp-to-jpg" className="transition hover:text-[#7C3AED]">WebP to JPG</Link></li>
            </ul>
          </div>

          {/* Col 3: Utilities */}
          <div>
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#0F172A] sm:mb-3 sm:text-xs">
              Utilities
            </h3>
            <ul className="space-y-1 text-[11px] text-[#3F465C] sm:space-y-2 sm:text-xs">
              <li><Link href="/utility-tools" className="transition hover:text-[#7C3AED]">All Utilities</Link></li>
              <li><Link href="/income-tax-calculator" className="transition hover:text-[#7C3AED]">Income Tax Calc</Link></li>
              <li><Link href="/gst-calculator" className="transition hover:text-[#7C3AED]">GST Calculator</Link></li>
              <li><Link href="/sip-calculator" className="transition hover:text-[#7C3AED]">SIP Calculator</Link></li>
              <li><Link href="/percentage-calculator" className="transition hover:text-[#7C3AED]">Percentage Calc</Link></li>
              <li><Link href="/bmi-calculator" className="transition hover:text-[#7C3AED]">BMI Calculator</Link></li>
              <li><Link href="/unit-converter" className="transition hover:text-[#7C3AED]">Unit Converter</Link></li>
              <li><Link href="/age-calculator" className="transition hover:text-[#7C3AED]">Age Calculator</Link></li>
              <li><Link href="/jwt-debugger" className="transition hover:text-[#7C3AED]">JWT Debugger</Link></li>
            </ul>
          </div>

          {/* Col 4: Company */}
          <div>
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#0F172A] sm:mb-3 sm:text-xs">
              Company
            </h3>
            <ul className="space-y-1 text-[11px] text-[#3F465C] sm:space-y-2 sm:text-xs">
              <li><Link href="/about" className="transition hover:text-[#7C3AED]">About Us</Link></li>
              <li><Link href="/contact" className="transition hover:text-[#7C3AED]">Contact</Link></li>
              <li><Link href="/privacy-policy" className="transition hover:text-[#7C3AED]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="transition hover:text-[#7C3AED]">Terms</Link></li>
              <li><Link href="/cookie-policy" className="transition hover:text-[#7C3AED]">Cookies</Link></li>
              <li><Link href="/sitemap.xml" className="transition hover:text-[#7C3AED]">Sitemap</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-[#E2E8F0]">
        <div className="mx-auto flex max-w-7xl flex-col gap-1.5 px-4 py-3.5 text-xs text-[#3F465C] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>
            © 2026 {siteConfig.brandName} (
            <a href={siteConfig.url} className="text-[#0F172A] hover:text-[#7C3AED] hover:underline">
              {siteConfig.url.replace(/^https?:\/\//, "")}
            </a>
            ). All rights reserved.
          </span>
          <span className="font-mono text-xs text-[#3F465C]">Made for private local file processing.</span>
        </div>
      </div>
    </footer>
  );
}

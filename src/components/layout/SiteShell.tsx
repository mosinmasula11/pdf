import { AppHeader } from "@/components/layout/AppHeader";
import { AppFooter } from "@/components/layout/AppFooter";
import { ToolBreadcrumb } from "@/components/layout/ToolBreadcrumb";
import { CurrencyFormatSelector } from "@/components/tools/CurrencyFormat";

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <AppHeader />
      <main className="flex-1">
        <ToolBreadcrumb />
        <CurrencyFormatSelector />
        {children}
      </main>
      <AppFooter />
    </div>
  );
}

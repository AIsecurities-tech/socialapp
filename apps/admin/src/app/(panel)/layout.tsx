import Link from "next/link";
import { redirect } from "next/navigation";
import SignOutButton from "@/components/SignOutButton";
import { AdminNav } from "@/components/AdminNav";
import { AdminSidebarShell } from "@/components/AdminSidebarShell";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin().catch(() => redirect("/login"));
  const initial = (admin.name?.[0] || admin.email[0] || "A").toUpperCase();

  return (
    <div className="min-h-dvh bg-surface text-ink lg:flex">
      <AdminSidebarShell email={admin.email} role={admin.role} initial={initial} />

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 border-b border-white/10 bg-primary-900 px-4 py-3 lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <Link href="/dashboard" className="font-display font-semibold text-white">
              SocialApp <span className="text-amber-400">Admin</span>
            </Link>
            <details className="relative">
              <summary className="cursor-pointer list-none rounded-lg border border-white/15 px-3 py-2 text-sm text-white">
                Menu
              </summary>
              <div className="absolute right-0 top-12 z-50 max-h-[75vh] w-80 overflow-y-auto rounded-xl border border-white/10 bg-primary-900 p-4 shadow-2xl">
                <div className="mb-4 flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-3">
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-semibold text-primary-900 ${
                      admin.role === "SUPER_ADMIN" ? "bg-amber-400" : "bg-white/70"
                    }`}
                  >
                    {initial}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.13em] text-white/40">
                      {admin.role.replace("_", " ")}
                    </p>
                    <p className="truncate text-sm font-medium text-white">{admin.email}</p>
                  </div>
                </div>
                <AdminNav role={admin.role} />
                <div className="mt-5 border-t border-white/10 pt-4">
                  <SignOutButton />
                </div>
              </div>
            </details>
          </div>
        </header>

        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}

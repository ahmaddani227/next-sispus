"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Database,
  BookOpen,
  MapPinned,
  FileUp,
  Users,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  History,
  AlertTriangle,
  FileText,
  LogOut,
  X,
  Library,
  Settings,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { adminNavSections } from "@/constants/navigation";
import { useAuthUser } from "@/features/auth/hooks/use-auth-user";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { cn } from "@/lib/utils";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const iconMap: Record<string, React.ElementType> = {
  "layout-dashboard": LayoutDashboard,
  database: Database,
  "book-open": BookOpen,
  "map-pin": MapPinned,
  "file-up": FileUp,
  users: Users,
  "arrow-up-right": ArrowUpRight,
  "arrow-down-left": ArrowDownLeft,
  "refresh-cw": RefreshCw,
  history: History,
  "alert-triangle": AlertTriangle,
  "file-text": FileText,
  settings: Settings,
  cog: Settings,
};

const Sidebar = ({ isOpen, onClose }: SidebarProps) => {
  const pathname = usePathname();
  const { user } = useAuthUser();

  const displayName = user?.fullName || "Pengguna SIPUS";
  const displayRole =
    user?.role === "ADMIN"
      ? "Kepala Perpustakaan"
      : user?.role === "PETUGAS"
      ? "Petugas Perpustakaan"
      : "Petugas";
  const displayInitials = user?.fullName
    ? user.fullName
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .substring(0, 2)
        .toUpperCase()
    : "P";

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs transition-opacity lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Aside Element */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-full w-[16.5rem] shrink-0 min-h-0 flex-col border-r border-sidebar-border bg-sidebar transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 select-none",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border/60 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-emerald-100 dark:border-emerald-800/80 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-400 shadow-xs">
              <Library className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
            </div>
            <div>
              <h1 className="font-headline-sm text-sm font-bold tracking-tight text-sidebar-foreground">
                SIPUS Ar-Rasyid
              </h1>
              <p className="text-[11px] text-muted-foreground font-medium">
                Perpustakaan MI &amp; MTs
              </p>
            </div>
          </div>

          {/* Mobile close button */}
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            className="text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 lg:hidden"
            aria-label="Tutup menu navigasi"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 min-h-0 space-y-6 overflow-y-auto p-4 scrollbar-thin">
          {adminNavSections
            .map((section) => {
              const visibleItems = section.items.filter((item) => {
                if (!item.roles || item.roles.length === 0) return true;
                return user?.role ? item.roles.includes(user.role) : false;
              });

              return { ...section, items: visibleItems };
            })
            .filter((section) => section.items.length > 0)
            .map((section) => (
              <div key={section.title}>
                <div className="font-label-sm mb-2 px-3 text-[11px] font-bold tracking-wider text-slate-800 dark:text-slate-400 uppercase">
                  {section.title}
                </div>
                <ul className="space-y-1">
                  {section.items.map((item) => {
                    const Icon = iconMap[item.icon] || BookOpen;
                    // Menu induk (mis. /dashboard/books) tidak menyala bila menu anaknya
                    // (mis. /dashboard/books/import) yang sedang dibuka.
                    const hasMoreSpecificMatch = adminNavSections.some((sec) =>
                      sec.items.some(
                        (other) =>
                          other.href.startsWith(item.href + "/") &&
                          pathname.startsWith(other.href)
                      )
                    );
                    const isActive =
                      item.href === pathname ||
                      (item.href !== "/dashboard" &&
                        item.href !== "/" &&
                        !item.href.startsWith("#") &&
                        !hasMoreSpecificMatch &&
                        pathname.startsWith(item.href));

                    return (
                      <li key={item.label}>
                        <Link
                          href={item.href}
                          onClick={() => {
                            if (window.innerWidth < 1024) onClose();
                          }}
                          className={cn(
                            "group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                            isActive
                              ? "bg-emerald-50 text-emerald-900 font-semibold border-l-[3px] border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-500"
                              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                          )}
                        >
                          <Icon
                            className={cn(
                              "h-5 w-5 shrink-0 transition-colors",
                              isActive
                                ? "text-emerald-800 dark:text-emerald-400"
                                : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"
                            )}
                          />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
        </nav>

        {/* Profile Card & Logout */}
        <div className="shrink-0 border-t border-sidebar-border/60 bg-slate-50/70 dark:bg-slate-900/50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <Avatar className="h-9 w-9 ring-2 ring-emerald-500/20">
                <AvatarFallback>{displayInitials}</AvatarFallback>
              </Avatar>
              <div className="overflow-hidden">
                <p className="truncate text-[12px] font-bold text-slate-900 dark:text-slate-100">
                  {displayName}
                </p>
                <p className="font-data-mono truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {displayRole}
                </p>
              </div>
            </div>

            <LogoutButton />
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar
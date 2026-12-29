"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Download,
  FolderHeart,
  Home,
  LayoutTemplate,
  Plus,
  Settings,
  Sparkles,
  Star,
  Image as ImageIcon,
  Heart,
} from "lucide-react";
import { usePwa } from "@/components/providers/PwaProvider";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/projects", label: "My Projects", icon: FolderHeart },
  { href: "/templates", label: "Templates", icon: LayoutTemplate },
  { href: "/assets", label: "Assets", icon: ImageIcon },
  { href: "/settings", label: "Settings", icon: Settings },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-3" aria-label="MY LITTLE UNIVERSE 首页">
      <span className="mlu-logo-mark transition-transform duration-300 group-hover:-rotate-12">
        <Star className="h-4 w-4" fill="currentColor" />
      </span>
      <span className="leading-none">
        <span className="block font-display text-[19px] font-semibold tracking-tight text-[var(--ink)] sm:text-[21px]">
          MY LITTLE UNIVERSE
        </span>
        {!compact && (
          <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.28em] text-[var(--muted)]">
            Private publishing studio
          </span>
        )}
      </span>
    </Link>
  );
}

export function AppFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const isStudio = pathname.startsWith("/studio") || pathname.startsWith("/preview");
  const scrollRef = useRef<HTMLDivElement>(null);
  const pwa = usePwa();

  // Public pages scroll inside the 100vh frame rather than the window. Reset
  // that scroller when the route changes so page transitions still start at
  // the top, just like a normal document navigation.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  if (isStudio) return <>{children}</>;

  return (
    <div className={cn("app-ground app-frame", pathname === "/" && "home-root")}>
      <div ref={scrollRef} className="app-scroll" id="app-scroll">
      <header className="site-header">
        <div className="mx-auto flex w-full max-w-[1420px] items-center gap-5 px-5 py-3.5 md:px-8">
          <Brand />
          <nav className="ml-auto hidden items-center gap-1 lg:flex" aria-label="主导航">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn("nav-link", active && "is-active")}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          {pwa.canInstall && (
            <span className="ml-auto hidden shrink-0 lg:ml-0 lg:inline-flex">
              <button
                type="button"
                onClick={() => void pwa.promptInstall()}
                className="btn btn-secondary btn-sm"
                aria-label="安装 MY LITTLE UNIVERSE 为应用"
                title="安装到这台设备，独立窗口运行"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Install</span>
              </button>
            </span>
          )}
          <Link
            href="/projects?new=1"
            className="btn btn-primary btn-sm ml-auto shrink-0 lg:ml-2"
            aria-label="创建新作品"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">New Project</span>
            <span className="sm:hidden">New</span>
          </Link>
        </div>
        <div className="border-t border-[var(--line-soft)] lg:hidden">
          <nav
            className="mx-auto flex w-full max-w-[1420px] items-center gap-1 overflow-x-auto px-4 py-2"
            aria-label="移动端主导航"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn("nav-link shrink-0", active && "is-active")}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="relative flex-1">{children}</main>

      <footer className="site-footer relative mt-16 border-t border-[var(--line-soft)] bg-[var(--surface)]">
        <div className="mx-auto grid w-full max-w-[1420px] gap-8 px-5 py-10 md:grid-cols-[1.2fr_1fr_1fr] md:px-8">
          <div>
            <Brand />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
              Make your memories into something you can keep.
              <br />
              你的故事，你的世界，只属于你的小宇宙。
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-[11px] font-medium text-[var(--muted)]">
              <Sparkles className="h-3 w-3" />
              Local first · 不上传、不追踪、不需要登录
            </p>
          </div>
          <div>
            <p className="label mb-3">MAKE SOMETHING</p>
            <ul className="space-y-2 text-sm text-[var(--muted)]">
              <li><Link className="hover:text-[var(--ink)]" href="/projects?new=1">Create a new project</Link></li>
              <li><Link className="hover:text-[var(--ink)]" href="/templates">Browse templates</Link></li>
              <li><Link className="hover:text-[var(--ink)]" href="/assets">Open asset library</Link></li>
            </ul>
          </div>
          <div>
            <p className="label mb-3">KEEP IT SAFE</p>
            <ul className="space-y-2 text-sm text-[var(--muted)]">
              <li className="flex items-center gap-2"><Heart className="h-3 w-3" /> 所有资料只保存在这台设备</li>
              <li className="flex items-center gap-2"><Heart className="h-3 w-3" /> 随时在 Settings 里导出完整备份</li>
              <li className="flex items-center gap-2"><Heart className="h-3 w-3" /> 清除浏览器数据前请先备份</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[var(--line-soft)] px-5 py-4 text-center text-[11px] tracking-wide text-[var(--muted)]">
          © {new Date().getFullYear()} MY LITTLE UNIVERSE · Your story, your world, your own little universe.
        </div>
      </footer>
      </div>
    </div>
  );
}


"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Trophy,
  Users,
  ClipboardList,
  Newspaper,
  GitBranch,
  Radio,
  LogOut,
  Menu,
  X,
} from "lucide-react";

const menus = [
  {
    id: "turnamen",
    title: "MANAJEMEN TURNAMEN",
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        href: "/admin/dashboard",
        icon: LayoutDashboard,
      },
      {
        id: "tournaments",
        label: "Turnamen",
        href: "/admin/tournaments",
        icon: Trophy,
      },
      {
        id: "players",
        label: "Pemain",
        href: "/admin/players",
        icon: Users,
      },
      {
        id: "registrations",
        label: "Pendaftaran",
        href: "/admin/registrations",
        icon: ClipboardList,
      },
      {
        id: "news",
        label: "Berita",
        href: "/admin/news",
        icon: Newspaper,
      },
    ],
  },
  {
    id: "pertandingan",
    title: "MANAJEMEN PERTANDINGAN",
    items: [
      {
        id: "draw",
        label: "Draw & Bracket",
        href: "/admin/draw-bracket",
        icon: GitBranch,
      },
      {
        id: "live-score",
        label: "Live Score Control",
        href: "/admin/live-score",
        icon: Radio,
      },
      {
        id: "pertandingan",
        label: "Pertandingan",
        href: "/admin/pertandingan",
        icon: Trophy,
      },
    ],
  },
  {
    id: "lainnya",
    title: "LAINNYA",
    items: [
      {
        id: "users",
        label: "User & Role",
        href: "/admin/users",
        icon: Users,
      },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    document.cookie = "token=; Path=/; Max-Age=0";
    document.cookie = "role=; Path=/; Max-Age=0";

    window.location.href = "/login";
  };

  const sidebarContent = (
    <>
      {/* LOGO SIDEBAR */}
      <Link
        href="/admin/dashboard"
        onClick={() => setOpen(false)}
        className="flex h-[110px] w-full shrink-0 items-center justify-center"
      >
        <img
          src="/shutter.png"
          alt="Shuttler Badminton"
          className="w-[155px] object-contain"
        />
      </Link>

      {/* MENU NAVIGASI */}
      <nav className="w-full flex-1 space-y-7 overflow-y-auto overflow-x-hidden px-4 pb-5">
        {menus.map((group) => (
          <div key={group.id}>
            <p className="mb-3 px-2 text-[11px] font-bold tracking-[1.2px] text-white/60">
              {group.title}
            </p>

            <div className="flex flex-col gap-3">
              {group.items.map(({ id, label, href, icon: Icon }) => {
                const active =
                  pathname === href || pathname.startsWith(`${href}/`);

                return (
                  <Link
                    key={id}
                    href={href}
                    onClick={() => setOpen(false)}
                    className={`flex h-[45px] w-full items-center gap-4 rounded-lg px-5 transition-all duration-200 ${
                      active
                        ? "bg-[#894949] text-white shadow-md"
                        : "text-white/85 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon size={19} strokeWidth={1.8} />

                    <span className="text-[13px] font-semibold">
                      {label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* LOGOUT */}
      <div className="flex w-full shrink-0 border-t border-white/10 px-4 py-4">
        <button
          type="button"
          onClick={handleLogout}
          className="flex h-[45px] w-full items-center gap-4 rounded-lg px-5 text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <LogOut size={19} strokeWidth={1.8} />
          <span className="text-[13px] font-semibold">Keluar</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-[260px] flex-col bg-[#24394B] text-white shadow-lg lg:flex xl:w-[280px]">
        {sidebarContent}
      </aside>

      <header className="fixed left-0 right-0 top-0 z-40 flex h-[56px] items-center justify-between border-b border-white/10 bg-[#243B4D] px-4 shadow-sm lg:hidden">
  {/* HAMBURGER */}
  <button
    type="button"
    onClick={() => setOpen(true)}
    aria-label="Buka menu navigasi"
    className="flex h-9 w-9 items-center justify-center rounded-lg text-white transition hover:bg-white/10"
  >
    <Menu size={23} strokeWidth={2} />
  </button>

  {/* LOGO TENGAH */}
  <Link
    href="/admin/dashboard"
    className="absolute left-1/2 flex -translate-x-1/2 items-center justify-center"
  >
    <img
      src="/shutter.png"
      alt="Shuttler Badminton"
      className="h-[60px] w-[110px] object-contain"
    />
  </Link>

  {/* RUANG KANAN */}
  <div className="h-9 w-9" />
</header>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/45 lg:hidden"
          onClick={() => setOpen(false)}
        >
          <aside
            className="relative flex h-full w-[280px] max-w-[85vw] flex-col bg-[#24394B] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup menu"
              className="absolute right-3 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            >
              <X size={20} />
            </button>

            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}

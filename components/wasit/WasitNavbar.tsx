"use client";

import Image from "next/image";
import Link from "next/link";
import { FiLogOut } from "react-icons/fi";

export default function WasitNavbar() {
  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    document.cookie = "token=; Path=/; Max-Age=0";
    document.cookie = "role=; Path=/; Max-Age=0";

    window.location.replace("/login");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#1F3544]">
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between px-5 sm:h-[76px] sm:px-8 lg:px-12">
        <Link href="/wasit/dashboard" className="flex shrink-0 items-center">
          <Image src="/shutter.png" alt="Logo Shuttler"
            width={160} height={65} priority
            className="h-10 w-auto object-contain sm:h-11"
          />
        </Link>

        <button type="button" onClick={logout}
          className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2.5 text-xs font-medium text-white/85 transition hover:border-white/30 hover:bg-white/10 sm:px-4 sm:text-[13px]"
        >
          <FiLogOut size={16} />
          <span>Keluar</span>
        </button>
      </div>
    </header>
  );
}
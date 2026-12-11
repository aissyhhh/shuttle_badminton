"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FiEye, FiEyeOff, FiLock } from "react-icons/fi";
import { apiFetch } from "@/lib/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      const role = data.user?.role;

      if (!data.token || !data.user?.id || !["admin", "wasit"].includes(role)) {
        throw new Error("Akun tidak memiliki akses.");
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      document.cookie = `token=${encodeURIComponent(data.token)}; path=/; max-age=86400; samesite=lax`;
      document.cookie = `role=${role}; path=/; max-age=86400; samesite=lax`;

      router.push(role === "admin" ? "/admin/dashboard" : "/wasit/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan saat masuk.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F7F9] px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto grid w-full max-w-[1150px] items-center gap-8 lg:grid-cols-2 lg:gap-16">

        <section className="hidden lg:block">
          <h1 className="text-4xl font-bold leading-tight text-[#243B4D] xl:text-5xl">
            Sistem Manajemen
            <span className="mt-2 block text-[#8E0505]">
              Shuttler Badminton
            </span>
          </h1>

          <p className="mt-5 max-w-[420px] text-sm leading-7 text-[#718092]">
            Sistem manajemen turnamen, penjadwalan, dan operasional pertandingan olahraga badminton.
          </p>

          <Image src="/login-players.png" alt="Pemain badminton" width={636} height={618} priority
            className="login-float mt-6 h-auto w-full max-w-[420px] object-contain mix-blend-multiply"
          />
        </section>

        <section className="mx-auto w-full max-w-[460px]">
          <div className="rounded-[24px] border border-[#E9EDF0] bg-white p-6 shadow-[0_10px_40px_rgba(36,59,77,0.07)] sm:p-9 lg:p-10">

            <div className="mb-6 text-center lg:hidden">
              <FiLock className="mx-auto text-[#8E0505]" size={28} />
            </div>

            <div className="text-center">
              <h2 className="text-2xl font-bold text-[#243B4D] sm:text-[28px]">
                Selamat Datang!
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#8794A1]">
                Silakan masuk menggunakan akun Anda untuk melanjutkan.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="email" className="mb-2 block text-xs font-bold text-[#44566A]">EMAIL</label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Masukkan email Anda"
                  className="h-[50px] w-full rounded-xl border border-[#E2E8ED] bg-[#F8FAFC] px-4 text-sm text-[#243B4D] outline-none transition focus:border-[#8E0505] focus:bg-white focus:ring-2 focus:ring-[#8E0505]/10"
                />
              </div>

              <div>
                <label htmlFor="password" className="mb-2 block text-xs font-bold text-[#44566A]">PASSWORD</label>
                <div className="relative">
                  <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9AA6B2]" size={17} />
                  <input id="password" type={showPassword ? "text" : "password"} required autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password Anda"
                    className="h-[50px] w-full rounded-xl border border-[#E2E8ED] bg-[#F8FAFC] pl-11 pr-12 text-sm text-[#243B4D] outline-none transition focus:border-[#8E0505] focus:bg-white focus:ring-2 focus:ring-[#8E0505]/10"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8A98A4] hover:text-[#243B4D]"
                  >
                    {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-[#F0CACA] bg-[#FFF7F7] px-4 py-3 text-xs text-[#C90000]">
                  {error}
                </p>
              )}

              <button type="submit" disabled={loading}
                className="h-[50px] w-full rounded-xl bg-[#8E0505] text-sm font-bold text-white transition hover:bg-[#740404] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Memproses..." : "Masuk"}
              </button>
            </form>

            <p className="mt-7 border-t border-[#EDF0F2] pt-5 text-center text-[11px] text-[#A0AAB4]">
              Shuttler Badminton Management System
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

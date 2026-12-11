"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FiCalendar,
  FiClipboard,
  FiActivity,
  FiClock,
  FiCheckCircle,
  FiSearch,
  FiArrowUpRight,
} from "react-icons/fi";

import { apiFetch } from "@/lib/api";
import WasitNavbar from "@/components/wasit/WasitNavbar";
import WasitStatCard from "@/components/wasit/WasitStatCard";
import WasitMatchCard, {
  type Match,
  type MatchStatus,
} from "@/components/wasit/WasitMatchCard";

type User = {
  id: number;
  name: string;
  email: string;
  role: string;
};

type BackendMatch = {
  id: number;
  babak: string;
  nomor_pertandingan: number;
  tanggal_pertandingan: string | null;
  waktu_pertandingan: string | null;
  status_pertandingan: string;
  status_publikasi: string;
  kelas_turnamen_id?: {
    id: number;
    sektor: string;
    kategori_usia: string;
  };
  lapangan_id?: {
    id: number;
    nama?: string;
    nama_lapangan?: string;
    nomor_lapangan?: string;
  } | null;
  turnamen?: {
    nama: string;
  };
  peserta1?: {
    nama_lengkap: string;
    nama_panggilan?: string;
    urutan_pemain?: number;
  }[];
  peserta2?: {
    nama_lengkap: string;
    nama_panggilan?: string;
    urutan_pemain?: number;
  }[];
  penugasan_wasit?: {
    wasit_id: number;
    peran: string;
    nama: string;
  }[];
};

function getStatus(status: string): MatchStatus {
  if (status === "berlangsung") return "Berlangsung";
  if (status === "selesai") return "Selesai";
  return "Terjadwal";
}

function formatDate(value: string | null) {
  if (!value) return "Belum dijadwalkan";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Belum dijadwalkan";

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatTime(value: string | null) {
  if (!value) return "Belum ditentukan";

  if (/^\d{2}:\d{2}/.test(value)) {
    return `${value.slice(0, 5)} WIB`;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return `${new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(date)} WIB`;
}

function getPlayerName(players?: BackendMatch["peserta1"]) {
  if (!players || players.length === 0) return "Belum ditentukan";

  return [...players]
    .sort((a, b) => (a.urutan_pemain || 0) - (b.urutan_pemain || 0))
    .map((player) => player.nama_panggilan || player.nama_lengkap)
    .join(" / ");
}

function mapMatch(match: BackendMatch, userId: number): Match {
  const assignment = match.penugasan_wasit?.find(
    (item) => Number(item.wasit_id) === userId,
  );

  const court = match.lapangan_id;

  return {
    id: match.id,
    tournament: match.turnamen?.nama || "Turnamen",
    category:
      [match.kelas_turnamen_id?.sektor, match.kelas_turnamen_id?.kategori_usia]
        .filter(Boolean)
        .join(" · ") || "Kategori belum tersedia",
    round: match.babak || "Babak belum ditentukan",
    player1: getPlayerName(match.peserta1),
    player2: getPlayerName(match.peserta2),
    date: formatDate(match.tanggal_pertandingan),
    time: formatTime(match.waktu_pertandingan),
    court: court
      ? court.nama ||
        court.nama_lapangan ||
        court.nomor_lapangan ||
        `Court ${court.id}`
      : "Belum ditentukan",
    status: getStatus(match.status_pertandingan),
    publication: match.status_publikasi,
    refereeRole: assignment?.peran || "",
  };
}

export default function WasitDashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [myMatches, setMyMatches] = useState<Match[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Semua");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const storedUser = localStorage.getItem("user");

        if (!storedUser) {
          router.replace("/login");
          return;
        }

        const currentUser: User = JSON.parse(storedUser);

        if (!currentUser.id || currentUser.role !== "wasit") {
          router.replace("/login");
          return;
        }

        if (!active) return;

        setUser(currentUser);

        const response = await apiFetch<{
          message: string;
          data: BackendMatch[];
        }>("/pertandingan");

        if (!active) return;

        const assignedMatches = response.data
          .filter((match) =>
            match.penugasan_wasit?.some(
              (assignment) =>
                Number(assignment.wasit_id) === Number(currentUser.id),
            ),
          )
          .map((match) => mapMatch(match, Number(currentUser.id)));

        setMyMatches(assignedMatches);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Gagal mengambil data pertandingan.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [router]);

  const ongoing = myMatches.filter(
    (match) => match.status === "Berlangsung",
  ).length;

  const scheduled = myMatches.filter(
    (match) => match.status === "Terjadwal",
  ).length;

  const finished = myMatches.filter(
    (match) => match.status === "Selesai",
  ).length;

  const filteredMatches = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return myMatches.filter((match) => {
      const matchSearch = [
        match.tournament,
        match.category,
        match.round,
        match.player1,
        match.player2,
        match.court,
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword);

      const matchFilter = filter === "Semua" || match.status === filter;

      return matchSearch && matchFilter;
    });
  }, [myMatches, search, filter]);

  const today = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const filters = ["Semua", "Berlangsung", "Terjadwal", "Selesai"];

  return (
    <main className="min-h-screen bg-[#F5F7F9] text-[#293B46]">
      <WasitNavbar />

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#243B4D]">
        <div className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full border-[55px] border-white/[0.035]" />
        <div className="pointer-events-none absolute -bottom-44 right-[28%] h-80 w-80 rounded-full bg-[#7898AC]/10 blur-3xl" />
        <div className="pointer-events-none absolute left-[42%] top-10 h-40 w-40 rounded-full bg-[#A7C2B0]/[0.06] blur-2xl" />

        <div className="relative mx-auto flex max-w-[1440px] flex-col justify-between gap-8 px-5 pb-20 pt-10 sm:px-8 sm:pb-24 sm:pt-14 lg:flex-row lg:items-end lg:px-12">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3.5 py-2 text-[11px] font-medium tracking-wide text-white/80">
              <span className="h-2 w-2 rounded-full bg-[#A7C2B0]" />
              REFEREE PANEL
            </div>

            <h1 className="mt-5 text-[30px] font-semibold tracking-tight text-white sm:text-[38px]">
              Dashboard Wasit
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-white/60 sm:text-[15px]">
              {user
                ? `Selamat datang, ${user.name}. Kelola dan pantau pertandingan yang menjadi tanggung jawab Anda.`
                : "Pantau jadwal dan pertandingan yang menjadi tanggung jawab Anda."}
            </p>
          </div>

          <div className="flex w-fit items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.08] px-4 py-3.5 backdrop-blur-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
              <FiCalendar size={19} />
            </div>

            <div>
              <p className="text-[10px] font-medium uppercase tracking-wider text-white/45">
                Hari ini
              </p>
              <p className="mt-1 text-sm font-medium text-white">{today}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="relative mx-auto -mt-9 max-w-[1440px] px-5 pb-10 sm:px-8 lg:px-12">
        {/* STATISTICS */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
          <WasitStatCard
            label="Total Pertandingan"
            value={myMatches.length}
            icon={<FiClipboard size={20} />}
            theme="blue"
          />

          <WasitStatCard
            label="Berlangsung"
            value={ongoing}
            icon={<FiActivity size={20} />}
            theme="green"
          />

          <WasitStatCard
            label="Terjadwal"
            value={scheduled}
            icon={<FiClock size={20} />}
            theme="pink"
          />

          <WasitStatCard
            label="Selesai"
            value={finished}
            icon={<FiCheckCircle size={20} />}
            theme="yellow"
          />
        </section>

        {/* MATCH SECTION */}
        <section id="live-score" className="mt-12 scroll-mt-28 sm:mt-14">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9AA7B0]">
                MATCH MANAGEMENT
              </p>

              <h2 className="mt-2 text-[23px] font-semibold tracking-tight text-[#243B4D] sm:text-[26px]">
                Pertandingan Saya
              </h2>

              <p className="mt-1.5 text-sm text-[#8997A1]">
                Daftar pertandingan yang menjadi tanggung jawab Anda.
              </p>
            </div>

            <div className="flex w-fit items-center gap-2 rounded-xl border border-[#E5EAEE] bg-white px-3.5 py-2.5 text-xs font-medium text-[#647987] shadow-sm">
              <FiClipboard size={15} className="text-[#8299A8]" />
              <span className="tabular-nums">{myMatches.length}</span>
              Pertandingan
            </div>
          </div>

          {/* SEARCH & FILTER */}
          <div className="mt-6 rounded-2xl border border-[#E7ECF0] bg-white p-4 shadow-[0_3px_14px_rgba(35,59,77,0.035)] sm:p-5">
            <div className="flex flex-col gap-4">
              <div className="relative w-full">
                <FiSearch
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9AA8B1]"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari turnamen, pemain, kategori, atau court..."
                  className="h-11 w-full rounded-xl border border-[#E7ECF0] bg-[#F8FAFB] pl-11 pr-4 text-sm text-[#344A58] outline-none transition placeholder:text-[#A4AFB7] focus:border-[#9BB0BE] focus:bg-white"
                />
              </div>

              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                  {filters.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setFilter(item)}
                      className={`shrink-0 rounded-lg px-4 py-2.5 text-xs font-medium transition ${
                        filter === item
                          ? "bg-[#243B4D] text-white shadow-sm"
                          : "border border-[#E9EDF0] bg-white text-[#7F8D96] hover:border-[#CFD9DF] hover:bg-[#F7F9FA] hover:text-[#344A58]"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                <p className="shrink-0 text-xs text-[#9AA6AE]">
                  Menampilkan{" "}
                  <span className="font-semibold text-[#526977]">
                    {filteredMatches.length}
                  </span>{" "}
                  dari {myMatches.length} pertandingan
                </p>
              </div>
            </div>
          </div>

          {/* LOADING */}
          {loading && (
            <div className="mt-6 rounded-2xl border border-[#E7ECF0] bg-white px-5 py-16 text-center">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-[3px] border-[#E8EDF0] border-t-[#526F82]" />
              <p className="mt-4 text-sm font-medium text-[#647783]">
                Mengambil data pertandingan
              </p>
              <p className="mt-1 text-xs text-[#A0ABB2]">
                Mohon tunggu sebentar...
              </p>
            </div>
          )}

          {/* ERROR */}
          {!loading && error && (
            <div className="mt-6 rounded-2xl border border-[#F0DEDE] bg-white p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#FAEEEE] text-[#B45B5B]">
                <FiActivity size={21} />
              </div>

              <p className="mt-4 text-sm font-semibold text-[#9E4545]">
                Gagal memuat pertandingan
              </p>

              <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-[#929DA4]">
                {error}
              </p>

              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#243B4D] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-[#314F64]"
              >
                Coba Lagi
                <FiArrowUpRight size={14} />
              </button>
            </div>
          )}

          {/* MATCH LIST */}
          {!loading && !error && filteredMatches.length > 0 && (
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
              {filteredMatches.map((match, index) => (
                <WasitMatchCard
                  key={match.id}
                  match={match}
                  index={index}
                />
              ))}
            </div>
          )}

          {/* EMPTY STATE */}
          {!loading && !error && filteredMatches.length === 0 && (
            <div className="mt-6 rounded-2xl border border-[#E7ECF0] bg-white px-5 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF3F6] text-[#7893A4]">
                <FiSearch size={23} />
              </div>

              <p className="mt-4 text-sm font-semibold text-[#435968]">
                {myMatches.length === 0
                  ? "Belum ada pertandingan yang ditugaskan"
                  : "Pertandingan tidak ditemukan"}
              </p>

              <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-[#9AA5AC]">
                {myMatches.length === 0
                  ? "Pertandingan yang ditugaskan kepada Anda akan muncul di halaman ini."
                  : "Coba ubah kata pencarian atau pilih filter status yang lain."}
              </p>

              {myMatches.length > 0 && (search || filter !== "Semua") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setFilter("Semua");
                  }}
                  className="mt-5 rounded-lg border border-[#DCE4E9] px-4 py-2 text-xs font-medium text-[#526B7B] transition hover:bg-[#F5F8FA]"
                >
                  Reset Pencarian
                </button>
              )}
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer className="mt-14 flex flex-col items-center justify-between gap-2 border-t border-[#E3E9ED] py-6 text-[11px] text-[#A0ABB2] sm:flex-row">
          <p>© 2026 Shuttler Badminton Management System</p>
          <p className="font-medium tracking-wider">REFEREE PANEL</p>
        </footer>
      </div>
    </main>
  );
}
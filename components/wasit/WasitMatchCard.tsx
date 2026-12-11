
"use client";

import Link from "next/link";
import {
  FiCalendar,
  FiClock,
  FiMapPin,
  FiChevronRight,
} from "react-icons/fi";

export type MatchStatus = "Berlangsung" | "Terjadwal" | "Selesai";

export type Match = {
  id: number;
  tournament: string;
  category: string;
  round: string;
  player1: string;
  player2: string;
  date: string;
  time: string;
  court: string;
  status: MatchStatus;
  publication: string;
  refereeRole: string;
};

const statusStyle = {
  Berlangsung: "bg-[#7D3035] text-white",
  Terjadwal: "bg-[#F0E9DA] text-[#76613C]",
  Selesai: "bg-[#E3EBE5] text-[#456B52]",
};

function normalizeRole(role: string) {
  return String(role ?? "")
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function InfoItem({
  icon,
  value,
}: {
  icon: React.ReactNode;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E9EDEF] text-[#617684]">
        {icon}
      </span>

      <span className="truncate text-xs text-[#687780]">
        {value}
      </span>
    </div>
  );
}

export default function WasitMatchCard({
  match,
  index,
}: {
  match: Match;
  index: number;
}) {
  const role = normalizeRole(match.refereeRole);

  // Hanya Wasit Utama yang boleh mengelola pertandingan.
  const canManageLiveScore = role === "wasit utama";

  const card = (
    <article
      className={`h-full overflow-hidden rounded-2xl border border-[#E0E4E5] bg-white transition duration-200 ${
        canManageLiveScore
          ? "group-hover:-translate-y-1 group-hover:border-[#BCC9CF] group-hover:shadow-[0_12px_30px_rgba(31,53,69,0.09)]"
          : ""
      }`}
    >
      {/* HEADER */}
      <div className="border-b border-[#E8EBEC] bg-[#E9EEF0] px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm font-semibold leading-5 text-[#293E4B]">
              {match.tournament}
            </p>

            <p className="mt-1.5 text-xs text-[#74838C]">
              {match.category}
            </p>
          </div>

          <span
            className={`shrink-0 rounded-md px-2.5 py-1.5 text-[10px] font-semibold ${statusStyle[match.status]}`}
          >
            {match.status}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-md border border-[#D8E0E3] bg-white/80 px-2.5 py-1.5 text-[10px] font-medium text-[#61727D]">
            {match.round}
          </span>

          {match.refereeRole && (
            <span className="rounded-md border border-[#D8E0E3] bg-white/80 px-2.5 py-1.5 text-[10px] font-medium capitalize text-[#61727D]">
              {match.refereeRole.replaceAll("_", " ")}
            </span>
          )}
        </div>
      </div>

      {/* PEMAIN */}
      <div className="grid grid-cols-[1fr_36px_1fr] items-center gap-2 px-5 py-6">
        <div className="min-w-0">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#E9EEF0] text-xs font-bold text-[#526D7D]">
            P1
          </div>

          <p className="line-clamp-2 text-sm font-semibold leading-5 text-[#293E4B]">
            {match.player1}
          </p>

          <p className="mt-1 text-[10px] text-[#9AA4AA]">
            Pemain 1
          </p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E8E9] bg-[#F5F6F5] text-[10px] font-bold text-[#87939A]">
          VS
        </div>

        <div className="min-w-0 text-right">
          <div className="mb-3 ml-auto flex h-9 w-9 items-center justify-center rounded-lg bg-[#F0E8E6] text-xs font-bold text-[#93676A]">
            P2
          </div>

          <p className="line-clamp-2 text-sm font-semibold leading-5 text-[#293E4B]">
            {match.player2}
          </p>

          <p className="mt-1 text-[10px] text-[#9AA4AA]">
            Pemain 2
          </p>
        </div>
      </div>

      {/* INFORMASI */}
      <div className="mx-4 space-y-3 rounded-xl border border-[#E8EBEC] bg-[#F8F9F8] p-4">
        <InfoItem
          icon={<FiCalendar size={15} />}
          value={match.date}
        />

        <InfoItem
          icon={<FiClock size={15} />}
          value={match.time}
        />

        <InfoItem
          icon={<FiMapPin size={15} />}
          value={match.court}
        />
      </div>

      {/* ACTION KHUSUS WASIT UTAMA */}
      {canManageLiveScore && (
        <div className="p-4">
          <div
            className={`flex h-11 w-full items-center justify-center gap-2 rounded-lg text-xs font-semibold transition ${
              match.status === "Berlangsung"
                ? "bg-[#7D3035] text-white group-hover:bg-[#68272C]"
                : "bg-[#293F4E] text-white group-hover:bg-[#1E303C]"
            }`}
          >
            {match.status === "Berlangsung"
              ? "Kelola Live Score"
              : match.status === "Selesai"
                ? "Lihat Hasil Pertandingan"
                : "Lihat Detail Pertandingan"}

            <FiChevronRight size={15} />
          </div>
        </div>
      )}
    </article>
  );

  // Wasit Utama: kartu dapat dibuka.
  if (canManageLiveScore) {
    return (
      <Link
        href={`/wasit/live-score/${match.id}`}
        className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#8A3439] focus-visible:ring-offset-4"
        aria-label={`Buka pertandingan ${match.tournament}: ${match.player1} melawan ${match.player2}`}
      >
        {card}
      </Link>
    );
  }

  // Hakim Garis / Service Judge: hanya informasi jadwal.
  return <div className="block rounded-2xl">{card}</div>;
}

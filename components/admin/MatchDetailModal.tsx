
"use client";

import {
  FiCalendar,
  FiClock,
  FiMapPin,
  FiUser,
  FiX,
} from "react-icons/fi";

import type { Match } from "@/app/admin/pertandingan/page";

type Props = {
  match: Match;
  onClose: () => void;
};

const sektorLabel: Record<string, string> = {
  MS: "Tunggal Putra",
  WS: "Tunggal Putri",
  MD: "Ganda Putra",
  WD: "Ganda Putri",
  XD: "Ganda Campuran",
};

const statusConfig = {
  terjadwal: {
    label: "Terjadwal",
    style: "bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  berlangsung: {
    label: "Berlangsung",
    style: "bg-red-50 text-red-700",
    dot: "bg-red-500",
  },
  selesai: {
    label: "Selesai",
    style: "bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
  },
};

function formatDate(date?: string) {
  if (!date) return "-";

  const parsed = new Date(`${date.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function InfoBox({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl bg-[#F7F8FA] p-3">
      <div className="flex items-center gap-2 text-[#914747]">
        {icon}
        <p className="text-[11px] font-medium text-[#8A98A6]">
          {label}
        </p>
      </div>

      <p className="mt-2 text-sm font-semibold text-[#354B5A]">
        {value}
      </p>
    </div>
  );
}

export function MatchDetailModal({ match, onClose }: Props) {
  const config = statusConfig[match.status];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 md:pl-[316px]"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-[#EDF0F2] p-5">
          <div>
            <p className="text-xs text-[#8A98A6]">
              Match #{String(match.no_pertandingan).padStart(2, "0")}
            </p>

            <h2 className="mt-1 text-lg font-bold text-[#243B4D]">
              Detail Pertandingan
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#718092] transition hover:bg-[#F2F4F6]"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* TURNAMEN */}
          <div>
            <p className="text-xs text-[#8A98A6]">Turnamen</p>

            <p className="mt-1 text-base font-bold text-[#243B4D]">
              {match.turnamen}
            </p>

            <div className="mt-2 flex flex-wrap gap-2">
              <span className="rounded-md bg-[#F3E9E9] px-2.5 py-1 text-[10px] font-semibold text-[#914747]">
                {sektorLabel[match.sektor] || match.sektor}
              </span>

              <span className="rounded-md bg-[#EDF2F6] px-2.5 py-1 text-[10px] font-semibold text-[#536A7E]">
                {match.kategori_usia}
              </span>
            </div>
          </div>

          {/* STATUS DAN BABAK */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold text-[#536A7E]">
              {match.babak}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${config.style}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
              {config.label}
            </span>
          </div>

          {/* PEMAIN */}
          <div className="rounded-xl border border-[#E8EBEF] p-4">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-[#8A98A6]">
              Pemain Bertanding
            </p>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div className="min-w-0 text-center">
                <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF0F4] text-[#536A7E]">
                  <FiUser size={18} />
                </div>

                <p className="break-words text-sm font-semibold text-[#243B4D]">
                  {match.peserta1}
                </p>
              </div>

              <span className="text-xs font-bold text-[#A0ACB7]">
                VS
              </span>

              <div className="min-w-0 text-center">
                <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#F3E9E9] text-[#914747]">
                  <FiUser size={18} />
                </div>

                <p className="break-words text-sm font-semibold text-[#243B4D]">
                  {match.peserta2}
                </p>
              </div>
            </div>
          </div>

          {/* JADWAL */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-[#243B4D]">
              Jadwal Pertandingan
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <InfoBox
                label="Tanggal"
                value={formatDate(match.tanggal)}
                icon={<FiCalendar size={14} />}
              />

              <InfoBox
                label="Waktu"
                value={match.waktu || "-"}
                icon={<FiClock size={14} />}
              />

              <div className="col-span-2">
                <InfoBox
                  label="Lapangan"
                  value={match.court || "-"}
                  icon={<FiMapPin size={14} />}
                />
              </div>
            </div>
          </div>

          {/* WASIT */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-[#243B4D]">
              Penugasan Wasit
            </h3>

            {match.wasit.length > 0 ? (
              <div className="space-y-2">
                {match.wasit.map((nama, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 rounded-xl bg-[#F7F8FA] p-3"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8EEF3] text-[#536A7E]">
                      <FiUser size={16} />
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-[#354B5A]">
                        {nama}
                      </p>
                      <p className="text-[11px] text-[#8A98A6]">
                        Wasit pertandingan
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl bg-[#F7F8FA] px-4 py-5 text-center">
                <FiUser className="mx-auto text-xl text-[#A0ACB7]" />
                <p className="mt-2 text-xs text-[#8A98A6]">
                  Belum ada penugasan wasit.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* FOOTER */}
        <div className="flex justify-end border-t border-[#EDF0F2] p-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#243B4D] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1A2E3D]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

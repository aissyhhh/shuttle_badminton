
"use client";

import {
  FiX,
  FiEye,
  FiEyeOff,
  FiRadio,
  FiAlertCircle,
  FiCalendar,
  FiClock,
  FiMapPin,
  FiUser,
} from "react-icons/fi";

export type Status = "terjadwal" | "berlangsung" | "selesai";

type Game = {
  no_game: number;
  skor_peserta1: number | null;
  skor_peserta2: number | null;
};

type Violation = {
  id: number;
  pemain_pendaftaran_id: number;
  jenis_pelanggaran: string;
  nomor_game: number;
  waktu: string;
};

export type Match = {
  id: number;
  no_pertandingan: number;
  turnamen: string;
  sektor: string;
  kategori_usia: string;
  babak: string;
  peserta1: string;
  peserta2: string;
  wasit: string;
  status_pertandingan: Status;
  tanggal_pertandingan: string;
  waktu_pertandingan: string;
  court: string;
  games: Game[];
  pelanggaran: Violation[];
  publik: boolean;
};

type Props = {
  match: Match;
  onClose: () => void;
  onToggle: () => void;
};

const statusInfo: Record<
  Status,
  { label: string; style: string; dot: string }
> = {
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
    style: "bg-slate-100 text-slate-600",
    dot: "bg-slate-400",
  },
};

function formatDate(date: string) {
  if (!date) return "-";

  const parsed = new Date(`${date.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return "-";

  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatViolationTime(value: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function LiveScoreDetailModal({
  match,
  onClose,
  onToggle,
}: Props) {
  const canPublish = match.status_pertandingan === "berlangsung";
  const status = statusInfo[match.status_pertandingan];

  const games = Array.isArray(match.games) ? match.games : [];
  const violations = Array.isArray(match.pelanggaran)
    ? match.pelanggaran
    : [];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 md:pl-[250px]"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-[620px] overflow-y-auto rounded-xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-[#EDF0F2] px-5 py-4">
          <div>
            <p className="text-[11px] font-medium text-[#914747]">
              Match #{String(match.no_pertandingan).padStart(2, "0")}
            </p>
            <h2 className="mt-1 text-lg font-bold text-[#243B4D]">
              Detail Pertandingan
            </h2>
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64788A] transition hover:bg-[#F2F4F6]"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* TURNAMEN */}
          <div>
            <p className="text-xs text-[#8997A5]">Turnamen</p>
            <p className="mt-1 text-sm font-semibold text-[#243B4D]">
              {match.turnamen}
            </p>

            <div className="mt-2 flex flex-wrap gap-2">
              <span className="rounded-md bg-[#F3E9E9] px-2.5 py-1 text-[11px] font-medium text-[#914747]">
                {match.sektor}
              </span>
              <span className="rounded-md bg-[#EDF2F6] px-2.5 py-1 text-[11px] font-medium text-[#536A7E]">
                {match.kategori_usia}
              </span>
              <span className="rounded-md bg-[#F3F4F5] px-2.5 py-1 text-[11px] text-[#64788A]">
                {match.babak}
              </span>
            </div>
          </div>

          {/* PEMAIN */}
          <div className="rounded-xl border border-[#E8EBEF] p-4">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div className="text-center">
                <p className="text-[10px] font-medium text-[#9AA7B3]">
                  PEMAIN 1
                </p>
                <p className="mt-2 break-words text-sm font-semibold text-[#243B4D]">
                  {match.peserta1}
                </p>
              </div>

              <span className="rounded-md bg-[#F1F3F5] px-3 py-1.5 text-[11px] font-bold text-[#9AA7B3]">
                VS
              </span>

              <div className="text-center">
                <p className="text-[10px] font-medium text-[#9AA7B3]">
                  PEMAIN 2
                </p>
                <p className="mt-2 break-words text-sm font-semibold text-[#243B4D]">
                  {match.peserta2}
                </p>
              </div>
            </div>
          </div>

          {/* STATUS */}
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="mb-1.5 text-xs text-[#8997A5]">
                Status pertandingan
              </p>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10px] font-semibold ${status.style}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                {status.label}
              </span>
            </div>

            <div>
              <p className="mb-1.5 text-xs text-[#8997A5]">Publikasi</p>
              <PublicationBadge published={canPublish && match.publik} />
            </div>
          </div>

          {/* SKOR */}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-[#243B4D]">
              Skor Pertandingan
            </h3>

            {games.length === 0 ? (
              <p className="rounded-lg bg-[#F7F8FA] px-4 py-5 text-center text-xs text-[#8997A5]">
                Skor belum dikirim oleh wasit.
              </p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-[#E8EBEF]">
                <div className="grid grid-cols-3 bg-[#F5F7F9] px-4 py-3 text-xs font-semibold text-[#536A7E]">
                  <span>Game</span>
                  <span className="text-center">Pemain 1</span>
                  <span className="text-center">Pemain 2</span>
                </div>

                {games.map((game) => (
                  <div
                    key={game.no_game}
                    className="grid grid-cols-3 border-t border-[#EDF0F2] px-4 py-3 text-sm"
                  >
                    <span className="text-xs text-[#536A7E]">
                      Game {game.no_game}
                    </span>
                    <span className="text-center font-semibold text-[#243B4D]">
                      {game.skor_peserta1 ?? "-"}
                    </span>
                    <span className="text-center font-semibold text-[#243B4D]">
                      {game.skor_peserta2 ?? "-"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* PELANGGARAN */}
          <div>
            <div className="mb-2 flex items-center gap-2">
              <FiAlertCircle size={15} className="text-[#914747]" />
              <h3 className="text-sm font-semibold text-[#243B4D]">
                Pelanggaran
              </h3>
              {violations.length > 0 && (
                <span className="rounded-full bg-[#F3E9E9] px-2 py-0.5 text-[10px] font-semibold text-[#914747]">
                  {violations.length}
                </span>
              )}
            </div>

            {violations.length === 0 ? (
              <p className="rounded-lg bg-[#F7F8FA] px-4 py-3 text-xs text-[#8997A5]">
                Tidak ada pelanggaran yang tercatat.
              </p>
            ) : (
              <div className="space-y-2">
                {violations.map((item, index) => {
                  const isPlayer1 =
                    item.pemain_pendaftaran_id ===
                    (match as any).peserta1_pendaftaran_id;

                  const isPlayer2 =
                    item.pemain_pendaftaran_id ===
                    (match as any).peserta2_pendaftaran_id;

                  const playerName = isPlayer1
                    ? match.peserta1
                    : isPlayer2
                      ? match.peserta2
                      : `Pendaftaran #${item.pemain_pendaftaran_id}`;

                  return (
                    <div
                      key={item.id ?? index}
                      className="rounded-lg bg-[#FAF5F2] px-3 py-3"
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-xs font-semibold text-[#914747]">
                          {index + 1}.
                        </span>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold leading-5 text-[#725B55]">
                            {item.jenis_pelanggaran || "Pelanggaran"}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-[#947D75]">
                            <span>
                              Pemain: {playerName}
                            </span>
                            <span>
                              Game {item.nomor_game}
                            </span>
                            <span>
                              {formatViolationTime(item.waktu)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* INFORMASI PERTANDINGAN */}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-[#243B4D]">
              Informasi Pertandingan
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <Info label="Wasit" value={match.wasit} icon={<FiUser />} />
              <Info label="Court" value={match.court} icon={<FiMapPin />} />
              <Info
                label="Tanggal"
                value={formatDate(match.tanggal_pertandingan)}
                icon={<FiCalendar />}
              />
              <Info
                label="Waktu"
                value={match.waktu_pertandingan}
                icon={<FiClock />}
              />
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="flex flex-col-reverse gap-2 border-t border-[#EDF0F2] p-4 sm:flex-row sm:justify-between">
          {canPublish ? (
            <button
              onClick={onToggle}
              className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold transition ${
                match.publik
                  ? "border border-[#E7CACA] bg-[#FAEEEE] text-[#8E0505] hover:bg-[#F3E0E0]"
                  : "bg-[#8E0505] text-white hover:bg-[#740404]"
              }`}
            >
              {match.publik ? <FiEyeOff /> : <FiEye />}
              {match.publik ? "Sembunyikan dari Publik" : "Publikasikan"}
            </button>
          ) : (
            <div />
          )}

          <button
            onClick={onClose}
            className="h-10 rounded-lg border border-[#E2E7EB] px-5 text-xs font-semibold text-[#536A7E] transition hover:bg-[#F5F7F9]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

function PublicationBadge({ published }: { published: boolean }) {
  return published ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-700">
      <FiRadio size={11} />
      Aktif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1.5 text-[10px] font-semibold text-slate-500">
      <FiEyeOff size={11} />
      Nonaktif
    </span>
  );
}

function Info({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-lg bg-[#F7F8FA] p-3">
      <div className="flex items-center gap-2 text-[#8997A5]">
        {icon}
        <p className="text-[11px]">{label}</p>
      </div>
      <p className="mt-2 break-words text-xs font-semibold text-[#354B5A]">
        {value}
      </p>
    </div>
  );
}

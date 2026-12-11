
"use client";

import Image from "next/image";
import {
  FiX,
  FiUser,
  FiAward,
  FiHash,
  FiTrendingUp,
  FiClock,
  FiMapPin,
} from "react-icons/fi";

export interface TournamentHistory {
  pendaftaran_id?: number;
  nama_turnamen?: string;
  tanggal_mulai?: string | null;
  tanggal_berakhir?: string | null;
  tanggal_daftar?: string | null;
  status_pendaftaran?: string;
  sektor?: string;
}

export interface PlayerDetailData {
  id: number;
  nama: string;
  nik?: string | null;
  tanggal_lahir?: string | null;
  gambar_diri?: string | null;
  sektor?: string | null;
  rank?: number | null;
  point?: number | null;
  pendaftaran_id?: number | null;
  urutan_pemain?: number | null;
  riwayat_turnamen?: TournamentHistory | TournamentHistory[] | null;
}

interface PlayerDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  player: PlayerDetailData | null;
  teamMembers?: PlayerDetailData[];
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

function formatDate(date?: string | null) {
  if (!date) return "-";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatPoints(point?: number | null) {
  if (point === null || point === undefined) return "-";

  return Number(point).toLocaleString("id-ID");
}

function getStatusLabel(status?: string) {
  if (!status) return "-";

  const labels: Record<string, string> = {
    pending: "Menunggu",
    confirmed: "Dikonfirmasi",
    rejected: "Ditolak",
    cancelled: "Dibatalkan",
  };

  return labels[status.toLowerCase()] || status;
}

function getStatusStyle(status?: string) {
  switch (status?.toLowerCase()) {
    case "confirmed":
      return "bg-green-100 text-green-700";
    case "pending":
      return "bg-yellow-100 text-yellow-700";
    case "rejected":
    case "cancelled":
      return "bg-red-100 text-red-700";
    default:
      return "bg-gray-100 text-gray-600";
  }
}

function getImageUrl(image?: string | null) {
  if (!image) return null;

  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  return `${API_URL}/${image.replace(/^\/+/, "")}`;
}

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-xl bg-gray-50 p-3 sm:p-4">
      <div className="mt-0.5 shrink-0 text-[#914747]">{icon}</div>

      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <div className="mt-1 break-words text-sm font-semibold text-[#243B4D]">
          {value || "-"}
        </div>
      </div>
    </div>
  );
}

function SectionTitle({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <span className="text-[#914747]">{icon}</span>
      <h3 className="font-bold text-[#243B4D]">{children}</h3>
    </div>
  );
}

function PlayerPhoto({
  image,
  name,
  size = "large",
}: {
  image?: string | null;
  name: string;
  size?: "large" | "small";
}) {
  const imageUrl = getImageUrl(image);

  const sizeClass =
    size === "large"
      ? "h-24 w-24 sm:h-28 sm:w-28"
      : "h-16 w-16 sm:h-20 sm:w-20";

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-xl bg-gray-100 ${sizeClass}`}
    >
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={name}
          fill
          unoptimized
          sizes={size === "large" ? "112px" : "80px"}
          className="object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-gray-400">
          <FiUser size={size === "large" ? 38 : 28} />
        </div>
      )}
    </div>
  );
}

export function PlayerDetailModal({
  isOpen,
  onClose,
  player,
  teamMembers = [],
}: PlayerDetailModalProps) {
  if (!isOpen || !player) return null;

  const members = teamMembers.length > 0 ? teamMembers : [player];

  const rawHistory = player.riwayat_turnamen;

  const history: TournamentHistory[] = Array.isArray(rawHistory)
    ? rawHistory
    : rawHistory
      ? [rawHistory]
      : [];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex shrink-0 items-center justify-between bg-[#243B4D] px-5 py-4 text-white sm:px-6">
          <div>
            <h2 className="text-lg font-bold">Detail Pemain</h2>
            <p className="mt-1 text-xs text-white/70">
              Informasi lengkap dan riwayat pemain
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 transition hover:bg-white/10"
            aria-label="Tutup modal"
          >
            <FiX size={22} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
 
          {/* RANKING DAN POIN */}
          <section>
            <SectionTitle icon={<FiTrendingUp />}>
              Ranking dan Poin
            </SectionTitle>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-[#243B4D] p-4 text-white sm:p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
                  <FiAward size={21} />
                </div>

                <div className="min-w-0">
                  <p className="text-xs text-white/65">Ranking</p>
                  <p className="mt-1 truncate text-2xl font-bold sm:text-3xl">
                    {player.rank ?? "-"}
                  </p>
                </div>
              </div>

              <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-[#914747] p-4 text-white sm:p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
                  <FiTrendingUp size={21} />
                </div>

                <div className="min-w-0">
                  <p className="text-xs text-white/65">Total Poin</p>
                  <p className="mt-1 truncate text-2xl font-bold sm:text-3xl">
                    {formatPoints(player.point)}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* ANGGOTA TIM */}
          {members.length > 1 && (
            <section>
              <SectionTitle icon={<FiUser />}>
                Anggota Tim
              </SectionTitle>

              <div className="rounded-2xl border border-gray-100 p-4 sm:p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {members.slice(0, 2).map((member, index) => (
                    <div
                      key={member.id}
                      className="flex min-w-0 items-center gap-3 rounded-xl bg-gray-50 p-3 sm:p-4"
                    >
                      <PlayerPhoto
                        image={member.gambar_diri}
                        name={member.nama}
                        size="small"
                      />

                      <div className="min-w-0">
                        <p className="break-words text-sm font-bold text-[#243B4D]">
                          {member.nama}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          Pemain {index + 1}
                        </p>

                        <p className="mt-1 break-all text-xs text-gray-500">
                          NIK: {member.nik || "-"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* INFORMASI PENDAFTARAN */}
          <section>
            <SectionTitle icon={<FiHash />}>
              Informasi Pendaftaran
            </SectionTitle>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoItem
                icon={<FiHash />}
                label="ID Pendaftaran"
                value={player.pendaftaran_id ?? "-"}
              />

              <InfoItem
                icon={<FiMapPin />}
                label="Sektor"
                value={player.sektor || "-"}
              />
            </div>
          </section>

          {/* RIWAYAT TURNAMEN */}
          <section>
            <SectionTitle icon={<FiClock />}>
              Riwayat Turnamen
            </SectionTitle>

            {history.length > 0 ? (
              <div className="space-y-3">
                {history.map((item, index) => (
                  <div
                    key={item.pendaftaran_id ?? index}
                    className="rounded-xl border border-gray-100 p-4"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        <h4 className="break-words font-semibold text-[#243B4D]">
                          {item.nama_turnamen || "Nama turnamen tidak tersedia"}
                        </h4>

                        <p className="mt-1 text-xs text-gray-500">
                          {item.sektor || player.sektor || "-"}
                        </p>
                      </div>

                      <span
                        className={`w-fit shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                          item.status_pendaftaran
                        )}`}
                      >
                        {getStatusLabel(item.status_pendaftaran)}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <InfoItem
                        icon={<FiClock />}
                        label="Tanggal Mulai"
                        value={formatDate(item.tanggal_mulai)}
                      />

                      <InfoItem
                        icon={<FiClock />}
                        label="Tanggal Berakhir"
                        value={formatDate(item.tanggal_berakhir)}
                      />

                      <InfoItem
                        icon={<FiClock />}
                        label="Tanggal Daftar"
                        value={formatDate(item.tanggal_daftar)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl bg-gray-50 px-5 py-8 text-center">
                <FiClock className="mx-auto text-2xl text-gray-400" />

                <p className="mt-2 text-sm font-medium text-gray-600">
                  Riwayat turnamen belum tersedia
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  Data riwayat belum dikirim oleh API.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

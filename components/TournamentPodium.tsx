
"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";

interface TournamentPodiumProps {
  tournamentId: string;
}

interface BackendParticipant {
  id: number;
  nama_lengkap?: string;
  nama_panggilan?: string;
  foto_peserta?: string;
  pendaftaran_id?: number;
  player_id?: number;
  urutan_pemain?: number;
}

interface BackendMatch {
  id: number;
  babak?: string;
  status_pertandingan?: string;
  peserta1_pendaftaran_id?: number;
  peserta2_pendaftaran_id?: number;
  pemenang_pendaftaran_id?: number | null;
  kelas_turnamen_id?: {
    id: number;
    sektor?: string;
    kategori_usia?: string;
    turnamen_id?: number;
  };
  turnamen?: {
    id: number;
    nama?: string;
  };
  peserta1?: BackendParticipant[];
  peserta2?: BackendParticipant[];
}

interface PodiumPlayer {
  id: string;
  name: string;
  image: string;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

const categoryOptions = [
  { label: "MS", sektor: "Tunggal Putra" },
  { label: "WS", sektor: "Tunggal Putri" },
  { label: "MD", sektor: "Ganda Putra" },
  { label: "WD", sektor: "Ganda Putri" },
  { label: "XD", sektor: "Ganda Campuran" },
];

function getImageUrl(image?: string) {
  if (!image) return "/shutter.png";

  if (/^https?:\/\//i.test(image)) return image;

  if (image.startsWith("/uploads/") || image.startsWith("uploads/")) {
    return `${API_URL}/${image.replace(/^\/+/, "")}`;
  }

  return image.startsWith("/") ? image : `/${image}`;
}

function getParticipantName(
  participants?: BackendParticipant[]
) {
  if (!participants?.length) return "Pemain";

  return [...participants]
    .sort(
      (a, b) =>
        (a.urutan_pemain ?? 0) - (b.urutan_pemain ?? 0)
    )
    .map(
      (participant) =>
        participant.nama_panggilan ||
        participant.nama_lengkap ||
        "Pemain"
    )
    .join(" / ");
}

function getPodiumPlayer(
  participants: BackendParticipant[] | undefined,
  registrationId: number | undefined
): PodiumPlayer | null {
  if (!participants?.length || registrationId == null) {
    return null;
  }

  const sorted = [...participants].sort(
    (a, b) =>
      (a.urutan_pemain ?? 0) - (b.urutan_pemain ?? 0)
  );

  const first = sorted[0];

  return {
    id: String(registrationId),
    name: getParticipantName(sorted),
    image: getImageUrl(first?.foto_peserta),
  };
}

export function TournamentPodium({
  tournamentId,
}: TournamentPodiumProps) {
  const [category, setCategory] = useState("Tunggal Putra");
  const [matches, setMatches] = useState<BackendMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchMatches() {
      try {
        setLoading(true);
        setError("");

        const response = await apiFetch<{
          data?: BackendMatch[];
        }>("/pertandingan");

        if (!active) return;

        setMatches(
          Array.isArray(response?.data) ? response.data : []
        );
      } catch (err) {
        console.error("GAGAL MENGAMBIL PODIUM:", err);

        if (active) {
          setError("Gagal mengambil data podium.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchMatches();

    return () => {
      active = false;
    };
  }, [tournamentId]);

  const podiumPlayers = useMemo(() => {
    const filteredMatches = matches.filter((match) => {
      const matchTournamentId =
        match.turnamen?.id ??
        match.kelas_turnamen_id?.turnamen_id;

      return (
        String(matchTournamentId) === String(tournamentId) &&
        match.kelas_turnamen_id?.sektor === category &&
        match.status_pertandingan === "selesai" &&
        match.pemenang_pendaftaran_id != null
      );
    });

    const finalMatch = filteredMatches.find(
      (match) => match.babak?.toLowerCase() === "final"
    );

    const semifinalMatches = filteredMatches.filter(
      (match) => match.babak?.toLowerCase() === "semifinal"
    );

    if (!finalMatch) return [];

    const winnerId = finalMatch.pemenang_pendaftaran_id;

    const runnerUpId =
      winnerId === finalMatch.peserta1_pendaftaran_id
        ? finalMatch.peserta2_pendaftaran_id
        : winnerId === finalMatch.peserta2_pendaftaran_id
          ? finalMatch.peserta1_pendaftaran_id
          : undefined;

    const winner = getPodiumPlayer(
      winnerId === finalMatch.peserta1_pendaftaran_id
        ? finalMatch.peserta1
        : finalMatch.peserta2,
      winnerId ?? undefined
    );

    const runnerUp = getPodiumPlayer(
      runnerUpId === finalMatch.peserta1_pendaftaran_id
        ? finalMatch.peserta1
        : finalMatch.peserta2,
      runnerUpId
    );

    const semifinalLosers = semifinalMatches
      .map((match) => {
        const matchWinner = match.pemenang_pendaftaran_id;

        if (matchWinner == null) return null;

        const loserId =
          matchWinner === match.peserta1_pendaftaran_id
            ? match.peserta2_pendaftaran_id
            : matchWinner === match.peserta2_pendaftaran_id
              ? match.peserta1_pendaftaran_id
              : undefined;

        if (loserId == null) return null;

        const participants =
          loserId === match.peserta1_pendaftaran_id
            ? match.peserta1
            : match.peserta2;

        return getPodiumPlayer(participants, loserId);
      })
      .filter((player): player is PodiumPlayer => player !== null);

    return [winner, runnerUp, ...semifinalLosers].filter(
      (player): player is PodiumPlayer => player !== null
    );
  }, [matches, tournamentId, category]);

  const cardHeights = [
    "h-64 sm:h-72",
    "h-56 sm:h-64",
    "h-52 sm:h-60",
    "h-48 sm:h-56",
  ];

  const imageSizes = [
    "h-24 w-24 sm:h-32 sm:w-32",
    "h-20 w-20 sm:h-28 sm:w-28",
    "h-[72px] w-[72px] sm:h-24 sm:w-24",
    "h-16 w-16 sm:h-20 sm:w-20",
  ];

  return (
    <section className="mt-6 w-full min-w-0 sm:mt-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-bold text-[#873B3B]">
          PODIUM RESULT
        </h2>

        <div className="relative w-full sm:w-56">
          <label className="absolute left-3 top-1 text-[7px] text-[#66727C]">
            Age Category
          </label>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-10 w-full appearance-none rounded-md border border-[#C8D0D6] bg-[#F8F8F8] px-3 pt-2 text-[10px] text-[#263D50] outline-none focus:border-[#BD6868]"
          >
            {categoryOptions.map((option) => (
              <option key={option.label} value={option.sektor}>
                {option.label}
              </option>
            ))}
          </select>

          <span className="pointer-events-none absolute right-3 top-3 text-[10px] text-[#263D50]">
            ▼
          </span>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 rounded-lg border border-[#E5E7EB] px-4 py-12 text-center text-sm text-[#9BA3AA]">
          Memuat data podium...
        </div>
      ) : error ? (
        <div className="mt-6 rounded-lg border border-dashed border-red-200 px-4 py-12 text-center text-sm text-red-500">
          {error}
        </div>
      ) : podiumPlayers.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-[#C8D0D6] px-4 py-12 text-center text-sm text-[#9BA3AA]">
          Data podium belum tersedia.
        </div>
      ) : (
        <div className="mt-6 w-full overflow-x-auto pb-4">
          <div className="mx-auto flex w-max min-w-full items-end justify-center gap-3 px-1 sm:gap-4 lg:gap-5">
            {podiumPlayers.slice(0, 4).map((player, index) => {
              const isWinner = index === 0;

              return (
                <div
                  key={`${player.id}-${index}`}
                  className={`relative flex ${cardHeights[index]} w-[155px] shrink-0 flex-col items-center justify-center rounded-md px-3 sm:w-[190px] lg:w-[210px] ${
                    isWinner ? "bg-[#C06D6D]" : "bg-[#F7F7F7]"
                  }`}
                >
                  <span
                    className={`absolute left-3 top-3 text-base font-bold sm:left-5 sm:top-4 sm:text-lg ${
                      isWinner ? "text-white" : "text-[#873B3B]"
                    }`}
                  >
                    {index + 1}
                  </span>

                  <div
                    className={`relative shrink-0 overflow-hidden rounded-full border-2 border-white ${imageSizes[index]}`}
                  >
                    <Image
                      src={player.image}
                      alt={player.name}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 96px, 128px"
                      className="object-cover"
                    />
                  </div>

                  <h3
                    className={`mt-3 max-w-full break-words text-center text-[10px] font-semibold sm:mt-4 sm:text-xs ${
                      isWinner ? "text-white" : "text-[#263D50]"
                    }`}
                  >
                    {player.name}
                  </h3>

                  <div className="mt-1 flex items-center gap-1">
                    <Image
                      src="/indo.png"
                      alt="Indonesia"
                      width={14}
                      height={9}
                      className="h-auto w-[14px] object-cover"
                    />

                    <span
                      className={`text-[8px] ${
                        isWinner ? "text-white" : "text-[#873B3B]"
                      }`}
                    >
                      INDONESIA
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

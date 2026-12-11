"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiCalendar,
  FiClock,
  FiMapPin,
  FiRefreshCw,
} from "react-icons/fi";
import { apiFetch } from "@/lib/api";

interface TournamentLiveScoreProps {
  tournamentId: string;
}

interface BackendParticipant {
  id?: number;
  nama_lengkap?: string;
  nama_panggilan?: string;
  foto_peserta?: string;
  player_id?: number;
  urutan_pemain?: number;
}

interface BackendGame {
  id?: number;
  no_game?: number;
  skor_peserta1?: number | null;
  skor_peserta2?: number | null;
}

interface BackendMatch {
  id: number;
  no_pertandingan?: number;
  babak?: string;
  status_pertandingan?: string;
  status_publikasi?: boolean | string | number;

  peserta1_pendaftaran_id?: number;
  peserta2_pendaftaran_id?: number;
  pemenang_pendaftaran_id?: number | null;

  kelas_turnamen_id?: {
    id?: number;
    sektor?: string;
    kategori_usia?: string;
    turnamen_id?: number;
  };

  turnamen?: {
    id?: number;
    nama?: string;
  };

  peserta1?: BackendParticipant[];
  peserta2?: BackendParticipant[];

  game_pertandingan?: BackendGame[];

  tanggal_pertandingan?: string;
  tanggal?: string;
  waktu_pertandingan?: string;
  waktu?: string;
  court?: string | number;
  lapangan?: string | number;

  penugasan_wasit?: Array<{
    nama?: string;
    nama_wasit?: string;
    wasit?: {
      nama?: string;
      nama_lengkap?: string;
    };
  }>;
}

interface MatchPlayer {
  name: string;
  image: string;
}

interface MatchView {
  id: number;
  number: number;
  round: string;
  sector: string;
  age: string;
  status: "terjadwal" | "berlangsung" | "selesai";
  player1: MatchPlayer;
  player2: MatchPlayer;
  games: BackendGame[];
  currentGame: BackendGame | null;
  court: string;
  date: string;
  time: string;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

function getImageUrl(image?: string) {
  if (!image) return "/shutter.png";

  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  if (image.startsWith("/uploads/") || image.startsWith("uploads/")) {
    return `${API_URL}/${image.replace(/^\/+/, "")}`;
  }

  return image.startsWith("/") ? image : `/${image}`;
}

function getParticipant(
  participants?: BackendParticipant[],
): MatchPlayer {
  if (!participants?.length) {
    return {
      name: "Menunggu pemain",
      image: "/shutter.png",
    };
  }

  const sorted = [...participants].sort(
    (a, b) => (a.urutan_pemain ?? 0) - (b.urutan_pemain ?? 0),
  );

  return {
    name: sorted
      .map(
        (player) =>
          player.nama_panggilan || player.nama_lengkap || "Pemain",
      )
      .join(" / "),
    image: getImageUrl(sorted[0]?.foto_peserta),
  };
}

function normalizeStatus(
  status?: string,
): MatchView["status"] {
  const value = (status || "").toLowerCase();

  if (value === "berlangsung" || value === "live") {
    return "berlangsung";
  }

  if (value === "selesai" || value === "finished") {
    return "selesai";
  }

  return "terjadwal";
}

function isPublished(match: BackendMatch) {
  const value = match.status_publikasi;

  if (value === true || value === 1) return true;

  if (typeof value === "string") {
    return [
      "true",
      "1",
      "publik",
      "published",
      "dipublikasikan",
      "aktif",
    ].includes(value.toLowerCase());
  }

  return false;
}

function getCurrentGame(games: BackendGame[]) {
  if (!games.length) return null;

  return [...games].sort(
    (a, b) => (a.no_game ?? 0) - (b.no_game ?? 0),
  )[games.length - 1];
}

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

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[#DCE2E7] bg-[#F8FAFB] px-5 py-12 text-center">
      <p className="text-sm font-medium text-[#64788A]">{message}</p>
    </div>
  );
}

function PlayerPhoto({
  player,
}: {
  player: MatchPlayer;
}) {
  return (
    <div className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-white bg-[#EDF1F4] shadow-sm sm:h-24 sm:w-24 md:h-28 md:w-28">
      <Image
        src={player.image}
        alt={player.name}
        fill
        unoptimized
        sizes="(max-width: 640px) 64px, 112px"
        className="object-cover"
      />
    </div>
  );
}

function StatusBadge({
  status,
}: {
  status: MatchView["status"];
}) {
  const styles = {
    terjadwal: "bg-amber-50 text-amber-700",
    berlangsung: "bg-red-50 text-red-700",
    selesai: "bg-slate-100 text-slate-600",
  };

  const labels = {
    terjadwal: "Terjadwal",
    berlangsung: "LIVE",
    selesai: "Selesai",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[9px] font-bold ${styles[status]}`}
    >
      {status === "berlangsung" && (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-600" />
      )}
      {labels[status]}
    </span>
  );
}

export function TournamentLiveScore({
  tournamentId,
}: TournamentLiveScoreProps) {
  const [matches, setMatches] = useState<BackendMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchMatches = useCallback(async (showLoading = false) => {
  try {
    if (showLoading) {
      setLoading(true);
    }

    setError("");

    const response = await apiFetch<{
      data?: BackendMatch[];
    }>("/pertandingan", {
      cache: "no-store",
    });

    setMatches(
      Array.isArray(response?.data) ? response.data : []
    );
  } catch (err) {
    console.error("Gagal mengambil live score:", err);
    setError("Data live score gagal dimuat. Silakan coba lagi.");
  } finally {
    setLoading(false);
  }
}, []);

  useEffect(() => {
  fetchMatches(true);

  // Ambil data terbaru setiap 5 detik.
  const interval = window.setInterval(() => {
    if (document.visibilityState === "visible") {
      fetchMatches();
    }
  }, 5000);

  // Ambil data terbaru saat pengunjung kembali ke halaman.
  const handleVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      fetchMatches();
    }
  };

  window.addEventListener("focus", handleVisibilityChange);
  document.addEventListener(
    "visibilitychange",
    handleVisibilityChange
  );

  return () => {
    window.clearInterval(interval);
    window.removeEventListener("focus", handleVisibilityChange);
    document.removeEventListener(
      "visibilitychange",
      handleVisibilityChange
    );
  };
}, [fetchMatches]);

  const tournamentMatches = useMemo<MatchView[]>(() => {
    return matches
      .filter((match) => {
        const matchTournamentId =
          match.turnamen?.id ??
          match.kelas_turnamen_id?.turnamen_id;

        return (
          String(matchTournamentId) === String(tournamentId) &&
          isPublished(match)
        );
      })
      .map((match) => {
        const games = [...(match.game_pertandingan ?? [])].sort(
          (a, b) => (a.no_game ?? 0) - (b.no_game ?? 0),
        );

        const currentGame = getCurrentGame(games);

        return {
          id: match.id,
          number: match.no_pertandingan ?? match.id,
          round: match.babak || "Pertandingan",
          sector: match.kelas_turnamen_id?.sektor || "-",
          age: match.kelas_turnamen_id?.kategori_usia || "-",
          status: normalizeStatus(match.status_pertandingan),
          player1: getParticipant(match.peserta1),
          player2: getParticipant(match.peserta2),
          games,
          currentGame,
          court: String(match.court ?? match.lapangan ?? "-"),
          date: match.tanggal_pertandingan ?? match.tanggal ?? "",
          time: match.waktu_pertandingan ?? match.waktu ?? "",
        };
      })
      .sort((a, b) => {
        const order = {
          berlangsung: 0,
          terjadwal: 1,
          selesai: 2,
        };

        return order[a.status] - order[b.status];
      });
  }, [matches, tournamentId]);

  const liveMatches = tournamentMatches.filter(
    (match) => match.status === "berlangsung",
  );

  const otherMatches = tournamentMatches.filter(
    (match) => match.status !== "berlangsung",
  );

  if (loading && matches.length === 0) {
    return (
      <div className="py-16 text-center">
        <FiRefreshCw className="mx-auto animate-spin text-2xl text-[#914747]" />
        <p className="mt-3 text-sm text-[#8997A5]">
          Memuat live score...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-center">
        <p className="text-sm font-medium text-red-700">{error}</p>
        <button
          onClick={() => fetchMatches()}
          className="mt-3 rounded-lg bg-[#8E0505] px-4 py-2 text-xs font-semibold text-white hover:bg-[#740404]"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  if (tournamentMatches.length === 0) {
    return (
      <EmptyState message="Belum ada pertandingan yang dipublikasikan untuk turnamen ini." />
    );
  }

  return (
    <section className="w-full min-w-0 bg-white">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9DEE3] pb-3">
        <div>
          <h2 className="text-sm font-bold text-[#914747] sm:text-base">
            Live Score
          </h2>
          <p className="mt-1 text-[10px] text-[#8997A5]">
            Skor pertandingan yang telah dipublikasikan
          </p>
        </div>

      </div>

      {/* LIVE MATCHES */}
      {liveMatches.length > 0 ? (
        <div className="mt-5 space-y-5">
          {liveMatches.map((match) => (
            <div
              key={match.id}
              className="overflow-hidden rounded-xl border border-[#E8EBEF] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.08)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF0F2] px-4 py-3 sm:px-5">
                <div>
                  <p className="text-xs font-bold text-[#243B4D]">
                    {match.sector} {match.age !== "-" ? `- ${match.age}` : ""}
                  </p>
                  <p className="mt-1 text-[10px] text-[#8997A5]">
                    {match.round} · Match #{match.number}
                  </p>
                </div>

                <span className="inline-flex items-center gap-2 rounded-md bg-[#E50909] px-4 py-2 text-[10px] font-bold text-white">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                  LIVE
                </span>
              </div>

              {/* PLAYERS AND CURRENT SCORE */}
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-3 py-7 sm:gap-5 sm:px-6 sm:py-9">
                <div className="flex min-w-0 flex-col items-center text-center">
                  <PlayerPhoto player={match.player1} />
                  <h3 className="mt-3 w-full break-words text-[10px] font-bold text-[#263D50] sm:text-sm">
                    {match.player1.name}
                  </h3>
                  <span className="mt-1 text-[8px] text-[#9BA3AA] sm:text-[10px]">
                    PEMAIN 1
                  </span>
                </div>

                <div className="min-w-0 text-center">
                  <p className="text-[9px] font-bold text-[#914747] sm:text-xs">
                    GAME {match.currentGame?.no_game ?? "-"}
                  </p>

                  <div className="mt-2 flex items-center justify-center gap-2 sm:gap-4">
                    <span className="text-3xl font-bold leading-none text-[#263D50] sm:text-5xl">
                      {match.currentGame?.skor_peserta1 ?? "-"}
                    </span>
                    <span className="text-xl text-[#9BA3AA] sm:text-3xl">
                      -
                    </span>
                    <span className="text-3xl font-bold leading-none text-[#263D50] sm:text-5xl">
                      {match.currentGame?.skor_peserta2 ?? "-"}
                    </span>
                  </div>

                  <p className="mt-2 text-[8px] font-medium text-[#9BA3AA] sm:text-[10px]">
                    VS
                  </p>
                </div>

                <div className="flex min-w-0 flex-col items-center text-center">
                  <PlayerPhoto player={match.player2} />
                  <h3 className="mt-3 w-full break-words text-[10px] font-bold text-[#263D50] sm:text-sm">
                    {match.player2.name}
                  </h3>
                  <span className="mt-1 text-[8px] text-[#9BA3AA] sm:text-[10px]">
                    PEMAIN 2
                  </span>
                </div>
              </div>

              {/* GAME SCORES */}
              <GameScoreTable match={match} />

              {/* MATCH INFO */}
              <MatchInfo match={match} />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-5 rounded-xl bg-[#F7F8FA] px-5 py-7 text-center">
          <p className="text-sm font-semibold text-[#536A7E]">
            Tidak ada pertandingan yang sedang berlangsung.
          </p>
          <p className="mt-1 text-xs text-[#8997A5]">
            Pertandingan terjadwal dan hasil pertandingan tersedia di bawah.
          </p>
        </div>
      )}

      {/* OTHER MATCHES */}
      {otherMatches.length > 0 && (
        <div className="mt-9">
          <div className="flex items-center justify-between border-b border-[#D9DEE3] pb-3">
            <h2 className="text-base font-bold text-[#914747]">
              Other Matches
            </h2>
            <span className="text-[10px] text-[#8997A5]">
              {otherMatches.length} pertandingan
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {otherMatches.map((match) => (
              <div
                key={match.id}
                className="min-w-0 rounded-xl border border-[#E8EBEF] bg-white p-4 shadow-[0_2px_7px_rgba(0,0,0,0.06)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#914747]">
                      {match.sector}
                    </p>
                    <p className="mt-1 text-[9px] text-[#8997A5]">
                      {match.age} · {match.round}
                    </p>
                  </div>

                  <StatusBadge status={match.status} />
                </div>

                <div className="mt-4 space-y-3">
                  <OtherPlayerRow
                    player={match.player1}
                    games={match.games}
                    side={1}
                  />
                  <OtherPlayerRow
                    player={match.player2}
                    games={match.games}
                    side={2}
                  />
                </div>

                <MatchInfo match={match} compact />
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function GameScoreTable({ match }: { match: MatchView }) {
  if (match.games.length === 0) {
    return (
      <div className="border-t border-[#EDF0F2] px-4 py-5 text-center">
        <p className="text-xs text-[#8997A5]">
          Skor belum dikirim oleh wasit.
        </p>
      </div>
    );
  }

  return (
    <div className="border-t border-[#EDF0F2] px-3 py-4 sm:px-5">
      <div className="overflow-x-auto">
        <div className="min-w-[300px]">
          <div
            className="grid items-center border-b border-[#E5E7EB] pb-3 text-[9px] font-semibold text-[#BD6868] sm:text-[10px]"
            style={{
              gridTemplateColumns: `minmax(0,1.5fr) repeat(${match.games.length}, minmax(0,1fr))`,
            }}
          >
            <span>Nama Pemain</span>
            {match.games.map((game, index) => (
              <span key={game.id ?? index} className="text-center">
                Game {game.no_game ?? index + 1}
              </span>
            ))}
          </div>

          {[match.player1, match.player2].map((player, playerIndex) => (
            <div
              key={playerIndex}
              className="grid items-center border-b border-[#F0F0F0] py-3 text-[9px] text-[#263D50] sm:text-[10px]"
              style={{
                gridTemplateColumns: `minmax(0,1.5fr) repeat(${match.games.length}, minmax(0,1fr))`,
              }}
            >
              <span className="truncate pr-2 font-medium">
                {player.name}
              </span>

              {match.games.map((game, index) => (
                <span key={game.id ?? index} className="text-center">
                  {playerIndex === 0
                    ? game.skor_peserta1 ?? "-"
                    : game.skor_peserta2 ?? "-"}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function OtherPlayerRow({
  player,
  games,
  side,
}: {
  player: MatchPlayer;
  games: BackendGame[];
  side: 1 | 2;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-[#EDF1F4]">
          <Image
            src={player.image}
            alt={player.name}
            fill
            unoptimized
            sizes="36px"
            className="object-cover"
          />
        </div>

        <p className="min-w-0 break-words text-[10px] font-semibold text-[#263D50] sm:text-xs">
          {player.name}
        </p>
      </div>

      <div className="flex shrink-0 gap-3 text-[10px] font-bold text-[#E50909]">
        {games.length > 0
          ? games.map((game, index) => (
              <span key={game.id ?? index}>
                {side === 1
                  ? game.skor_peserta1 ?? "-"
                  : game.skor_peserta2 ?? "-"}
              </span>
            ))
          : "-"}
      </div>
    </div>
  );
}

function MatchInfo({
  match,
  compact = false,
}: {
  match: MatchView;
  compact?: boolean;
}) {
  return (
    <div
      className={`grid grid-cols-2 gap-3 border-t border-[#EDF0F2] ${
        compact ? "mt-4 pt-3" : "px-4 py-4 sm:px-5"
      }`}
    >
      <div className="flex items-center gap-2 text-[#8997A5]">
        <FiMapPin size={12} />
        <span className="text-[9px]">
          Court {match.court}
        </span>
      </div>

      <div className="flex items-center gap-2 text-[#8997A5]">
        <FiCalendar size={12} />
        <span className="text-[9px]">
          {formatDate(match.date)}
        </span>
      </div>

      <div className="col-span-2 flex items-center gap-2 text-[#8997A5]">
        <FiClock size={12} />
        <span className="text-[9px]">
          {match.time || "Waktu belum ditentukan"}
        </span>
      </div>
    </div>
  );
}
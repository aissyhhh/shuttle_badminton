"use client";

import { useEffect, useState } from "react";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337";

interface Participant {
  nama_lengkap?: string;
  nama_panggilan?: string;
  nama?: string;
  foto_peserta?: string;
}

interface Game {
  skor_peserta1?: number;
  skor_peserta2?: number;
  score1?: number;
  score2?: number;
  skor1?: number;
  skor2?: number;
  poin_peserta1?: number;
  poin_peserta2?: number;
  [key: string]: unknown;
}

interface Match {
  id: number;
  babak?: string;
  nomor_pertandingan?: number;
  status_pertandingan?: string;
  status_publikasi?: string;
  createdAt?: number;
  updatedAt?: number;
  kelas_turnamen_id?:
    | {
        id?: number;
        sektor?: string;
        kategori_usia?: string;
        turnamen_id?:
          | number
          | {
              id?: number;
              nama?: string;
              slug?: string;
            };
      }
    | number;
  peserta1?: Participant[];
  peserta2?: Participant[];
  game_pertandingan?: Game[];
}

interface Tournament {
  id: number;
  nama?: string;
  slug?: string;
}

interface RecentMatchData {
  id: number;
  tournament: string;
  category: string;
  date: string;
  player1: string;
  player2: string;
  score1: number;
  score2: number;
  games: {
    game: number;
    score1: number;
    score2: number;
  }[];
}

export function RecentMatch() {
  const [matches, setMatches] = useState<RecentMatchData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecentMatches = async () => {
      try {
        const [matchResponse, tournamentResponse] = await Promise.all([
          fetch(`${API_URL}/pertandingan`),
          fetch(`${API_URL}/turnamen`),
        ]);

        if (!matchResponse.ok || !tournamentResponse.ok) {
          throw new Error("Gagal mengambil data pertandingan");
        }

        const matchResult = await matchResponse.json();
        const tournamentResult = await tournamentResponse.json();

        const matchData: Match[] = Array.isArray(matchResult.data)
          ? matchResult.data
          : [];

        const tournamentData: Tournament[] = Array.isArray(
          tournamentResult.data,
        )
          ? tournamentResult.data
          : [];

        const completedMatches = matchData
          .filter((match) => {
            const isFinished =
              match.status_pertandingan?.toLowerCase() === "selesai";

            const isFinal = match.babak?.toLowerCase().includes("final");

            return isFinished && isFinal;
          })
          .map((match) => {
            const kelas =
              typeof match.kelas_turnamen_id === "object"
                ? match.kelas_turnamen_id
                : undefined;

            const turnamenId =
              typeof kelas?.turnamen_id === "object"
                ? kelas.turnamen_id?.id
                : kelas?.turnamen_id;

            const tournamentFromClass =
              typeof kelas?.turnamen_id === "object"
                ? kelas.turnamen_id?.nama
                : undefined;

            const tournament = tournamentData.find(
              (item) => item.id === turnamenId,
            );

            const player1 = match.peserta1?.[0];
            const player2 = match.peserta2?.[0];

            const games = match.game_pertandingan ?? [];

            const gameScores = games
              .sort((a, b) => {
                return Number(a.nomor_game || 0) - Number(b.nomor_game || 0);
              })
              .map((game, index) => ({
                game: Number(game.nomor_game || index + 1),
                score1: getGameScore(game, 1),
                score2: getGameScore(game, 2),
              }));

            const score1 = gameScores.reduce(
              (total, game) => total + game.score1,
              0,
            );

            const score2 = gameScores.reduce(
              (total, game) => total + game.score2,
              0,
            );

            return {
              games: gameScores,
              id: match.id,
              tournament:
                `${match.babak || "Pertandingan"} ${kelas?.sektor || ""} ${kelas?.kategori_usia || ""}`.trim(),
              category: getCategoryName(kelas?.sektor, kelas?.kategori_usia),
              date: formatDate(match.updatedAt || match.createdAt),
              player1:
                player1?.nama_panggilan ||
                player1?.nama_lengkap ||
                player1?.nama ||
                "Pemain 1",
              player2:
                player2?.nama_panggilan ||
                player2?.nama_lengkap ||
                player2?.nama ||
                "Pemain 2",
              score1,
              score2,
            };
          })
          .sort((a, b) => b.id - a.id);

        setMatches(completedMatches);
      } catch (error) {
        console.error("Gagal mengambil recent match:", error);
        setMatches([]);
      } finally {
        setLoading(false);
      }
    };

    fetchRecentMatches();
  }, []);

  return (
    <section className="bg-[#FAF8F7] px-4 py-10 sm:px-6 sm:py-12 lg:py-14">
      <div className="mx-auto w-full max-w-[1400px]">
        <div className="mb-6 border-b border-[#C58B8B] pb-2">
          <h2 className="text-xl font-semibold text-[#823F3F] sm:text-2xl">
            Match Results
          </h2>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-[#756B6B]">
            Memuat hasil pertandingan...
          </div>
        ) : matches.length === 0 ? (
          <div className="rounded-lg bg-white px-4 py-12 text-center">
            <p className="font-medium text-[#823F3F]">
              Belum ada hasil pertandingan
            </p>
            <p className="mt-1 text-sm text-[#756B6B]">
              Hasil pertandingan final yang sudah selesai akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {matches.map((match) => (
              <div key={match.id} className="min-w-0 overflow-hidden rounded-lg bg-white shadow-[0_3px_12px_rgba(130,63,63,0.12)]">
                <div className="flex items-center justify-between gap-3 bg-[#914D4D] px-4 py-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-white">{match.tournament}</h3>
                    <p className="text-[10px] text-white/70">{match.category}</p>
                  </div>

                  <span className="shrink-0 text-[10px] text-white/70">{match.date}</span>
                </div>

                <div className="space-y-1 p-2 sm:p-3">
                  <MatchPlayer
                    name={match.player1}
                    score={match.score1}
                    gameScores={match.games.map((game) => ({
                      game: game.game,
                      score: game.score1,
                    }))}
                    winner={match.score1 > match.score2}
                  />

                  <MatchPlayer
                    name={match.player2}
                    score={match.score2}
                    gameScores={match.games.map((game) => ({
                      game: game.game,
                      score: game.score2,
                    }))}
                    winner={match.score2 > match.score1}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function MatchPlayer({
  name,
  score,
  gameScores,
  winner,
}: {
  name: string;
  score: number;
  gameScores: {
    game: number;
    score: number;
  }[];
  winner: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 px-2 py-3 sm:px-4">
      <div className="min-w-0">
        <p className={`truncate text-sm font-medium ${winner ? "text-[#823F3F]" : "text-[#756B6B]"}`}>{name}</p>
        <p className="text-[10px] text-[#756B6B]">Indonesia</p>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {gameScores.map((game) => (
            <span key={game.game} className="rounded-md bg-[#FAF3F3] px-2 py-1 text-[10px] font-medium text-[#823F3F]">
              Game {game.game}: {game.score}
            </span>
          ))}
        </div>
      </div>

      <div className={`shrink-0 text-lg font-bold ${winner ? "text-[#823F3F]" : "text-[#756B6B]"}`}>
        {score}
      </div>
    </div>
  );
}

function getGameScore(game: Game, player: 1 | 2): number {
  const keys =
    player === 1
      ? ["skor_peserta1", "score1", "skor1", "poin_peserta1"]
      : ["skor_peserta2", "score2", "skor2", "poin_peserta2"];

  for (const key of keys) {
    const value = game[key];
    if (typeof value === "number") return value;
    if (typeof value === "string" && value.trim() !== "") {
      const parsed = Number(value);
      if (!Number.isNaN(parsed)) return parsed;
    }
  }

  return 0;
}

function getCategoryName(sektor?: string, kategoriUsia?: string): string {
  const categories: Record<string, string> = {
    "Tunggal Putra": "Men's Singles",
    "Tunggal Putri": "Women's Singles",
    "Ganda Putra": "Men's Doubles",
    "Ganda Putri": "Women's Doubles",
    "Ganda Campuran": "Mixed Doubles",
  };

  const category = categories[sektor || ""] || sektor || "Match";
  return kategoriUsia ? `${category} • ${kategoriUsia}` : category;
}

function formatDate(timestamp?: number): string {
  if (!timestamp) return "-";

  return new Date(timestamp).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

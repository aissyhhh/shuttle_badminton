
"use client";

import { useEffect, useMemo, useState } from "react";
import { Player } from "@/lib/players";
import { SearchInput } from "./SearchInput";
import { Pagination } from "./Pagination";
import { ChevronDown } from "lucide-react";

interface TournamentHistoryProps {
  player: Player;
}

interface PesertaPertandingan {
  id: number;
  player_id: number;
  pendaftaran_id: number;
}

interface Turnamen {
  id: number;
  nama?: string;
  nama_turnamen?: string;
  tanggal_mulai?: string | null;
  tanggal_berakhir?: string | null;
}

interface KelasTurnamen {
  id: number;
  turnamen_id?: number;
}

interface ApiMatch {
  id: number;
  kelas_turnamen_id: number | KelasTurnamen;
  turnamen?: Turnamen | null;

  peserta1_pendaftaran_id?: number | null;
  peserta2_pendaftaran_id?: number | null;
  pemenang_pendaftaran_id?: number | null;

  peserta1?: PesertaPertandingan[];
  peserta2?: PesertaPertandingan[];

  babak: string;
  tanggal_pertandingan?: string | null;
  status_pertandingan: string;
  status_publikasi?: string;
}

interface ApiResponse {
  data?: ApiMatch[];
  message?: string;
}

interface HistoryItem {
  id: number;
  tournament: string;
  date: string;
  year: number;
  result: string;
  position: string;
  babak: string;
  tournamentId: number;
  kelasId: number;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

const HISTORY_PAGE_SIZE = 5;

const ROUND_RANK: Record<string, number> = {
  "round of 64": 1,
  "round of 32": 2,
  "round of 16": 3,
  "quarter final": 4,
  "quarterfinal": 4,
  "semifinal": 5,
  "semi final": 5,
  "final": 6,
};

function normalizeRound(value: string) {
  return value.toLowerCase().trim().replace(/\s+/g, " ");
}

function getRoundRank(value: string) {
  return ROUND_RANK[normalizeRound(value)] ?? 0;
}

function formatRound(value: string) {
  const round = normalizeRound(value);

  const labels: Record<string, string> = {
    "round of 64": "Round of 64",
    "round of 32": "Round of 32",
    "round of 16": "Round of 16",
    "quarter final": "Quarter Final",
    "quarterfinal": "Quarter Final",
    semifinal: "Semi Final",
    "semi final": "Semi Final",
    final: "Final",
  };

  return labels[round] || value;
}

function formatDate(
  start?: string | null,
  end?: string | null,
  fallback?: string | null
) {
  const dateValue = start || fallback;

  if (!dateValue) return "-";

  const format = (value: string) =>
    new Date(value).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  if (start && end && start !== end) {
    return `${format(start)} - ${format(end)}`;
  }

  return format(dateValue);
}

function getClassId(match: ApiMatch) {
  return typeof match.kelas_turnamen_id === "object"
    ? Number(match.kelas_turnamen_id?.id)
    : Number(match.kelas_turnamen_id);
}

function getTournamentName(match: ApiMatch) {
  return (
    match.turnamen?.nama ||
    match.turnamen?.nama_turnamen ||
    "Turnamen"
  );
}

function getPlayerResult(
  match: ApiMatch,
  playerId: number
): string {
  if (match.status_pertandingan !== "selesai") {
    return "-";
  }

  const playerIsParticipant1 = (match.peserta1 || []).some(
    (item) => Number(item.player_id) === playerId
  );

  const playerIsParticipant2 = (match.peserta2 || []).some(
    (item) => Number(item.player_id) === playerId
  );

  if (!playerIsParticipant1 && !playerIsParticipant2) {
    return "-";
  }

  const registrationId = playerIsParticipant1
    ? Number(match.peserta1_pendaftaran_id)
    : Number(match.peserta2_pendaftaran_id);

  if (!match.pemenang_pendaftaran_id) return "-";

  return Number(match.pemenang_pendaftaran_id) === registrationId
    ? "Menang"
    : "Kalah";
}


function getPlayerPosition(
  matches: ApiMatch[],
  playerId: number,
  currentMatch: ApiMatch
) {
  const tournamentId = Number(currentMatch.turnamen?.id);
  const kelasId = getClassId(currentMatch);

  const playerMatches = matches.filter((match) => {
    const ikutBertanding = [
      ...(match.peserta1 || []),
      ...(match.peserta2 || []),
    ].some(
      (item) => Number(item.player_id) === playerId
    );

    return (
      ikutBertanding &&
      Number(match.turnamen?.id) === tournamentId &&
      getClassId(match) === kelasId
    );
  });

  if (playerMatches.length === 0) return "-";

  const highestRound = playerMatches.reduce(
    (highest, match) => {
      return getRoundRank(match.babak) >
        getRoundRank(highest)
        ? match.babak
        : highest;
    },
    ""
  );

  return highestRound
    ? formatRound(highestRound)
    : "-";
}


export function TournamentHistory({
  player,
}: TournamentHistoryProps) {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [year, setYear] = useState("semua");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function fetchHistory() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/pertandingan`, {
          cache: "no-store",
        });

        const result: ApiResponse = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Gagal mengambil data pertandingan"
          );
        }

        const matches = result.data || [];
        const playerId = Number(player.id);

        const playerMatches = matches.filter((match) => {
          const peserta = [
            ...(match.peserta1 || []),
            ...(match.peserta2 || []),
          ];

          return (
            peserta.some(
              (item) => Number(item.player_id) === playerId
            ) &&
            match.status_publikasi === "published" &&
            Boolean(match.turnamen)
          );
        });

        const mappedHistory: HistoryItem[] = playerMatches.map(
          (match) => {
            const tournamentDate = formatDate(
              match.turnamen?.tanggal_mulai,
              match.turnamen?.tanggal_berakhir,
              match.tanggal_pertandingan
            );

            const dateSource =
              match.turnamen?.tanggal_mulai ||
              match.tanggal_pertandingan;

            const yearValue = dateSource
              ? new Date(dateSource).getFullYear()
              : 0;

            return {
              id: match.id,
              tournament: getTournamentName(match),
              date: tournamentDate,
              year: yearValue,
              result: getPlayerResult(match, playerId),
              position: getPlayerPosition(
                playerMatches,
                playerId,
                match
              ),
              babak: match.babak,
              tournamentId: Number(match.turnamen?.id),
              kelasId: getClassId(match),
            };
          }
        );

        // Urutkan dari pertandingan terbaru.
        mappedHistory.sort((a, b) => b.id - a.id);

        if (isMounted) {
          setHistory(mappedHistory);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Terjadi kesalahan saat mengambil riwayat"
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchHistory();

    return () => {
      isMounted = false;
    };
  }, [player.id]);

  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const matchSearch = item.tournament
        .toLowerCase()
        .includes(search.toLowerCase().trim());

      const matchYear =
        year === "semua" || item.year === Number(year);

      return matchSearch && matchYear;
    });
  }, [history, search, year]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredHistory.length / HISTORY_PAGE_SIZE)
  );

  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * HISTORY_PAGE_SIZE;

  const currentHistory = filteredHistory.slice(
    startIndex,
    startIndex + HISTORY_PAGE_SIZE
  );

  const years = Array.from(
    new Set(history.map((item) => item.year).filter(Boolean))
  ).sort((a, b) => b - a);

  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-[#263D50]">
          TOURNAMENT HISTORY
        </h2>

        <div className="flex flex-wrap gap-3">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Cari Turnamen..."
          />

          <div className="relative">
            <select
              value={year}
              onChange={(e) => {
                setYear(e.target.value);
                setPage(1);
              }}
              className="h-9 w-32 appearance-none rounded-full border border-gray-200 bg-white px-4 pr-9 text-xs text-[#263D50] outline-none focus:border-[#C06D6D]"
            >
              <option value="semua">Tahun</option>

              {years.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <ChevronDown
              size={16}
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#263D50]"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl bg-white p-7 shadow-[0_2px_10px_rgba(0,0,0,0.15)]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-[#8795A1] text-left text-sm text-[#263D50]">
                <th className="px-4 py-3 font-medium">
                  TURNAMEN
                </th>
                <th className="px-4 py-3 font-medium">
                  TANGGAL
                </th>
                <th className="px-4 py-3 font-medium">
                  HASIL
                </th>
                <th className="px-4 py-3 font-medium">
                  POSISI AKHIR
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-12 text-center text-sm text-[#9BA3AA]"
                  >
                    Memuat riwayat turnamen...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-12 text-center text-sm text-red-600"
                  >
                    {error}
                  </td>
                </tr>
              ) : currentHistory.length > 0 ? (
                currentHistory.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-gray-200 text-sm text-[#263D50]"
                  >
                    <td className="px-4 py-3 font-semibold">
                      {item.tournament}
                    </td>

                    <td className="px-4 py-3 font-semibold">
                      {item.date}
                    </td>

                    <td
                      className={`px-4 py-3 font-semibold ${
                        item.result === "Menang"
                          ? "text-[#186049]"
                          : item.result === "Kalah"
                            ? "text-[#BC0202]"
                            : "text-[#9BA3AA]"
                      }`}
                    >
                      {item.result}
                    </td>

                    <td className="px-4 py-3 font-semibold">
                      {item.position}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={4}
                    className="py-12 text-center text-sm text-[#9BA3AA]"
                  >
                    Riwayat turnamen tidak ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-8 flex justify-center">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>
    </section>
  );
}

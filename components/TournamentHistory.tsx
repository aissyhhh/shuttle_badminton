"use client";

import { useEffect, useMemo, useState } from "react";
import { Player } from "@/lib/players";
import { SearchInput } from "./SearchInput";
import { Pagination } from "./Pagination";
import { ChevronDown } from "lucide-react";

interface TournamentHistoryProps {
  player: Player;
}

interface Participant {
  id?: number;
  player_id?: number | { id?: number };
}

interface Tournament {
  id: number;
  nama?: string;
  nama_turnamen?: string;
  tanggal_mulai?: string | null;
  tanggal_berakhir?: string | null;
}

interface TournamentClass {
  id: number;
  turnamen_id?: number | Tournament;
}

interface ApiMatch {
  id: number;
  kelas_turnamen_id?: number | TournamentClass;
  turnamen?: number | Tournament | null;

  peserta1_pendaftaran_id?: number | null;
  peserta2_pendaftaran_id?: number | null;
  pemenang_pendaftaran_id?: number | null;

  peserta1?: Participant[];
  peserta2?: Participant[];

  babak?: string;
  tanggal_pertandingan?: string | null;
  status_pertandingan?: string;
  status_publikasi?: string;
}

interface ApiResponse<T> {
  data?: T[] | { data?: T[] };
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
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

const HISTORY_PAGE_SIZE = 5;

const ROUND_RANK: Record<string, number> = {
  "round of 128": 1,
  "round of 64": 2,
  "round of 32": 3,
  "round of 16": 4,
  "quarter final": 5,
  quarterfinal: 5,
  semifinal: 6,
  "semi final": 6,
  final: 7,
};

function getArray<T>(response: ApiResponse<T> | null | undefined): T[] {
  const data = response?.data;

  if (Array.isArray(data)) return data;

  if (data && typeof data === "object" && "data" in data) {
    const nested = data.data;
    return Array.isArray(nested) ? nested : [];
  }

  return [];
}

function normalizeRound(value?: string) {
  return (value || "").toLowerCase().trim().replace(/\s+/g, " ");
}

function getRoundRank(value?: string) {
  return ROUND_RANK[normalizeRound(value)] ?? 0;
}

function formatRound(value?: string) {
  const round = normalizeRound(value);

  const labels: Record<string, string> = {
    "round of 128": "Round of 128",
    "round of 64": "Round of 64",
    "round of 32": "Round of 32",
    "round of 16": "Round of 16",
    "quarter final": "Quarter Final",
    quarterfinal: "Quarter Final",
    semifinal: "Semi Final",
    "semi final": "Semi Final",
    final: "Final",
  };

  return labels[round] || value || "-";
}

function getClassId(match: ApiMatch): number {
  const kelas = match.kelas_turnamen_id;

  if (typeof kelas === "object" && kelas !== null) {
    return Number(kelas.id);
  }

  return Number(kelas);
}

function getTournamentId(match: ApiMatch): number {
  const directTournament = match.turnamen;

  if (typeof directTournament === "object" && directTournament) {
    return Number(directTournament.id);
  }

  if (directTournament) {
    return Number(directTournament);
  }

  const kelas = match.kelas_turnamen_id;

  if (typeof kelas === "object" && kelas !== null) {
    const tournament = kelas.turnamen_id;

    if (typeof tournament === "object" && tournament) {
      return Number(tournament.id);
    }

    return Number(tournament);
  }

  return 0;
}

function getTournament(
  match: ApiMatch,
  tournaments: Tournament[],
  classes: TournamentClass[],
): Tournament | undefined {
  const direct = match.turnamen;

  if (typeof direct === "object" && direct) {
    return direct;
  }

  const tournamentId = getTournamentId(match);

  const tournamentFromList = tournaments.find(
    (item) => Number(item.id) === tournamentId,
  );

  if (tournamentFromList) return tournamentFromList;

  const classId = getClassId(match);

  const tournamentClass = classes.find((item) => Number(item.id) === classId);

  const classTournament = tournamentClass?.turnamen_id;

  if (typeof classTournament === "object" && classTournament) {
    return classTournament;
  }

  return undefined;
}

function formatDate(
  start?: string | null,
  end?: string | null,
  fallback?: string | null,
) {
  const dateValue = start || fallback;

  if (!dateValue) return "-";

  const format = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  if (start && end && start !== end) {
    return `${format(start)} - ${format(end)}`;
  }

  return format(dateValue);
}

function getParticipantIds(participants?: Participant[]) {
  return (participants || [])
    .map((participant) => {
      const playerId = participant.player_id;

      if (typeof playerId === "object" && playerId) {
        return Number(playerId.id);
      }

      return Number(playerId);
    })
    .filter((id) => Number.isFinite(id) && id > 0);
}

function isPlayerInMatch(match: ApiMatch, playerId: number) {
  return [
    ...getParticipantIds(match.peserta1),
    ...getParticipantIds(match.peserta2),
  ].includes(playerId);
}

function isPublished(match: ApiMatch) {
  const status = (match.status_publikasi || "").toLowerCase().trim();

  return !["draft", "unpublished", "unpublish"].includes(status);
}

function getPlayerResult(match: ApiMatch, playerId: number): string {
  if ((match.status_pertandingan || "").toLowerCase() !== "selesai") {
    return "-";
  }

  const inParticipant1 = getParticipantIds(match.peserta1).includes(playerId);

  const inParticipant2 = getParticipantIds(match.peserta2).includes(playerId);

  if (!inParticipant1 && !inParticipant2) return "-";

  const registrationId = inParticipant1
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
  currentMatch: ApiMatch,
  tournaments: Tournament[],
  classes: TournamentClass[],
) {
  const tournamentId = getTournamentId(currentMatch);
  const classId = getClassId(currentMatch);

  const playerMatches = matches.filter((match) => {
    return (
      isPlayerInMatch(match, playerId) &&
      getTournamentId(match) === tournamentId &&
      getClassId(match) === classId
    );
  });

  if (playerMatches.length === 0) return "-";

  const highestRound = playerMatches.reduce((highest, match) => {
    return getRoundRank(match.babak) > getRoundRank(highest)
      ? match.babak || ""
      : highest;
  }, "");

  return formatRound(highestRound);
}

export function TournamentHistory({ player }: TournamentHistoryProps) {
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

        const [matchResponse, tournamentResponse, classResponse] =
          await Promise.all([
            fetch(`${API_URL}/pertandingan`, {
              cache: "no-store",
            }),
            fetch(`${API_URL}/turnamen`, {
              cache: "no-store",
            }),
            fetch(`${API_URL}/kelas-turnamen`, {
              cache: "no-store",
            }),
          ]);

        if (!matchResponse.ok) {
          throw new Error("Gagal mengambil data pertandingan");
        }

        const [matchResult, tournamentResult, classResult] = await Promise.all([
          matchResponse.json(),
          tournamentResponse.ok
            ? tournamentResponse.json()
            : Promise.resolve({ data: [] }),
          classResponse.ok
            ? classResponse.json()
            : Promise.resolve({ data: [] }),
        ]);

        const matches = getArray<ApiMatch>(matchResult);
        const tournaments = getArray<Tournament>(tournamentResult);
        const classes = getArray<TournamentClass>(classResult);

        const playerId = Number(player.id);

        const playerMatches = matches.filter((match) => {
          return (
            isPlayerInMatch(match, playerId) &&
            isPublished(match) &&
            Boolean(getTournament(match, tournaments, classes))
          );
        });

        const mappedHistory: HistoryItem[] = playerMatches.map((match) => {
          const tournament = getTournament(match, tournaments, classes);

          const tournamentName =
            tournament?.nama || tournament?.nama_turnamen || "Turnamen";

          const date = formatDate(
            tournament?.tanggal_mulai,
            tournament?.tanggal_berakhir,
            match.tanggal_pertandingan,
          );

          const dateSource =
            tournament?.tanggal_mulai || match.tanggal_pertandingan;

          const parsedDate = dateSource ? new Date(dateSource) : null;

          return {
            id: match.id,
            tournament: tournamentName,
            date,
            year:
              parsedDate && !Number.isNaN(parsedDate.getTime())
                ? parsedDate.getFullYear()
                : 0,
            result: getPlayerResult(match, playerId),
            position: getPlayerPosition(
              playerMatches,
              playerId,
              match,
              tournaments,
              classes,
            ),
            babak: match.babak || "-",
          };
        });

        // Hilangkan duplikat pertandingan.
        const uniqueHistory = Array.from(
          new Map(mappedHistory.map((item) => [item.id, item])).values(),
        );

        uniqueHistory.sort((a, b) => b.id - a.id);

        if (isMounted) {
          setHistory(uniqueHistory);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Terjadi kesalahan saat mengambil riwayat",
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

      const matchYear = year === "semua" || item.year === Number(year);

      return matchSearch && matchYear;
    });
  }, [history, search, year]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredHistory.length / HISTORY_PAGE_SIZE),
  );

  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * HISTORY_PAGE_SIZE;

  const currentHistory = filteredHistory.slice(
    startIndex,
    startIndex + HISTORY_PAGE_SIZE,
  );

  const years = Array.from(
    new Set(history.map((item) => item.year).filter(Boolean)),
  ).sort((a, b) => b - a);

  return (
    <section className="mt-12">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="text-2xl font-bold text-[#263D50]">
          TOURNAMENT HISTORY
        </h2>

        <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
          <div className="w-full sm:w-[360px]">
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Cari Turnamen..."
            />
          </div>

          <div className="relative w-full sm:w-[145px]">
            <select value={year}
              onChange={(e) => {
                setYear(e.target.value);
                setPage(1);
              }}
              className="h-11 w-full appearance-none rounded-full border border-[#E1E5E8] bg-white px-4 pr-10 text-sm text-[#263D50] outline-none transition hover:border-[#B9C1C7] focus:border-[#914747] focus:ring-2 focus:ring-[#914747]/10"
            >
              <option value="semua">Semua Tahun</option>
              {years.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <ChevronDown size={17} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#263D50]"/>
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl bg-white p-7 shadow-[0_2px_10px_rgba(0,0,0,0.15)]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-[#8795A1] text-left text-sm text-[#263D50]">
                <th className="px-4 py-3 font-medium">TURNAMEN</th>
                <th className="px-4 py-3 font-medium">TANGGAL</th>
                <th className="px-4 py-3 font-medium">HASIL</th>
                <th className="px-4 py-3 font-medium">POSISI AKHIR</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-sm text-[#9BA3AA]">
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
                  <tr key={item.id} className="border-b border-gray-200 text-sm text-[#263D50]">
                    <td className="px-4 py-3 font-semibold">{item.tournament}</td>
                    <td className="px-4 py-3 font-semibold">{item.date}</td>
                    <td className={`px-4 py-3 font-semibold ${
                        item.result === "Menang"
                          ? "text-[#186049]"
                          : item.result === "Kalah"
                            ? "text-[#BC0202]"
                            : "text-[#9BA3AA]"
                      }`}
                    >
                      {item.result}
                    </td>
                    <td className="px-4 py-3 font-semibold">{item.position}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-sm text-[#9BA3AA]">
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

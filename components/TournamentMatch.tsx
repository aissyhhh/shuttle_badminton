
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { SlidersHorizontal, Loader2, CalendarDays } from "lucide-react";
import { SearchInput } from "./SearchInput";
import { TournamentPodium } from "./TournamentPodium";

interface TournamentMatchProps {
  tournamentId: string;
  status: string;
}

interface Peserta {
  id: number;
  pendaftaran_id: number;
  nama_lengkap?: string;
  nama_panggilan?: string;
  urutan_pemain?: number;
}

interface GamePertandingan {
  id: number;
  nomor_game: number;
  skor_peserta1: number;
  skor_peserta2: number;
}

interface KelasTurnamen {
  id: number;
  sektor: string;
  kategori_usia: string;
  turnamen_id: number;
}

interface Pertandingan {
  id: number;
  babak: string;
  nomor_pertandingan: number;
  tanggal_pertandingan: string | null;
  waktu_pertandingan: string | null;
  status_pertandingan: string;
  status_publikasi: string;
  peserta1_pendaftaran_id: number | null;
  peserta2_pendaftaran_id: number | null;
  pemenang_pendaftaran_id: number | null;
  kelas_turnamen_id: KelasTurnamen | number;
  lapangan_id: {
    id: number;
    nama_lapangan: string;
  } | null;
  peserta1: Peserta[];
  peserta2: Peserta[];
  game_pertandingan: GamePertandingan[];
}

interface MatchData {
  id: number;
  player1: string;
  player2: string;
  score1: number;
  score2: number;
  winnerId: number | null;
  player1Id: number | null;
  player2Id: number | null;
  category: string;
  round: string;
  court: string;
  date: string;
  time: string;
  status: string;
  games: GamePertandingan[];
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337";

const getPlayerName = (players: Peserta[]) => {
  if (!players?.length) return "Menunggu pemain";

  return players
    .sort(
      (a, b) =>
        (a.urutan_pemain ?? 0) - (b.urutan_pemain ?? 0),
    )
    .map(
      (player) =>
        player.nama_panggilan ||
        player.nama_lengkap ||
        "Pemain",
    )
    .join(" / ");
};

const getRoundLabel = (round: string) => {
  const labels: Record<string, string> = {
    "Round of 64": "R64",
    "Round of 32": "R32",
    "Round of 16": "R16",
    "Quarter Final": "QUARTER FINAL",
    Semifinal: "SEMI FINAL",
    Final: "FINAL",
  };

  return labels[round] || round;
};

const getGameWins = (
  games: GamePertandingan[],
) => {
  let score1 = 0;
  let score2 = 0;

  games.forEach((game) => {
    const highest = Math.max(
      game.skor_peserta1,
      game.skor_peserta2,
    );

    const difference = Math.abs(
      game.skor_peserta1 - game.skor_peserta2,
    );

    if (
      highest >= 21 &&
      (highest === 30 || difference >= 2)
    ) {
      if (game.skor_peserta1 > game.skor_peserta2) {
        score1++;
      } else {
        score2++;
      }
    }
  });

  return { score1, score2 };
};

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTab = (date: string) => {
  return new Date(date)
    .toLocaleDateString("en-US", {
      day: "2-digit",
      month: "short",
    })
    .toUpperCase();
};

export function TournamentMatch({
  tournamentId,
}: TournamentMatchProps) {
  const [matches, setMatches] = useState<MatchData[]>([]);
  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedCourts, setSelectedCourts] = useState<string[]>([]);
  const [showFilter, setShowFilter] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchMatches = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      // Ambil seluruh kelas milik turnamen
      const kelasResponse = await fetch(
        `${API_URL}/turnamen/${tournamentId}/kelas-turnamen`,
        { cache: "no-store" },
      );

      if (!kelasResponse.ok) {
        throw new Error("Gagal mengambil kelas turnamen");
      }

      const kelasResult = await kelasResponse.json();

      const kelasList: KelasTurnamen[] =
        Array.isArray(kelasResult)
          ? kelasResult
          : kelasResult.data || [];

      if (!kelasList.length) {
        setMatches([]);
        return;
      }

      // Ambil pertandingan untuk setiap kelas
      const responses = await Promise.all(
        kelasList.map(async (kelas) => {
          const response = await fetch(
            `${API_URL}/pertandingan?kelas_turnamen_id=${kelas.id}`,
            { cache: "no-store" },
          );

          if (!response.ok) {
            throw new Error(
              `Gagal mengambil pertandingan kelas ${kelas.id}`,
            );
          }

          const result = await response.json();

          return {
            kelas,
            pertandingan: result.data || [],
          };
        }),
      );

      const mappedMatches: MatchData[] = responses.flatMap(
        ({ kelas, pertandingan }) =>
          (pertandingan as Pertandingan[])
            // Hanya tampilkan pertandingan yang sudah dipublikasikan
            .filter(
              (item) =>
                item.status_publikasi === "published",
            )
            .map((item) => {
              const games = [
                ...(item.game_pertandingan || []),
              ].sort(
                (a, b) => a.nomor_game - b.nomor_game,
              );

              const gameWins = getGameWins(games);

              return {
                id: item.id,
                player1: getPlayerName(item.peserta1 || []),
                player2: getPlayerName(item.peserta2 || []),
                score1: gameWins.score1,
                score2: gameWins.score2,
                winnerId: item.pemenang_pendaftaran_id,
                player1Id: item.peserta1_pendaftaran_id,
                player2Id: item.peserta2_pendaftaran_id,
                category: `${kelas.sektor} • ${kelas.kategori_usia}`,
                round: getRoundLabel(item.babak),
                court:
                  item.lapangan_id?.nama_lapangan ||
                  "Belum ditentukan",
                date: item.tanggal_pertandingan || "",
                time: item.waktu_pertandingan || "",
                status: item.status_pertandingan,
                games,
              };
            }),
      );

      mappedMatches.sort((a, b) => {
        const dateA = a.date
          ? new Date(a.date).getTime()
          : 0;
        const dateB = b.date
          ? new Date(b.date).getTime()
          : 0;

        return dateA - dateB;
      });

      setMatches(mappedMatches);
    } catch (err) {
      console.error("FETCH MATCH ERROR:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil pertandingan",
      );
    } finally {
      setLoading(false);
    }
  }, [tournamentId]);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  // Daftar tanggal pertandingan dari backend
  const dates = useMemo(() => {
    const uniqueDates = Array.from(
      new Set(
        matches
          .filter((match) => match.date)
          .map((match) => match.date),
      ),
    );

    return uniqueDates;
  }, [matches]);

  // Daftar lapangan dari backend
  const courtOptions = useMemo(() => {
    return Array.from(
      new Set(matches.map((match) => match.court)),
    );
  }, [matches]);

  // Atur tanggal dan lapangan default
  useEffect(() => {
    if (dates.length && !selectedDate) {
      setSelectedDate(dates[0]);
    }
  }, [dates, selectedDate]);

  useEffect(() => {
    setSelectedCourts(courtOptions);
  }, [courtOptions]);

  const filteredMatches = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return matches.filter((match) => {
      const matchesDate =
        selectedDate === "PODIUM" ||
        match.date === selectedDate;

      const matchesSearch =
        match.player1.toLowerCase().includes(keyword) ||
        match.player2.toLowerCase().includes(keyword) ||
        match.category.toLowerCase().includes(keyword) ||
        match.round.toLowerCase().includes(keyword);

      const matchesCourt =
        selectedCourts.includes(match.court);

      return (
        matchesDate &&
        matchesSearch &&
        matchesCourt
      );
    });
  }, [matches, selectedDate, search, selectedCourts]);

  const toggleCourt = (court: string) => {
    setSelectedCourts((current) =>
      current.includes(court)
        ? current.filter((item) => item !== court)
        : [...current, court],
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-[#596B75]">
          <Loader2 className="animate-spin" size={20} />
          Memuat pertandingan...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-8 rounded-xl border border-[#D9DDE0] bg-[#F7F8F8] px-5 py-10 text-center">
        <p className="text-sm font-semibold text-[#394B55]">
          Gagal memuat pertandingan
        </p>
        <p className="mt-2 text-xs text-[#77838D]">
          {error}
        </p>
        <button
          onClick={fetchMatches}
          className="mt-4 rounded-md bg-[#394B55] px-5 py-2 text-xs font-semibold text-white"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <section>
      {/* Tanggal pertandingan */}
      <div className="mt-7 border-b border-[#D9DDE0]">
        <div className="flex gap-8 overflow-x-auto">
          {dates.map((date) => (
            <button
              key={date}
              type="button"
              onClick={() => setSelectedDate(date)}
              className={`whitespace-nowrap pb-3 text-[10px] font-semibold ${
                selectedDate === date
                  ? "border-b-2 border-[#526875] text-[#394B55]"
                  : "text-[#77838D] hover:text-[#394B55]"
              }`}
            >
              {formatDateTab(date)}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setSelectedDate("PODIUM")}
            className={`whitespace-nowrap pb-3 text-[10px] font-semibold ${
              selectedDate === "PODIUM"
                ? "border-b-2 border-[#526875] text-[#394B55]"
                : "text-[#77838D] hover:text-[#394B55]"
            }`}
          >
            PODIUM
          </button>
        </div>
      </div>

      {selectedDate === "PODIUM" ? (
        <TournamentPodium tournamentId={tournamentId} />
      ) : (
        <>
          {/* Header dan filter */}
          <div className="mt-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-[#394B55]">
                MATCH SCHEDULE
              </h2>

              <p className="mt-2 flex items-center gap-2 text-xs text-[#77838D]">
                <CalendarDays size={14} />
                {selectedDate
                  ? formatDate(selectedDate)
                  : "Belum ada jadwal"}
              </p>
            </div>

            <div className="relative flex items-center gap-3">
              <div className="w-64">
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Cari pemain..."
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  setShowFilter((current) => !current)
                }
                className="flex h-10 items-center gap-2 rounded-md bg-[#394B55] px-4 text-xs font-semibold text-white transition hover:bg-[#293941]"
              >
                <SlidersHorizontal size={15} />
                Filter
              </button>

              {showFilter && (
                <div className="absolute right-0 top-12 z-50 w-64 rounded-xl border border-[#D9DDE0] bg-white p-5 shadow-lg">
                  <h3 className="text-sm font-bold text-[#394B55]">
                    Filter Lapangan
                  </h3>

                  <p className="mt-1 text-xs text-[#77838D]">
                    Pilih lapangan yang ingin ditampilkan.
                  </p>

                  <div className="mt-4 space-y-3">
                    {courtOptions.map((court) => (
                      <label
                        key={court}
                        className="flex cursor-pointer items-center gap-3 text-sm text-[#52616D]"
                      >
                        <input
                          type="checkbox"
                          checked={selectedCourts.includes(court)}
                          onChange={() => toggleCourt(court)}
                          className="h-4 w-4 accent-[#526875]"
                        />
                        {court}
                      </label>
                    ))}
                  </div>

                  <div className="mt-5 flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCourts(courtOptions)
                      }
                      className="flex-1 rounded-md border border-[#D9DDE0] py-2 text-xs font-semibold text-[#52616D]"
                    >
                      Reset
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowFilter(false)}
                      className="flex-1 rounded-md bg-[#394B55] py-2 text-xs font-semibold text-white"
                    >
                      Selesai
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Daftar pertandingan */}
          {filteredMatches.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-[#C8D0D6] bg-white py-16 text-center">
              <p className="text-sm font-semibold text-[#394B55]">
                Tidak ada pertandingan.
              </p>
              <p className="mt-2 text-xs text-[#9BA3AA]">
                Belum ada pertandingan yang dipublikasikan
                pada tanggal ini.
              </p>
            </div>
          ) : (
            <div className="mt-8 overflow-x-auto pb-4">
              <div className="flex min-w-max items-start gap-5">
                {courtOptions
                  .filter((court) =>
                    selectedCourts.includes(court),
                  )
                  .map((court) => {
                    const courtMatches =
                      filteredMatches.filter(
                        (match) => match.court === court,
                      );

                    return (
                      <div
                        key={court}
                        className="w-[320px] shrink-0 md:w-[360px]"
                      >
                        <div className="mb-4 rounded-lg border border-[#D9DDE0] bg-[#F1F3F4] px-4 py-3">
                          <h3 className="text-sm font-bold text-[#394B55]">
                            {court}
                          </h3>

                          <p className="mt-1 text-xs text-[#77838D]">
                            {courtMatches.length} pertandingan
                          </p>
                        </div>

                        <div className="space-y-4">
                          {courtMatches.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-[#D9DDE0] px-4 py-8 text-center">
                              <p className="text-xs text-[#9BA3AA]">
                                Belum ada pertandingan.
                              </p>
                            </div>
                          ) : (
                            courtMatches.map((match) => (
                              <MatchCard
                                key={match.id}
                                match={match}
                              />
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function MatchCard({ match }: { match: MatchData }) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#35434B] bg-[#26343B] shadow-sm">
      <div className="flex h-11 items-center justify-between bg-[#303F47] px-4">
        <span className="rounded-md bg-[#DCE2E3] px-3 py-1 text-[10px] font-bold text-[#394B55]">
          MATCH {match.id}
        </span>

        <span className="text-[10px] font-semibold text-white">
          {match.round}
        </span>
      </div>

      <div className="px-4 py-3">
        <PlayerMatchRow
          name={match.player1}
          score={match.score1}
          winner={
            !!match.winnerId &&
            match.winnerId === match.player1Id
          }
        />

        <PlayerMatchRow
          name={match.player2}
          score={match.score2}
          winner={
            !!match.winnerId &&
            match.winnerId === match.player2Id
          }
        />
      </div>

      <div className="border-t border-[#3B4A51] bg-[#202C32] px-4 py-3">
        <p className="text-[10px] font-semibold text-[#DCE2E3]">
          {match.category}
        </p>

        <div className="mt-2 flex items-center justify-between text-[10px] text-[#AAB5BA]">
          <span>
            {match.time || "Waktu belum ditentukan"}
          </span>

          <span>
            {match.status === "selesai"
              ? "Selesai"
              : match.status === "berlangsung"
                ? "Berlangsung"
                : "Belum dimulai"}
          </span>
        </div>

        {match.games.length > 0 && (
          <div className="mt-3 flex gap-2 border-t border-[#3B4A51] pt-3">
            {match.games.map((game) => (
              <div
                key={game.id}
                className="flex-1 rounded-md bg-[#303F47] px-2 py-2 text-center"
              >
                <p className="text-[9px] text-[#AAB5BA]">
                  Game {game.nomor_game}
                </p>
                <p className="mt-1 text-xs font-bold text-white">
                  {game.skor_peserta1} - {game.skor_peserta2}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PlayerMatchRow({
  name,
  score,
  winner = false,
}: {
  name: string;
  score: number;
  winner?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="h-5 w-7 shrink-0 overflow-hidden rounded-sm">
        <div className="h-1/2 bg-red-700" />
        <div className="h-1/2 bg-white" />
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-xs font-semibold ${
            winner ? "text-white" : "text-[#B6C0C5]"
          }`}
        >
          {name}
        </p>
      </div>

      <span
        className={`w-8 text-center text-sm font-bold ${
          winner ? "text-[#DCE2E3]" : "text-[#AAB5BA]"
        }`}
      >
        {score}
      </span>
    </div>
  );
}

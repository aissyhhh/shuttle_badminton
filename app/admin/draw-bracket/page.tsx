"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  GitBranch,
  Search,
  Users,
  Medal,
  Trophy,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Save,
  Eye,
} from "lucide-react";

import { AdminSidebar } from "@/components/admin/AdminSidebar";
import TournamentBracket, {
  type Participant,
  type DrawMatch,
  type DrawRound,
} from "@/components/admin/draw/TournamentBracket";

import { getTournaments, type TurnamenApi } from "@/lib/tournamentsApi";
import { apiFetch } from "@/lib/api";

const PAGE_SIZE = 10;

const sectors = [
  "Tunggal Putra",
  "Tunggal Putri",
  "Ganda Putra",
  "Ganda Putri",
  "Ganda Campuran",
];

type DrawStatus = "draft" | "published" | "";

function normalize(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function getResponseArray(result: any): any[] {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.data?.data)) return result.data.data;
  if (Array.isArray(result?.peserta)) return result.peserta;
  if (Array.isArray(result?.data?.peserta)) return result.data.peserta;
  return [];
}

async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  return apiFetch<T>(path, {
    ...options,
    cache: "no-store",
  });
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function getRoundName(size: number): string {
  if (size === 2) return "FINAL";
  if (size === 4) return "SEMIFINAL";
  if (size === 8) return "QUARTERFINAL";

  return `ROUND OF ${size}`;
}

function getNextPowerOfTwo(value: number): number {
  let result = 2;

  while (result < value) {
    result *= 2;
  }

  return result;
}

function createMatch(
  id: string,
  player1: Participant | null = null,
  player2: Participant | null = null,
): DrawMatch {
  return {
    id,
    player1,
    player2,
    winner: null,
  };
}

function createBracket(
  participants: Participant[],
  randomize = false,
): DrawRound[] {
  if (participants.length < 2) return [];

  const orderedParticipants = randomize
    ? shuffle(participants)
    : [...participants];

  const bracketSize = getNextPowerOfTwo(orderedParticipants.length);
  const matchCount = bracketSize / 2;
  const contestedMatches = orderedParticipants.length - matchCount;

  const firstRound: DrawMatch[] = [];
  let playerIndex = 0;

  for (let i = 0; i < matchCount; i++) {
    let player1: Participant | null = null;
    let player2: Participant | null = null;

    if (i < contestedMatches) {
      player1 = orderedParticipants[playerIndex++] ?? null;
      player2 = orderedParticipants[playerIndex++] ?? null;
    } else {
      player1 = orderedParticipants[playerIndex++] ?? null;
    }

    firstRound.push(createMatch(`round-0-match-${i}`, player1, player2));

    if (player1 && !player2) {
      firstRound[i].winner = player1;
    }
  }

  const rounds: DrawRound[] = [
    {
      name: getRoundName(bracketSize),
      matches: firstRound,
    },
  ];

  let previousMatchCount = matchCount;
  let roundNumber = 1;

  while (previousMatchCount > 1) {
    const nextMatchCount = previousMatchCount / 2;
    const nextRoundSize = nextMatchCount * 2;

    rounds.push({
      name: getRoundName(nextRoundSize),
      matches: Array.from({ length: nextMatchCount }, (_, index) =>
        createMatch(`round-${roundNumber}-match-${index}`),
      ),
    });

    previousMatchCount = nextMatchCount;
    roundNumber++;
  }

  for (let i = 0; i < firstRound.length; i++) {
    const winner = firstRound[i].winner;

    if (!winner || !rounds[1]) continue;

    const nextMatch = rounds[1].matches[Math.floor(i / 2)];

    if (i % 2 === 0) {
      nextMatch.player1 = winner;
    } else {
      nextMatch.player2 = winner;
    }
  }

  return rounds;
}

function formatDate(date: string): string {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function AdminDrawBracketPage() {
  const [tournaments, setTournaments] = useState<TurnamenApi[]>([]);
  const [selectedTournament, setSelectedTournament] = useState("");
  const [selectedSector, setSelectedSector] = useState("");
  const [selectedAge, setSelectedAge] = useState("");

  const [participants, setParticipants] = useState<Participant[]>([]);
  const [bracketParticipants, setBracketParticipants] = useState<Participant[]>(
    [],
  );
  const [rounds, setRounds] = useState<DrawRound[]>([]);

  const [drawId, setDrawId] = useState<number | string | null>(null);
  const [drawStatus, setDrawStatus] = useState<DrawStatus>("");

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [loadingTournaments, setLoadingTournaments] = useState(true);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const currentTournament = tournaments.find(
    (item) => String(item.id) === selectedTournament,
  );

  const selectedKelas = currentTournament?.kelas_turnamen?.find(
    (item) =>
      normalize(item.sektor) === normalize(selectedSector) &&
      normalize(item.kategori_usia) === normalize(selectedAge),
  );

  const ageOptions = useMemo(() => {
    if (!currentTournament || !selectedSector) return [];

    const ages = currentTournament.kelas_turnamen
      .filter((item) => normalize(item.sektor) === normalize(selectedSector))
      .map((item) => item.kategori_usia)
      .filter(Boolean);

    return [...new Set(ages)].sort((a, b) => {
      const numberA = Number(a.match(/\d+/)?.[0] ?? 0);
      const numberB = Number(b.match(/\d+/)?.[0] ?? 0);

      return numberA - numberB || a.localeCompare(b);
    });
  }, [currentTournament, selectedSector]);

  // Ambil daftar turnamen.
  useEffect(() => {
    async function loadTournaments() {
      try {
        setLoadingTournaments(true);
        setError("");

        const data = await getTournaments();
        setTournaments(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal mengambil data turnamen.",
        );
      } finally {
        setLoadingTournaments(false);
      }
    }

    loadTournaments();
  }, []);

  // Atur kategori usia berdasarkan sektor.
  useEffect(() => {
    setSelectedAge(ageOptions[0] || "");
  }, [ageOptions]);

  // Ambil peserta dan draw tersimpan.
  const loadParticipants = useCallback(async () => {
    if (
      !selectedTournament ||
      !selectedSector ||
      !selectedAge ||
      !selectedKelas
    ) {
      setParticipants([]);
      setBracketParticipants([]);
      setRounds([]);
      setDrawId(null);
      setDrawStatus("");
      return;
    }

    try {
      setLoadingParticipants(true);
      setError("");
      setSuccess("");

      const participantPath = `/turnamen/${selectedTournament}/peserta`;

      console.log("MEMUAT PESERTA:", {
        url: participantPath,
        tournamentId: selectedTournament,
        sektor: selectedSector,
        kategoriUsia: selectedAge,
        kelasId: selectedKelas.id,
      });

      // REQUEST PESERTA
      const result = await apiRequest(participantPath, {
        method: "GET",
      });

      console.log("RESPONSE PESERTA:", result);

      const rawData = getResponseArray(result);

      const data: Participant[] = rawData
        .filter((player: any) => player && player.id != null)
        .map((player: any) => ({
          ...player,
          nama:
            player.nama_tampil ??
            player.nama ??
            player.nama_pemain ??
            player.nama_lengkap ??
            player.peserta?.nama ??
            player.user?.nama ??
            "Nama tidak tersedia",

          pendaftaran_id: player.pendaftaran_id ?? player.id,

          sektor: String(
            player.sektor ??
              player.kelas_turnamen_id?.sektor ??
              player.kelas_turnamen?.sektor ??
              "",
          ).trim(),

          kategori_usia: String(
            player.kategori_usia ??
              player.kelas_turnamen_id?.kategori_usia ??
              player.kelas_turnamen?.kategori_usia ??
              "",
          ).trim(),

          rank: player.rank ?? 0,
          point: player.point ?? 0,
        }));

      const filtered = data.filter(
        (player: any) =>
          normalize(player.sektor) === normalize(selectedSector) &&
          normalize(player.kategori_usia) === normalize(selectedAge),
      );

      setParticipants(filtered);
      setBracketParticipants([]);
      setRounds([]);
      setDrawId(null);
      setDrawStatus("");
      setSearch("");
      setPage(1);

      // REQUEST DRAW TERSIMPAN.
      // Jika belum ada draw, peserta tetap ditampilkan.
      try {
        const drawPath = `/draw/${selectedKelas.id}`;

        console.log("MEMUAT DRAW:", drawPath);

        const drawResult = await apiFetch(drawPath, {
          method: "GET",
          cache: "no-store",
        });

        if (drawResult?.message === "Draw belum tersedia") {
          console.log("Belum ada draw. Siap membuat draw baru.");

          setDrawId(null);
          setDrawStatus("");
          setBracketParticipants([]);
          setRounds([]);

          return;
        }

        const savedDraw =
          drawResult?.data?.data ?? drawResult?.data ?? drawResult;

        if (!savedDraw || !savedDraw.id) {
          console.log("Belum ada draw tersimpan.");
          return;
        }

        setDrawId(savedDraw.id);
        setDrawStatus(savedDraw.status ?? "draft");

        const savedParticipants = Array.isArray(savedDraw.peserta)
          ? savedDraw.peserta
          : [];

        const restoredParticipants: Participant[] = savedParticipants.map(
          (saved: any) => {
            const currentParticipant = filtered.find(
              (player: any) =>
                String(player.pendaftaran_id) === String(saved.pendaftaran_id),
            );

            return (
              currentParticipant ??
              ({
                ...saved,
                id: saved.pendaftaran_id,
                pendaftaran_id: saved.pendaftaran_id,
                nama: saved.nama_tampil ?? saved.nama ?? "Nama tidak tersedia",
                sektor: saved.sektor ?? selectedSector,
                kategori_usia: saved.kategori_usia ?? selectedAge,
                rank: saved.rank ?? 0,
                point: saved.point ?? 0,
              } as Participant)
            );
          },
        );

        setBracketParticipants(restoredParticipants);
        setRounds(createBracket(restoredParticipants));
      } catch (drawError: any) {
        const message = drawError instanceof Error ? drawError.message : "";

        if (message.toLowerCase().includes("draw belum tersedia")) {
          console.log("Belum ada draw. Siap membuat draw baru.");

          setDrawId(null);
          setDrawStatus("");
          setBracketParticipants([]);
          setRounds([]);
        } else {
          console.error("Gagal mengambil draw tersimpan:", drawError);
        }
      }
    } catch (err) {
      console.error("ERROR LOAD PESERTA:", err);

      setParticipants([]);
      setBracketParticipants([]);
      setRounds([]);

      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil peserta.",
      );
    } finally {
      setLoadingParticipants(false);
    }
  }, [selectedTournament, selectedSector, selectedAge, selectedKelas]);

  useEffect(() => {
    loadParticipants();
  }, [loadParticipants]);

  // Pencarian peserta.
  const filteredParticipants = useMemo(() => {
    const keyword = normalize(search);

    return participants.filter((participant) =>
      normalize(participant.nama).includes(keyword),
    );
  }, [participants, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredParticipants.length / PAGE_SIZE),
  );

  const currentPage = Math.min(page, totalPages);

  const displayedParticipants = filteredParticipants.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  // Generate bracket.
  const handleGenerateDraw = () => {
    if (participants.length < 2 || drawStatus === "published") {
      return;
    }

    const shuffled = shuffle(participants);

    setBracketParticipants(shuffled);
    setRounds(createBracket(shuffled));
    setDrawId(null);
    setDrawStatus("");
    setSuccess("");
    setError("");
  };

  // Simpan draw ke database.
  const handleSaveDraw = async () => {
    if (!selectedKelas?.id || bracketParticipants.length < 2) {
      setError("Generate draw terlebih dahulu.");
      return;
    }

    if (drawStatus === "published") {
      setError("Draw sudah dipublikasikan dan tidak dapat diubah.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const peserta = bracketParticipants.map((player: any) => {
        if (!player.pendaftaran_id) {
          throw new Error(
            `ID pendaftaran peserta ${player.nama} tidak ditemukan.`,
          );
        }

        return {
          pendaftaran_id: player.pendaftaran_id,
          nama_tampil: player.nama,
          sektor: player.sektor,
          kategori_usia: player.kategori_usia,
          rank: player.rank ?? 0,
          point: player.point ?? 0,
        };
      });

      const result = await apiRequest("/draw", {
        method: "POST",
        body: JSON.stringify({
          kelas_turnamen_id: selectedKelas.id,
          peserta,
        }),
      });

      setDrawId(result?.data?.id ?? null);
      setDrawStatus(result?.data?.status ?? "draft");

      setSuccess(result?.message || "Draw berhasil disimpan.");
    } catch (err) {
      console.error("ERROR SAVE DRAW:", err);

      setError(err instanceof Error ? err.message : "Gagal menyimpan draw.");
    } finally {
      setSaving(false);
    }
  };

  // Publish draw dan buat pertandingan.
  const handlePublishDraw = async () => {
    if (!drawId) {
      setError("Simpan draw terlebih dahulu sebelum dipublikasikan.");
      return;
    }

    if (drawStatus === "published") {
      setError("Draw ini sudah dipublikasikan.");
      return;
    }

    const confirmed = window.confirm(
      "Publish draw ini? Sistem akan membuat pertandingan di database dan draw tidak bisa diubah lagi.",
    );

    if (!confirmed) return;

    try {
      setPublishing(true);
      setError("");
      setSuccess("");

      const result = await apiRequest(`/draw/${drawId}/status`, {
        method: "PUT",
        body: JSON.stringify({
          status: "published",
        }),
      });

      setDrawStatus("published");

      setSuccess(result?.message || "Draw berhasil dipublikasikan.");
    } catch (err) {
      console.error("ERROR PUBLISH DRAW:", err);

      setError(
        err instanceof Error ? err.message : "Gagal memublikasikan draw.",
      );
    } finally {
      setPublishing(false);
    }
  };

  // Pilih pemenang untuk simulasi bracket.
  const handleSelectWinner = (
    roundIndex: number,
    matchIndex: number,
    player: Participant,
  ) => {
    if (drawStatus === "published") return;

    setRounds((previousRounds) => {
      const updated = previousRounds.map((round) => ({
        ...round,
        matches: round.matches.map((match) => ({
          ...match,
        })),
      }));

      const currentMatch = updated[roundIndex]?.matches[matchIndex];

      if (!currentMatch) return previousRounds;

      currentMatch.winner = player;

      for (let i = roundIndex + 1; i < updated.length; i++) {
        updated[i].matches = updated[i].matches.map((match) => ({
          ...match,
          player1: null,
          player2: null,
          winner: null,
        }));
      }

      if (roundIndex === 0 && updated[1]) {
        updated[0].matches.forEach((match, index) => {
          if (match.player1 && !match.player2) {
            const nextMatch = updated[1].matches[Math.floor(index / 2)];

            if (index % 2 === 0) {
              nextMatch.player1 = match.player1;
            } else {
              nextMatch.player2 = match.player1;
            }
          }
        });
      }

      if (roundIndex < updated.length - 1) {
        const nextMatchIndex = Math.floor(matchIndex / 2);
        const nextMatch = updated[roundIndex + 1].matches[nextMatchIndex];

        if (nextMatch) {
          if (matchIndex % 2 === 0) {
            nextMatch.player1 = player;
          } else {
            nextMatch.player2 = player;
          }
        }
      }

      return updated;
    });
  };

  const handleTournamentChange = (value: string) => {
    setSelectedTournament(value);
    setSelectedSector("");
    setSelectedAge("");
    setParticipants([]);
    setBracketParticipants([]);
    setRounds([]);
    setDrawId(null);
    setDrawStatus("");
    setError("");
    setSuccess("");
  };

  const handleSectorChange = (value: string) => {
    setSelectedSector(value);
    setSelectedAge("");
    setParticipants([]);
    setBracketParticipants([]);
    setRounds([]);
    setDrawId(null);
    setDrawStatus("");
    setError("");
    setSuccess("");
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F5F7F9]">
      <AdminSidebar />

      <main
  className="
    ml-0 min-h-screen w-full min-w-0 overflow-x-hidden
    pt-[76px]
    lg:ml-[260px] lg:w-[calc(100%-260px)] lg:pt-0
    xl:ml-[280px] xl:w-[calc(100%-280px)]
  "
>
  <div className="mx-auto w-full min-w-0 max-w-[1600px] px-4 pb-8 pt-0 sm:px-6 lg:px-8 lg:py-8 xl:px-10">
<div className="mb-6 flex min-w-0 flex-col gap-3 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">            <div className="min-w-0">

              <h1 className="text-[25px] font-bold tracking-tight text-[#243B4D] sm:text-[32px]">
  Draw & Bracket
</h1>

              <p className="mt-1 text-sm text-[#82909D]">
                Atur peserta dan hasil pertandingan setiap babak.
              </p>
            </div>

            {drawStatus === "published" && (
              <span className="flex h-10 shrink-0 items-center gap-2 rounded-lg bg-green-50 px-4 text-xs font-semibold text-green-700">
                <Eye size={15} />
                Sudah Dipublikasikan
              </span>
            )}
          </div>

          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {success}
            </div>
          )}

          {/* PENGATURAN DRAW */}
          <section className="w-full min-w-0 overflow-hidden rounded-xl border border-[#E5E9ED] bg-white">
            <div className="border-b border-[#EDF0F2] px-5 py-4 md:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F8EEEE] text-[#914747]">
                  <GitBranch size={18} />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-[#243B4D]">
                    Pengaturan Draw
                  </h2>
                  <p className="mt-0.5 text-xs text-[#8997A5]">
                    Pilih turnamen dan kategori pertandingan.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-3 md:px-6">
              <div className="min-w-0">
                <label className="mb-2 block text-xs font-semibold text-[#536A7E]">
                  Turnamen
                </label>

                <select
                  value={selectedTournament}
                  onChange={(e) => handleTournamentChange(e.target.value)}
                  className="h-11 w-full rounded-lg border border-[#DDE3E8] bg-white px-3 text-sm text-[#354B5A] outline-none transition focus:border-[#914747]"
                >
                  <option value="">Pilih turnamen</option>

                  {tournaments.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <label className="mb-2 block text-xs font-semibold text-[#536A7E]">
                  Sektor Pertandingan
                </label>

                <select
                  value={selectedSector}
                  onChange={(e) => handleSectorChange(e.target.value)}
                  disabled={!selectedTournament}
                  className="h-11 w-full rounded-lg border border-[#DDE3E8] bg-white px-3 text-sm text-[#354B5A] outline-none transition focus:border-[#914747] disabled:bg-[#F5F7F9] disabled:text-gray-400"
                >
                  <option value="">Pilih sektor</option>

                  {sectors.map((sector) => (
                    <option key={sector} value={sector}>
                      {sector}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <label className="mb-2 block text-xs font-semibold text-[#536A7E]">
                  Kategori Usia
                </label>

                <select
                  value={selectedAge}
                  onChange={(e) => setSelectedAge(e.target.value)}
                  disabled={!selectedSector || ageOptions.length === 0}
                  className="h-11 w-full rounded-lg border border-[#DDE3E8] bg-white px-3 text-sm text-[#354B5A] outline-none transition focus:border-[#914747] disabled:bg-[#F5F7F9] disabled:text-gray-400"
                >
                  <option value="">Pilih kategori usia</option>

                  {ageOptions.map((age) => (
                    <option key={age} value={age}>
                      {age}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {currentTournament && (
              <div className="mx-5 mb-5 rounded-lg bg-[#F7F8FA] p-4 md:mx-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8997A5]">
                      Turnamen dipilih
                    </p>

                    <div className="mt-1 flex min-w-0 items-center gap-2">
                      <Trophy size={15} className="shrink-0 text-[#914747]" />
                      <p className="truncate text-sm font-semibold text-[#243B4D]">
                        {currentTournament.nama}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#64788A]">
                    <CalendarDays size={14} />
                    {formatDate(currentTournament.tanggal_mulai)} –{" "}
                    {formatDate(currentTournament.tanggal_berakhir)}
                  </div>
                </div>

                {selectedSector && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-md bg-[#F3E7E7] px-2.5 py-1 text-[11px] font-medium text-[#914747]">
                      {selectedSector}
                    </span>

                    {selectedAge && (
                      <span className="rounded-md bg-[#EAF0F4] px-2.5 py-1 text-[11px] font-medium text-[#536A7E]">
                        {selectedAge}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          {loadingTournaments && (
            <p className="mt-4 text-sm text-[#8997A5]">
              Memuat daftar turnamen...
            </p>
          )}

          {selectedTournament && selectedSector && selectedAge && (
            <>
              {/* DAFTAR PESERTA */}
              <section className="mt-6 w-full min-w-0 overflow-hidden rounded-xl border border-[#E5E9ED] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF0F2] px-5 py-4 md:px-6">
                  <div>
                    <h2 className="text-sm font-bold text-[#243B4D]">
                      Daftar Peserta
                    </h2>
                    <p className="mt-1 text-xs text-[#8997A5]">
                      Peserta terkonfirmasi pada kategori terpilih.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 rounded-lg bg-[#F3E7E7] px-3 py-2 text-xs font-semibold text-[#914747]">
                    <Users size={15} />
                    {participants.length} Peserta
                  </div>
                </div>

                <div className="p-5 md:px-6">
                 <div className="relative mb-4 w-full sm:max-w-[380px]">
                    <Search
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA7B3]"
                    />

                    <input
                      type="text"
                      placeholder="Cari nama peserta..."
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                      className="h-10 w-full rounded-lg border border-[#DDE3E8] bg-white pl-9 pr-3 text-xs text-[#354B5A] outline-none transition placeholder:text-[#A0ABB5] focus:border-[#914747]"
                    />
                  </div>

                  <div className="w-full overflow-hidden rounded-lg border border-[#E5E9ED]">
                    <div className="grid grid-cols-[minmax(0,1fr)_100px_65px] bg-[#243B4D] px-3 py-3 text-[10px] font-semibold uppercase tracking-wide text-white sm:grid-cols-[minmax(0,1fr)_110px_90px] sm:px-4">
                      <span>Nama Peserta</span>
                      <span>Kategori</span>
                      <span className="text-right">Poin</span>
                    </div>

                    <div className="max-h-[390px] overflow-y-auto">
                      {loadingParticipants ? (
                        <div className="p-8 text-center text-sm text-[#8997A5]">
                          Memuat peserta...
                        </div>
                      ) : displayedParticipants.length === 0 ? (
                        <div className="p-8 text-center text-sm text-[#8997A5]">
                          {search
                            ? "Peserta tidak ditemukan."
                            : "Belum ada peserta pada kategori ini."}
                        </div>
                      ) : (
                        displayedParticipants.map((participant) => (
                          <div
                            key={participant.id}
                            className="grid grid-cols-[minmax(0,1fr)_100px_65px] items-center border-b border-[#EDF0F2] px-3 py-3 last:border-b-0 hover:bg-[#FAFBFC] sm:grid-cols-[minmax(0,1fr)_110px_90px] sm:px-4"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FBEAEC] text-sm font-bold text-[#8E0505]">
                                {participant.nama.charAt(0).toUpperCase()}
                              </div>

                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[#354B5A]">
                                  {participant.nama}
                                </p>

                                <p className="mt-0.5 text-[10px] text-[#9AA7B3]">
                                  Rank #{participant.rank ?? "-"}
                                </p>
                              </div>
                            </div>

                            <span className="w-fit max-w-full truncate rounded-md bg-[#EDF2F6] px-2 py-1 text-[10px] font-medium text-[#536A7E]">
                              {participant.kategori_usia || "-"}
                            </span>

                            <div className="flex items-center justify-end gap-1 text-xs font-semibold text-[#914747]">
                              <Medal size={14} />
                              {participant.point ?? 0}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

<div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">                    <p className="text-[11px] text-[#8997A5]">
                      Menampilkan{" "}
                      {filteredParticipants.length === 0
                        ? 0
                        : (currentPage - 1) * PAGE_SIZE + 1}{" "}
                      –{" "}
                      {Math.min(
                        currentPage * PAGE_SIZE,
                        filteredParticipants.length,
                      )}{" "}
                      dari {filteredParticipants.length} peserta
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={currentPage <= 1}
                        onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                        className="flex h-8 items-center gap-1 rounded-lg border border-[#DDE3E8] px-3 text-[11px] font-medium text-[#536A7E] transition hover:bg-[#F5F7F9] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronLeft size={14} />
                        Sebelumnya
                      </button>

                      <span className="text-[11px] text-[#8997A5]">
                        {currentPage}/{totalPages}
                      </span>

                      <button
                        type="button"
                        disabled={currentPage >= totalPages}
                        onClick={() =>
                          setPage((prev) => Math.min(totalPages, prev + 1))
                        }
                        className="flex h-8 items-center gap-1 rounded-lg border border-[#DDE3E8] px-3 text-[11px] font-medium text-[#536A7E] transition hover:bg-[#F5F7F9] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Berikutnya
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* GENERATE BRACKET */}
              <section className="mt-6 flex w-full min-w-0 flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5E9ED] bg-white px-5 py-4 md:px-6">
                <div>
                  <h2 className="text-sm font-bold text-[#243B4D]">
                    Generate Bracket
                  </h2>

                  <p className="mt-1 text-xs text-[#8997A5]">
                    {participants.length} peserta tersedia untuk dibuatkan draw.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleGenerateDraw}
                  disabled={
                    loadingParticipants ||
                    participants.length < 2 ||
                    drawStatus === "published"
                  }
                  className="flex h-10 items-center gap-2 rounded-lg bg-[#8E0505] px-4 text-xs font-semibold text-white transition hover:bg-[#740404] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RefreshCw size={15} />
                  Generate Draw
                </button>
              </section>

              {participants.length < 2 && !loadingParticipants && (
                <p className="mt-3 text-xs text-[#8997A5]">
                  Minimal dua peserta diperlukan untuk membuat bracket.
                </p>
              )}

              {rounds.length > 0 && (
                <>
                  {/* SIMPAN DAN PUBLISH */}
                  <section className="mt-6 flex w-full min-w-0 flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5E9ED] bg-white px-5 py-4 md:px-6">
                    <div>
                      <h2 className="text-sm font-bold text-[#243B4D]">
                        Simpan dan Publikasikan
                      </h2>

                      <p className="mt-1 text-xs text-[#8997A5]">
                        Status draw:{" "}
                        <span
                          className={
                            drawStatus === "published"
                              ? "font-semibold text-green-700"
                              : "font-semibold text-[#914747]"
                          }
                        >
                          {drawStatus === "published"
                            ? "Published"
                            : drawStatus === "draft"
                              ? "Draft tersimpan"
                              : "Belum disimpan"}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleSaveDraw}
                        disabled={
                          saving || publishing || drawStatus === "published"
                        }
                        className="flex h-10 items-center gap-2 rounded-lg border border-[#DDE3E8] bg-white px-4 text-xs font-semibold text-[#536A7E] transition hover:bg-[#F5F7F9] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Save size={15} />
                        {saving ? "Menyimpan..." : "Simpan Draw"}
                      </button>

                      <button
                        type="button"
                        onClick={handlePublishDraw}
                        disabled={
                          publishing ||
                          saving ||
                          !drawId ||
                          drawStatus === "published"
                        }
                        className="flex h-10 items-center gap-2 rounded-lg bg-[#8E0505] px-4 text-xs font-semibold text-white transition hover:bg-[#740404] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Eye size={15} />
                        {publishing
                          ? "Memublikasikan..."
                          : drawStatus === "published"
                            ? "Sudah Published"
                            : "Publish Draw"}
                      </button>
                    </div>
                  </section>

                  {/* HASIL DRAW */}
                  <section className="mt-6 w-full min-w-0 overflow-hidden rounded-xl border border-[#E5E9ED] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF0F2] px-5 py-4 md:px-6">
                      <div>
                        <h2 className="text-sm font-bold text-[#243B4D]">
                          Hasil Draw
                        </h2>
                        <p className="mt-1 text-xs text-[#8997A5]">
                          {drawStatus === "published"
                            ? "Draw sudah dipublikasikan."
                            : "Pilih pemenang untuk simulasi bracket."}
                        </p>
                      </div>

                      <span className="rounded-md bg-[#F3E7E7] px-3 py-1.5 text-[10px] font-semibold text-[#914747]">
                        {selectedSector} · {selectedAge}
                      </span>
                    </div>

                    <div className="w-full min-w-0 overflow-x-auto p-3 sm:p-4 md:p-6">
                      <div className="w-max min-w-full">
                        <TournamentBracket
                          rounds={rounds}
                          onSelectWinner={handleSelectWinner}
                        />
                      </div>
                    </div>
                  </section>
                </>
              )}
            </>
          )}

          {!selectedTournament && !loadingTournaments && (
            <div className="mt-6 rounded-xl border border-dashed border-[#D8E0E6] bg-white px-5 py-16 text-center">
              <GitBranch size={30} className="mx-auto mb-3 text-[#B5C0C9]" />

              <h3 className="text-sm font-bold text-[#354B5A]">
                Pilih Turnamen
              </h3>

              <p className="mt-1 text-xs text-[#8997A5]">
                Pilih turnamen terlebih dahulu untuk mengelola draw dan bracket.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

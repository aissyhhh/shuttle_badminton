
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  GitBranch,
  Medal,
  RefreshCw,
  Save,
  Search,
  Trophy,
  Users,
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
const REFRESH_TIME = 10000;

const sectors = [
  "Tunggal Putra",
  "Tunggal Putri",
  "Ganda Putra",
  "Ganda Putri",
  "Ganda Campuran",
];

type DrawStatus = "draft" | "published" | "";

type ApiMatch = {
  id: number;
  babak: string;
  nomor_pertandingan: number;
  status_pertandingan: string;
  status_publikasi?: string;
  peserta1_pendaftaran_id: number | null;
  peserta2_pendaftaran_id: number | null;
  pemenang_pendaftaran_id: number | null;
  next_match_id: number | null;
  kelas_turnamen_id: number | { id: number; turnamen_id?: number };
  turnamen?: { id: number };
  peserta1?: any[];
  peserta2?: any[];
};

const normalize = (value: unknown) =>
  String(value ?? "").trim().toLowerCase();

async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  return apiFetch<T>(path, {
    ...options,
    cache: "no-store",
  });
}

function getArray(result: any): any[] {
  if (Array.isArray(result)) return result;

  const candidates = [
    result?.data?.data,
    result?.data?.pertandingan,
    result?.pertandingan,
    result?.data?.peserta,
    result?.peserta,
    result?.data,
  ];

  return candidates.find(Array.isArray) ?? [];
}

function getDrawData(result: any) {
  return result?.data?.data ?? result?.data ?? result;
}

function formatDate(date?: string | null) {
  if (!date) return "-";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "-";

  return value.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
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

function getNextPowerOfTwo(value: number) {
  let size = 2;

  while (size < value) size *= 2;

  return size;
}

function getRoundName(size: number) {
  if (size === 2) return "FINAL";
  if (size === 4) return "SEMIFINAL";
  if (size === 8) return "QUARTERFINAL";

  return `ROUND OF ${size}`;
}

function normalizeRoundName(value: string) {
  const name = normalize(value).replace(/[\s_-]+/g, "");

  if (
    name.includes("semifinal") ||
    name.includes("semifinal")
  ) {
    return "SEMIFINAL";
  }

  if (
    name.includes("quarterfinal") ||
    name.includes("perempatfinal") ||
    name === "8besar"
  ) {
    return "QUARTERFINAL";
  }

  if (
    name.includes("final") &&
    !name.includes("semifinal") &&
    !name.includes("quarterfinal")
  ) {
    return "FINAL";
  }

  const number = name.match(/\d+/)?.[0];

  if (number && (name.includes("roundof") || name.includes("besar"))) {
    return `ROUND OF ${number}`;
  }

  return name.toUpperCase();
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

function createBracket(participants: Participant[]): DrawRound[] {
  if (participants.length < 2) return [];

  const players = shuffle(participants);
  const size = getNextPowerOfTwo(players.length);
  const matchCount = size / 2;
  const contestedMatches = players.length - matchCount;

  let playerIndex = 0;

  const firstRound: DrawMatch[] = Array.from(
    { length: matchCount },
    (_, index) => {
      const player1 = players[playerIndex++] ?? null;

      const player2 =
        index < contestedMatches
          ? players[playerIndex++] ?? null
          : null;

      const match = createMatch(
        `round-0-${index}`,
        player1,
        player2,
      );

      if (player1 && !player2) {
        match.winner = player1;
      }

      return match;
    },
  );

  const rounds: DrawRound[] = [
    {
      name: getRoundName(size),
      matches: firstRound,
    },
  ];

  let count = matchCount;
  let roundIndex = 1;

  while (count > 1) {
    count /= 2;

    rounds.push({
      name: getRoundName(count * 2),
      matches: Array.from({ length: count }, (_, index) =>
        createMatch(`round-${roundIndex}-${index}`),
      ),
    });

    roundIndex++;
  }

  // Masukkan peserta BYE ke babak selanjutnya.
  firstRound.forEach((match, index) => {
    if (!match.winner || !rounds[1]) return;

    const nextMatch = rounds[1].matches[Math.floor(index / 2)];

    if (!nextMatch) return;

    if (index % 2 === 0) {
      nextMatch.player1 = match.winner;
    } else {
      nextMatch.player2 = match.winner;
    }
  });

  return rounds;
}

function getParticipant(
  registrationId: number | null,
  participants: Participant[],
  details: any[] = [],
  sector = "",
  age = "",
): Participant | null {
  if (registrationId == null) return null;

  const existing = participants.find(
    (item) =>
      String(item.pendaftaran_id ?? item.id) ===
      String(registrationId),
  );

  if (existing) return existing;

  const names = details
    .map((item) => item.nama_panggilan || item.nama_lengkap)
    .filter(Boolean);

  if (!names.length) return null;

  return {
    id: Number(registrationId),
    pendaftaran_id: Number(registrationId),
    nama: names.join(" / "),
    sektor: sector,
    kategori_usia: age,
  };
}

function getMatchClassId(match: ApiMatch): number | null {
  if (typeof match.kelas_turnamen_id === "object") {
    return match.kelas_turnamen_id?.id ?? null;
  }

  return match.kelas_turnamen_id ?? null;
}

function getMatchTournamentId(match: ApiMatch): number | null {
  return (
    match.turnamen?.id ??
    (typeof match.kelas_turnamen_id === "object"
      ? match.kelas_turnamen_id?.turnamen_id
      : undefined) ??
    null
  );
}

function filterMatches(
  matches: ApiMatch[],
  classId: number,
  tournamentId: string,
) {
  return matches.filter((match) => {
    const matchClassId = getMatchClassId(match);
    const matchTournamentId = getMatchTournamentId(match);

    return (
      String(matchClassId) === String(classId) &&
      (matchTournamentId == null ||
        String(matchTournamentId) === String(tournamentId))
    );
  });
}

// Sinkronisasi hasil pertandingan dari Live Score.
function syncBracket(
  rounds: DrawRound[],
  matches: ApiMatch[],
  participants: Participant[],
  sector: string,
  age: string,
): DrawRound[] {
  if (!rounds.length) return rounds;

  // Gunakan tipe eksplisit agar TypeScript tidak menyimpulkan
  // player1, player2, dan winner hanya bertipe null.
  const result: DrawRound[] = rounds.map((round) => ({
    ...round,
    matches: (round.matches ?? []).map(
      (match): DrawMatch => ({
        ...match,
        player1: null,
        player2: null,
        winner: null,
      }),
    ),
  }));

  // Masukkan pertandingan berdasarkan babak dan nomor pertandingan.
  matches.forEach((apiMatch) => {
    const roundIndex = result.findIndex(
      (round) =>
        normalizeRoundName(round.name) ===
        normalizeRoundName(apiMatch.babak),
    );

    if (roundIndex === -1) return;

    const matchIndex = Number(apiMatch.nomor_pertandingan) - 1;

    if (matchIndex < 0) return;

    const currentMatch: DrawMatch | undefined =
      result[roundIndex]?.matches[matchIndex];

    if (!currentMatch) return;

    const player1 = getParticipant(
      apiMatch.peserta1_pendaftaran_id,
      participants,
      apiMatch.peserta1,
      sector,
      age,
    );

    const player2 = getParticipant(
      apiMatch.peserta2_pendaftaran_id,
      participants,
      apiMatch.peserta2,
      sector,
      age,
    );

    currentMatch.player1 = player1;
    currentMatch.player2 = player2;

    if (
      normalize(apiMatch.status_pertandingan) === "selesai" &&
      apiMatch.pemenang_pendaftaran_id != null
    ) {
      currentMatch.winner =
        [player1, player2].find(
          (player) =>
            player &&
            String(player.pendaftaran_id ?? player.id) ===
              String(apiMatch.pemenang_pendaftaran_id),
        ) ?? null;
    }
  });

  // Identifikasi peserta yang mendapatkan BYE dari babak sebelumnya.
  for (let i = 0; i < result.length - 1; i++) {
    const currentRound = result[i];
    const nextRound = result[i + 1];

    const currentMatches = matches.filter(
      (match) =>
        normalizeRoundName(match.babak) ===
        normalizeRoundName(currentRound.name),
    );

    const nextMatches = matches.filter(
      (match) =>
        normalizeRoundName(match.babak) ===
        normalizeRoundName(nextRound.name),
    );

    const participantsInCurrentRound = new Set<string>();

    currentMatches.forEach((match) => {
      if (match.peserta1_pendaftaran_id != null) {
        participantsInCurrentRound.add(
          String(match.peserta1_pendaftaran_id),
        );
      }

      if (match.peserta2_pendaftaran_id != null) {
        participantsInCurrentRound.add(
          String(match.peserta2_pendaftaran_id),
        );
      }
    });

    const byeIds = new Set<string>();

    nextMatches.forEach((match) => {
      [
        match.peserta1_pendaftaran_id,
        match.peserta2_pendaftaran_id,
      ].forEach((id) => {
        if (id == null) return;

        const value = String(id);

        if (!participantsInCurrentRound.has(value)) {
          byeIds.add(value);
        }
      });
    });

    byeIds.forEach((id) => {
      const player = getParticipant(
        Number(id),
        participants,
        [],
        sector,
        age,
      );

      if (!player) return;

      const alreadyExists = currentRound.matches.some(
        (match) =>
          String(match.player1?.pendaftaran_id ?? match.player1?.id) === id ||
          String(match.player2?.pendaftaran_id ?? match.player2?.id) === id,
      );

      if (alreadyExists) return;

      const emptyMatch = currentRound.matches.find(
        (match) => !match.player1 && !match.player2,
      );

      if (!emptyMatch) return;

      emptyMatch.player1 = player;
      emptyMatch.winner = player;
    });
  }

  return result;
}

export default function AdminDrawBracketPage() {
  const [tournaments, setTournaments] = useState<TurnamenApi[]>([]);
  const [selectedTournament, setSelectedTournament] = useState("");
  const [selectedSector, setSelectedSector] = useState("");
  const [selectedAge, setSelectedAge] = useState("");

  const [participants, setParticipants] = useState<Participant[]>([]);
  const [bracketParticipants, setBracketParticipants] = useState<Participant[]>([]);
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
      .filter(
        (item) =>
          normalize(item.sektor) === normalize(selectedSector),
      )
      .map((item) => item.kategori_usia)
      .filter(Boolean);

    return [...new Set(ages)].sort((a, b) => {
      const first = Number(a.match(/\d+/)?.[0] ?? 0);
      const second = Number(b.match(/\d+/)?.[0] ?? 0);

      return first - second || a.localeCompare(b);
    });
  }, [currentTournament, selectedSector]);

  // Ambil daftar turnamen.
  useEffect(() => {
    getTournaments()
      .then(setTournaments)
      .catch((err) => {
        setError(
          err instanceof Error
            ? err.message
            : "Gagal mengambil turnamen.",
        );
      })
      .finally(() => setLoadingTournaments(false));
  }, []);

  useEffect(() => {
    setSelectedAge(ageOptions[0] || "");
  }, [ageOptions]);

  // Ambil pertandingan terbaru dari Live Score.
  const loadLiveMatches = useCallback(async () => {
    if (!selectedTournament || !selectedKelas?.id) return;

    try {
      const response = await apiRequest("/pertandingan");
      const allMatches = getArray(response) as ApiMatch[];

      const filteredMatches = filterMatches(
        allMatches,
        selectedKelas.id,
        selectedTournament,
      );

      setRounds((previous) =>
        syncBracket(
          previous,
          filteredMatches,
          bracketParticipants.length
            ? bracketParticipants
            : participants,
          selectedSector,
          selectedAge,
        ),
      );
    } catch (err) {
      console.error("Gagal memperbarui pertandingan:", err);
    }
  }, [
    selectedTournament,
    selectedKelas,
    bracketParticipants,
    participants,
    selectedSector,
    selectedAge,
  ]);

  // Perbarui hasil otomatis setiap 10 detik setelah publish.
  useEffect(() => {
    if (drawStatus !== "published" || !rounds.length) return;

    loadLiveMatches();

    const interval = window.setInterval(
      loadLiveMatches,
      REFRESH_TIME,
    );

    return () => window.clearInterval(interval);
  }, [drawStatus, rounds.length, loadLiveMatches]);

  // Ambil peserta dan draw yang tersimpan.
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

      const response = await apiRequest(
        `/turnamen/${selectedTournament}/peserta`,
      );

      const data: Participant[] = getArray(response)
        .filter((item: any) => item?.id != null)
        .map((item: any) => ({
          ...item,
          id: Number(item.pendaftaran_id ?? item.id),
          pendaftaran_id: Number(item.pendaftaran_id ?? item.id),
          nama:
            item.nama_tampil ??
            item.nama ??
            item.nama_pemain ??
            item.nama_lengkap ??
            item.peserta?.nama ??
            item.user?.nama ??
            "Nama tidak tersedia",
          sektor: String(
            item.sektor ??
              item.kelas_turnamen_id?.sektor ??
              item.kelas_turnamen?.sektor ??
              "",
          ).trim(),
          kategori_usia: String(
            item.kategori_usia ??
              item.kelas_turnamen_id?.kategori_usia ??
              item.kelas_turnamen?.kategori_usia ??
              "",
          ).trim(),
          rank: item.rank ?? 0,
          point: item.point ?? 0,
        }))
        .filter(
          (item) =>
            normalize(item.sektor) === normalize(selectedSector) &&
            normalize(item.kategori_usia) === normalize(selectedAge),
        );

      setParticipants(data);
      setBracketParticipants([]);
      setRounds([]);
      setDrawId(null);
      setDrawStatus("");
      setSearch("");
      setPage(1);

      const drawResponse = await apiRequest(
        `/draw/${selectedKelas.id}`,
      );

      if (drawResponse?.message === "Draw belum tersedia") return;

      const savedDraw = getDrawData(drawResponse);

      if (!savedDraw?.id) return;

      setDrawId(savedDraw.id);

      const status: DrawStatus =
        savedDraw.status === "published" ? "published" : "draft";

      setDrawStatus(status);

      const savedParticipants = Array.isArray(savedDraw.peserta)
        ? savedDraw.peserta
        : [];

      const restored: Participant[] = savedParticipants.map(
        (saved: any) => {
          const current = data.find(
            (item) =>
              String(item.pendaftaran_id) ===
              String(saved.pendaftaran_id),
          );

          return (
            current ?? {
              ...saved,
              id: Number(saved.pendaftaran_id),
              pendaftaran_id: Number(saved.pendaftaran_id),
              nama:
                saved.nama_tampil ??
                saved.nama ??
                "Nama tidak tersedia",
              sektor: saved.sektor ?? selectedSector,
              kategori_usia: saved.kategori_usia ?? selectedAge,
              rank: saved.rank ?? 0,
              point: saved.point ?? 0,
            }
          );
        },
      );

      setBracketParticipants(restored);

      const initialRounds = createBracket(restored);

      if (status === "published") {
        const matchResponse = await apiRequest("/pertandingan");
        const allMatches = getArray(matchResponse) as ApiMatch[];

        const filteredMatches = filterMatches(
          allMatches,
          selectedKelas.id,
          selectedTournament,
        );

        setRounds(
          syncBracket(
            initialRounds,
            filteredMatches,
            restored,
            selectedSector,
            selectedAge,
          ),
        );
      } else {
        setRounds(initialRounds);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data peserta dan draw.",
      );
    } finally {
      setLoadingParticipants(false);
    }
  }, [
    selectedTournament,
    selectedSector,
    selectedAge,
    selectedKelas,
  ]);

  useEffect(() => {
    loadParticipants();
  }, [loadParticipants]);

  const filteredParticipants = useMemo(
    () =>
      participants.filter((item) =>
        normalize(item.nama).includes(normalize(search)),
      ),
    [participants, search],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredParticipants.length / PAGE_SIZE),
  );

  const currentPage = Math.min(page, totalPages);

  const displayedParticipants = filteredParticipants.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const resetDraw = () => {
    setParticipants([]);
    setBracketParticipants([]);
    setRounds([]);
    setDrawId(null);
    setDrawStatus("");
    setError("");
    setSuccess("");
  };

  const handleGenerateDraw = () => {
    if (participants.length < 2 || drawStatus === "published") return;

    const shuffled = shuffle(participants);

    setBracketParticipants(shuffled);
    setRounds(createBracket(shuffled));
    setDrawId(null);
    setDrawStatus("");
    setError("");
    setSuccess("");
  };

  const handleSaveDraw = async () => {
    if (!selectedKelas?.id || bracketParticipants.length < 2) {
      setError("Generate draw terlebih dahulu.");
      return;
    }

    if (drawStatus === "published") {
      setError("Draw yang sudah dipublikasikan tidak bisa diubah.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const peserta = bracketParticipants.map((player) => ({
        pendaftaran_id: player.pendaftaran_id,
        nama_tampil: player.nama,
        sektor: player.sektor,
        kategori_usia: player.kategori_usia,
        rank: player.rank ?? 0,
        point: player.point ?? 0,
      }));

      if (peserta.some((item) => !item.pendaftaran_id)) {
        throw new Error("ID pendaftaran peserta tidak ditemukan.");
      }

      const response = await apiRequest("/draw", {
        method: "POST",
        body: JSON.stringify({
          kelas_turnamen_id: selectedKelas.id,
          peserta,
        }),
      });

      const savedDraw = getDrawData(response);

      setDrawId(savedDraw?.id ?? null);
      setDrawStatus(savedDraw?.status ?? "draft");
      setSuccess(response?.message || "Draw berhasil disimpan.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan draw.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePublishDraw = async () => {
    if (!drawId) {
      setError("Simpan draw terlebih dahulu.");
      return;
    }

    if (drawStatus === "published") {
      setError("Draw sudah dipublikasikan.");
      return;
    }

    if (
      !window.confirm(
        "Publish draw ini? Pertandingan akan dibuat di database.",
      )
    ) {
      return;
    }

    try {
      setPublishing(true);
      setError("");
      setSuccess("");

      const response = await apiRequest(
        `/draw/${drawId}/status`,
        {
          method: "PUT",
          body: JSON.stringify({ status: "published" }),
        },
      );

      setDrawStatus("published");
      setSuccess(
        response?.message || "Draw berhasil dipublikasikan.",
      );

      await loadLiveMatches();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memublikasikan draw.",
      );
    } finally {
      setPublishing(false);
    }
  };

  // Pemilihan pemenang hanya untuk simulasi Draft.
  const handleSelectWinner = (
    roundIndex: number,
    matchIndex: number,
    player: Participant,
  ) => {
    if (drawStatus === "published") return;

    setRounds((previous) => {
      const updated: DrawRound[] = previous.map((round) => ({
        ...round,
        matches: round.matches.map(
          (match): DrawMatch => ({ ...match }),
        ),
      }));

      const match = updated[roundIndex]?.matches[matchIndex];

      if (!match) return previous;

      match.winner = player;

      // Kosongkan babak setelahnya.
      for (let i = roundIndex + 1; i < updated.length; i++) {
        updated[i].matches = updated[i].matches.map(
          (item): DrawMatch => ({
            ...item,
            player1: null,
            player2: null,
            winner: null,
          }),
        );
      }

      // Masukkan pemenang ke babak selanjutnya.
      if (roundIndex < updated.length - 1) {
        const nextMatch =
          updated[roundIndex + 1].matches[
            Math.floor(matchIndex / 2)
          ];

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

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F5F7F9]">
      <AdminSidebar />

      <main className="ml-0 min-h-screen w-full pt-[76px] lg:ml-[260px] lg:w-[calc(100%-260px)] lg:pt-0 xl:ml-[280px] xl:w-[calc(100%-280px)]">
        <div className="mx-auto max-w-[1600px] px-4 pb-8 sm:px-6 lg:px-8 lg:py-8">
          {/* HEADER */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-[#243B4D] sm:text-[32px]">
                Draw & Bracket
              </h1>
              <p className="mt-1 text-sm text-[#82909D]">
                Atur peserta dan hasil pertandingan.
              </p>
            </div>

            {drawStatus === "published" && (
              <span className="flex items-center gap-2 rounded-lg bg-green-50 px-4 py-2.5 text-xs font-semibold text-green-700">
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

          {/* PENGATURAN */}
          <section className="overflow-hidden rounded-xl border border-[#E5E9ED] bg-white">
            <div className="flex items-center gap-3 border-b border-[#EDF0F2] px-5 py-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F8EEEE] text-[#914747]">
                <GitBranch size={18} />
              </div>

              <div>
                <h2 className="text-sm font-bold text-[#243B4D]">
                  Pengaturan Draw
                </h2>
                <p className="text-xs text-[#8997A5]">
                  Pilih turnamen dan kategori pertandingan.
                </p>
              </div>
            </div>

            <div className="grid gap-4 p-5 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-xs font-semibold text-[#536A7E]">
                  Turnamen
                </label>
                <select
                  value={selectedTournament}
                  onChange={(e) => {
                    setSelectedTournament(e.target.value);
                    setSelectedSector("");
                    setSelectedAge("");
                    resetDraw();
                  }}
                  className="h-11 w-full rounded-lg border border-[#DDE3E8] px-3 text-sm outline-none focus:border-[#914747]"
                >
                  <option value="">Pilih turnamen</option>
                  {tournaments.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#536A7E]">
                  Sektor Pertandingan
                </label>
                <select
                  value={selectedSector}
                  disabled={!selectedTournament}
                  onChange={(e) => {
                    setSelectedSector(e.target.value);
                    setSelectedAge("");
                    resetDraw();
                  }}
                  className="h-11 w-full rounded-lg border border-[#DDE3E8] px-3 text-sm outline-none focus:border-[#914747] disabled:bg-gray-100"
                >
                  <option value="">Pilih sektor</option>
                  {sectors.map((sector) => (
                    <option key={sector} value={sector}>
                      {sector}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-[#536A7E]">
                  Kategori Usia
                </label>
                <select
                  value={selectedAge}
                  disabled={!selectedSector}
                  onChange={(e) => setSelectedAge(e.target.value)}
                  className="h-11 w-full rounded-lg border border-[#DDE3E8] px-3 text-sm outline-none focus:border-[#914747] disabled:bg-gray-100"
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
              <div className="mx-5 mb-5 rounded-lg bg-[#F7F8FA] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-[#8997A5]">
                      Turnamen dipilih
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-[#243B4D]">
                      <Trophy size={15} className="text-[#914747]" />
                      {currentTournament.nama}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#64788A]">
                    <CalendarDays size={14} />
                    {formatDate(currentTournament.tanggal_mulai)} –{" "}
                    {formatDate(currentTournament.tanggal_berakhir)}
                  </div>
                </div>

                {selectedSector && (
                  <div className="mt-3 flex gap-2">
                    <span className="rounded-md bg-[#F3E7E7] px-2.5 py-1 text-[11px] text-[#914747]">
                      {selectedSector}
                    </span>
                    {selectedAge && (
                      <span className="rounded-md bg-[#EAF0F4] px-2.5 py-1 text-[11px] text-[#536A7E]">
                        {selectedAge}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          {loadingTournaments && (
            <p className="mt-4 text-sm text-gray-500">
              Memuat turnamen...
            </p>
          )}

          {/* PESERTA */}
          {selectedTournament && selectedSector && selectedAge && (
            <>
              <section className="mt-6 overflow-hidden rounded-xl border border-[#E5E9ED] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF0F2] px-5 py-4">
                  <div>
                    <h2 className="text-sm font-bold text-[#243B4D]">
                      Daftar Peserta
                    </h2>
                    <p className="mt-1 text-xs text-[#8997A5]">
                      Peserta pada kategori terpilih.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 rounded-lg bg-[#F3E7E7] px-3 py-2 text-xs font-semibold text-[#914747]">
                    <Users size={15} />
                    {participants.length} Peserta
                  </div>
                </div>

                <div className="p-5">
                  <div className="relative mb-4 max-w-[380px]">
                    <Search
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Cari nama peserta..."
                      className="h-10 w-full rounded-lg border border-[#DDE3E8] pl-9 pr-3 text-xs outline-none focus:border-[#914747]"
                    />
                  </div>

                  <div className="overflow-hidden rounded-lg border border-[#E5E9ED]">
                    <div className="grid grid-cols-[minmax(0,1fr)_90px_60px] bg-[#243B4D] px-3 py-3 text-[10px] font-semibold uppercase text-white sm:grid-cols-[minmax(0,1fr)_110px_80px] sm:px-4">
                      <span>Nama Peserta</span>
                      <span>Kategori</span>
                      <span className="text-right">Poin</span>
                    </div>

                    <div className="max-h-[390px] overflow-y-auto">
                      {loadingParticipants ? (
                        <p className="p-8 text-center text-sm text-gray-500">
                          Memuat peserta...
                        </p>
                      ) : displayedParticipants.length === 0 ? (
                        <p className="p-8 text-center text-sm text-gray-500">
                          {search
                            ? "Peserta tidak ditemukan."
                            : "Belum ada peserta."}
                        </p>
                      ) : (
                        displayedParticipants.map((player) => (
                          <div
                            key={player.id}
                            className="grid grid-cols-[minmax(0,1fr)_90px_60px] items-center border-b border-[#EDF0F2] px-3 py-3 last:border-0 sm:grid-cols-[minmax(0,1fr)_110px_80px] sm:px-4"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FBEAEC] font-bold text-[#8E0505]">
                                {player.nama.charAt(0).toUpperCase()}
                              </div>

                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[#354B5A]">
                                  {player.nama}
                                </p>
                                <p className="text-[10px] text-gray-400">
                                  Rank #{player.rank ?? "-"}
                                </p>
                              </div>
                            </div>

                            <span className="w-fit rounded-md bg-[#EDF2F6] px-2 py-1 text-[10px] text-[#536A7E]">
                              {player.kategori_usia || "-"}
                            </span>

                            <div className="flex items-center justify-end gap-1 text-xs font-semibold text-[#914747]">
                              <Medal size={14} />
                              {player.point ?? 0}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[11px] text-gray-500">
                      Menampilkan{" "}
                      {filteredParticipants.length
                        ? (currentPage - 1) * PAGE_SIZE + 1
                        : 0}{" "}
                      –{" "}
                      {Math.min(
                        currentPage * PAGE_SIZE,
                        filteredParticipants.length,
                      )}{" "}
                      dari {filteredParticipants.length} peserta
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        disabled={currentPage <= 1}
                        onClick={() =>
                          setPage((value) => Math.max(1, value - 1))
                        }
                        className="flex h-8 items-center gap-1 rounded-lg border px-3 text-[11px] disabled:opacity-40"
                      >
                        <ChevronLeft size={14} />
                        Sebelumnya
                      </button>

                      <span className="text-[11px] text-gray-500">
                        {currentPage}/{totalPages}
                      </span>

                      <button
                        disabled={currentPage >= totalPages}
                        onClick={() =>
                          setPage((value) =>
                            Math.min(totalPages, value + 1),
                          )
                        }
                        className="flex h-8 items-center gap-1 rounded-lg border px-3 text-[11px] disabled:opacity-40"
                      >
                        Berikutnya
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* GENERATE */}
              <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5E9ED] bg-white px-5 py-4">
                <div>
                  <h2 className="text-sm font-bold text-[#243B4D]">
                    Generate Bracket
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    {participants.length} peserta tersedia.
                  </p>
                </div>

                <button
                  onClick={handleGenerateDraw}
                  disabled={
                    loadingParticipants ||
                    participants.length < 2 ||
                    drawStatus === "published"
                  }
                  className="flex h-10 items-center gap-2 rounded-lg bg-[#8E0505] px-4 text-xs font-semibold text-white hover:bg-[#740404] disabled:opacity-40"
                >
                  <RefreshCw size={15} />
                  Generate Draw
                </button>
              </section>

              {participants.length < 2 && !loadingParticipants && (
                <p className="mt-3 text-xs text-gray-500">
                  Minimal dua peserta diperlukan.
                </p>
              )}

              {/* SIMPAN DAN PUBLISH */}
              {rounds.length > 0 && (
                <>
                  <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5E9ED] bg-white px-5 py-4">
                    <div>
                      <h2 className="text-sm font-bold text-[#243B4D]">
                        Simpan dan Publikasikan
                      </h2>

                      <p className="mt-1 text-xs text-gray-500">
                        Status:{" "}
                        <span className="font-semibold text-[#914747]">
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
                        onClick={handleSaveDraw}
                        disabled={
                          saving ||
                          publishing ||
                          drawStatus === "published"
                        }
                        className="flex h-10 items-center gap-2 rounded-lg border px-4 text-xs font-semibold text-[#536A7E] disabled:opacity-40"
                      >
                        <Save size={15} />
                        {saving ? "Menyimpan..." : "Simpan Draw"}
                      </button>

                      <button
                        onClick={handlePublishDraw}
                        disabled={
                          publishing ||
                          saving ||
                          !drawId ||
                          drawStatus === "published"
                        }
                        className="flex h-10 items-center gap-2 rounded-lg bg-[#8E0505] px-4 text-xs font-semibold text-white disabled:opacity-40"
                      >
                        <Eye size={15} />
                        {publishing
                          ? "Memublikasikan..."
                          : "Publish Draw"}
                      </button>
                    </div>
                  </section>

                  {/* BRACKET */}
                  <section className="mt-6 overflow-hidden rounded-xl border border-[#E5E9ED] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF0F2] px-5 py-4">
                      <div>
                        <h2 className="text-sm font-bold text-[#243B4D]">
                          Hasil Draw
                        </h2>
                        <p className="mt-1 text-xs text-gray-500">
                          {drawStatus === "published"
                            ? "Hasil diperbarui otomatis setiap 10 detik dari Live Score."
                            : "Pilih pemenang untuk simulasi bracket."}
                        </p>
                      </div>

                      <span className="rounded-md bg-[#F3E7E7] px-3 py-1.5 text-[10px] font-semibold text-[#914747]">
                        {selectedSector} · {selectedAge}
                      </span>
                    </div>

                    <div className="overflow-x-auto p-4 md:p-6">
                      <TournamentBracket
                        rounds={rounds}
                        onSelectWinner={handleSelectWinner}
                        readOnly={drawStatus === "published"}
                      />
                    </div>
                  </section>
                </>
              )}
            </>
          )}

          {!selectedTournament && !loadingTournaments && (
            <div className="mt-6 rounded-xl border border-dashed border-[#D8E0E6] bg-white px-5 py-16 text-center">
              <GitBranch
                size={30}
                className="mx-auto mb-3 text-gray-400"
              />
              <h3 className="text-sm font-bold text-[#354B5A]">
                Pilih Turnamen
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                Pilih turnamen untuk mengelola draw dan bracket.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
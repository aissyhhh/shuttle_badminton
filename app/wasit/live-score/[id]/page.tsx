
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Trophy,
  Play,
  CheckCircle2,
  UserRound,
  Flag,
  Loader2,
  Lock,
  Plus,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

type Player = {
  id: number;
  pendaftaran_id: number;
  nama_lengkap: string;
  nama_panggilan?: string;
};

type RefereeAssignment = {
  wasit_id: number;
  peran: string;
  nama: string;
};

type Game = {
  id: number;
  nomor_game: number;
  skor_peserta1: number;
  skor_peserta2: number;
};

type ViolationNote = {
  id: number;
  pemain_pendaftaran_id: number;
  jenis_pelanggaran: string;
  nomor_game: number;
  waktu: string;
};

type Match = {
  id: number;
  babak: string;
  nomor_pertandingan: number;
  tanggal_pertandingan: string | null;
  waktu_pertandingan: string | null;
  status_pertandingan: string;
  status_publikasi: string;
  kelas_turnamen_id?: {
    sektor: string;
    kategori_usia: string;
  };
  lapangan_id?: {
    id: number;
    nama_lapangan: string;
  } | null;
  turnamen?: {
    nama: string;
  };
  peserta1: Player[];
  peserta2: Player[];
  penugasan_wasit: RefereeAssignment[];
  game_pertandingan?: Game[];
};

const statusLabel: Record<string, string> = {
  belum_dimulai: "Belum Dimulai",
  terjadwal: "Terjadwal",
  berlangsung: "Berlangsung",
  selesai: "Selesai",
  ditunda: "Ditunda",
  dibatalkan: "Dibatalkan",
};

const getGameWinner = (score1: number, score2: number) => {
  if (score1 >= 21 && score1 > score2) {
    if (score1 === 30 || score1 - score2 >= 2) return 1;
  }

  if (score2 >= 21 && score2 > score1) {
    if (score2 === 30 || score2 - score1 >= 2) return 2;
  }

  return 0;
};

export default function WasitMatchDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);

  const [match, setMatch] = useState<Match | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [activeGame, setActiveGame] = useState(1);

  const [userId, setUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [savingGame, setSavingGame] = useState<number | null>(null);
  const [savingViolation, setSavingViolation] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [violations, setViolations] = useState<ViolationNote[]>([]);

  const [violationPlayer, setViolationPlayer] = useState<
    Record<number, string>
  >({
    1: "Peserta 1",
    2: "Peserta 1",
    3: "Peserta 1",
  });

  const [violationDescription, setViolationDescription] = useState<
    Record<number, string>
  >({
    1: "",
    2: "",
    3: "",
  });

  const loadMatch = useCallback(async () => {
    try {
      setError("");

      const [
        detailResponse,
        scoreResponse,
        violationResponse,
      ] = await Promise.all([
        apiFetch<{ data: Match }>(`/pertandingan/${id}`),

        apiFetch<{ data: Match }>(
          `/pertandingan/${id}/live-score`
        ),

        apiFetch<{ data: ViolationNote[] }>(
          `/pertandingan/${id}/pelanggaran`
        ),
      ]);

      const matchData = detailResponse.data;
      const gameList = scoreResponse.data.game_pertandingan || [];

      setMatch(matchData);

      setGames(
        [...gameList].sort(
          (a, b) => a.nomor_game - b.nomor_game
        )
      );

      setViolations(violationResponse.data || []);
    } catch (err) {
      console.error("GAGAL MEMUAT PERTANDINGAN:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data pertandingan."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser) {
      router.replace("/login");
      return;
    }

    try {
      const user = JSON.parse(storedUser);

      if (user.role !== "wasit" || !user.id) {
        router.replace("/login");
        return;
      }

      setUserId(Number(user.id));
    } catch {
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    if (userId !== null) {
      loadMatch();
    }
  }, [userId, loadMatch]);

  const assigned = match?.penugasan_wasit?.some(
    (item) => Number(item.wasit_id) === userId
  );

  const player1 =
    match?.peserta1
      ?.map((player) => player.nama_panggilan || player.nama_lengkap)
      .join(" / ") || "Peserta 1";

  const player2 =
    match?.peserta2
      ?.map((player) => player.nama_panggilan || player.nama_lengkap)
      .join(" / ") || "Peserta 2";

  const getGame = (gameNumber: number) =>
    games.find((game) => game.nomor_game === gameNumber);

  const getGameScore = (gameNumber: number) => {
    const game = getGame(gameNumber);

    return {
      score1: game?.skor_peserta1 ?? 0,
      score2: game?.skor_peserta2 ?? 0,
    };
  };

  const game1 = getGame(1);
  const game2 = getGame(2);
  const game3 = getGame(3);

  const game1Winner = game1
    ? getGameWinner(game1.skor_peserta1, game1.skor_peserta2)
    : 0;

  const game2Winner = game2
    ? getGameWinner(game2.skor_peserta1, game2.skor_peserta2)
    : 0;

  const game3Winner = game3
    ? getGameWinner(game3.skor_peserta1, game3.skor_peserta2)
    : 0;

  const winner1 = [game1Winner, game2Winner, game3Winner].filter(
    (winner) => winner === 1
  ).length;

  const winner2 = [game1Winner, game2Winner, game3Winner].filter(
    (winner) => winner === 2
  ).length;

  const isFinished = match?.status_pertandingan === "selesai";
  const isOngoing = match?.status_pertandingan === "berlangsung";

  const matchDecided = winner1 >= 2 || winner2 >= 2;

  const matchWinner =
    winner1 !== winner2 && (isFinished || matchDecided)
      ? winner1 > winner2
        ? player1
        : player2
      : null;

  const canContinue = isOngoing && !matchDecided;

  const gameAccess: Record<number, boolean> = {
    1: Boolean(game1 || isOngoing),
    2: Boolean(game2 || (game1Winner !== 0 && canContinue)),
    3: Boolean(
      game3 ||
        (game1Winner !== 0 &&
          game2Winner !== 0 &&
          canContinue &&
          !matchDecided)
    ),
  };

  useEffect(() => {
    if (!gameAccess[activeGame]) {
      const availableGame = [1, 2, 3].find(
        (gameNumber) => gameAccess[gameNumber]
      );

      if (availableGame) {
        setActiveGame(availableGame);
      }
    }
  }, [
    activeGame,
    game1,
    game2,
    game3,
    isOngoing,
    matchDecided,
  ]);

  const handleStart = async () => {
    if (!match || starting) return;

    if (!match.peserta1?.length || !match.peserta2?.length) {
      setError("Pertandingan harus memiliki dua peserta.");
      return;
    }

    try {
      setStarting(true);
      setError("");
      setSuccess("");

      await apiFetch(`/pertandingan/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          status_pertandingan: "berlangsung",
        }),
      });

      setActiveGame(1);
      setSuccess("Pertandingan berhasil dimulai!");

      await loadMatch();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memulai pertandingan."
      );
    } finally {
      setStarting(false);
    }
  };

  const handleAddPoint = async (
    gameNumber: number,
    participant: 1 | 2
  ) => {
    if (!match || savingGame !== null) return;

    if (!isOngoing || matchDecided) {
      setError(
        "Pertandingan sudah selesai. Skor hanya dapat dilihat."
      );
      return;
    }

    if (!gameAccess[gameNumber]) {
      setError("Game ini belum dapat diakses.");
      return;
    }

    const currentScore = getGameScore(gameNumber);

    if (
      getGameWinner(currentScore.score1, currentScore.score2) !== 0
    ) {
      setError("Game ini sudah selesai.");
      return;
    }

    const nextScore1 =
      participant === 1
        ? currentScore.score1 + 1
        : currentScore.score1;

    const nextScore2 =
      participant === 2
        ? currentScore.score2 + 1
        : currentScore.score2;

    if (nextScore1 > 30 || nextScore2 > 30) {
      setError("Skor maksimal adalah 30.");
      return;
    }

    if (nextScore1 === 30 && nextScore2 === 30) {
      setError("Skor 30-30 tidak valid.");
      return;
    }

    try {
      setSavingGame(gameNumber);
      setError("");
      setSuccess("");

      const response = await apiFetch<{
        message?: string;
      }>(`/pertandingan/${id}/live-score`, {
        method: "PUT",
        body: JSON.stringify({
          nomor_game: gameNumber,
          skor_peserta1: nextScore1,
          skor_peserta2: nextScore2,
        }),
      });

      setSuccess(
        response.message ||
          `Poin Game ${gameNumber} berhasil ditambahkan.`
      );

      await loadMatch();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menambahkan poin."
      );
    } finally {
      setSavingGame(null);
    }
  };

  // SIMPAN CATATAN PELANGGARAN
  const handleAddViolation = async (gameNumber: number) => {
    const selectedPlayer = violationPlayer[gameNumber];

    const player =
      selectedPlayer === "Peserta 1"
        ? match?.peserta1?.[0]
        : match?.peserta2?.[0];

    const description = violationDescription[gameNumber]?.trim();

    if (!player || !description || savingViolation) {
      if (!player) {
        setError("Data pemain tidak ditemukan.");
      } else if (!description) {
        setError("Keterangan pelanggaran wajib diisi.");
      }

      return;
    }

    if (!player.pendaftaran_id) {
      setError(
        "ID pendaftaran pemain tidak ditemukan. Periksa data peserta dari backend."
      );
      return;
    }

    try {
      setSavingViolation(true);
      setError("");
      setSuccess("");

      await apiFetch(`/pertandingan/${id}/pelanggaran`, {
        method: "POST",
        body: JSON.stringify({
          pemain_pendaftaran_id: Number(player.pendaftaran_id),
          jenis_pelanggaran: description,
          nomor_game: gameNumber,
        }),
      });

      setViolationDescription((previous) => ({
        ...previous,
        [gameNumber]: "",
      }));

      await loadMatch();

      setSuccess("Catatan pelanggaran berhasil disimpan.");
    } catch (err) {
      console.error("GAGAL MENYIMPAN PELANGGARAN:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan catatan pelanggaran."
      );
    } finally {
      setSavingViolation(false);
    }
  };

  // MENENTUKAN NAMA PEMAIN DARI ID PENDAFTARAN
  const getViolationPlayerName = (playerId: number) => {
    const participant1 = match?.peserta1?.find(
      (player) =>
        Number(player.pendaftaran_id) === Number(playerId)
    );

    const participant2 = match?.peserta2?.find(
      (player) =>
        Number(player.pendaftaran_id) === Number(playerId)
    );

    if (participant1) {
      return (
        participant1.nama_panggilan ||
        participant1.nama_lengkap
      );
    }

    if (participant2) {
      return (
        participant2.nama_panggilan ||
        participant2.nama_lengkap
      );
    }

    return "Pemain";
  };

  const formatViolationDate = (date: string) => {
    if (!date) return "-";

    return new Date(date).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (date: string | null) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7F9]">
        <Loader2 className="h-8 w-8 animate-spin text-[#243B4D]" />
      </div>
    );
  }

  if (error && !match) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F5F7F9] px-6">
        <p className="text-center text-sm text-red-600">
          {error}
        </p>

        <button
          onClick={() => router.back()}
          className="rounded-lg bg-[#243B4D] px-5 py-3 text-sm text-white"
        >
          Kembali
        </button>
      </div>
    );
  }

  if (!match) return null;

  if (!assigned) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F5F7F9] px-6">
        <Flag className="h-10 w-10 text-[#8E0505]" />

        <h2 className="text-lg font-bold text-[#243B4D]">
          Akses Tidak Diizinkan
        </h2>

        <p className="text-center text-sm text-gray-500">
          Kamu tidak ditugaskan sebagai wasit pada pertandingan ini.
        </p>

        <button
          onClick={() => router.push("/wasit/dashboard")}
          className="rounded-lg bg-[#243B4D] px-5 py-3 text-sm text-white"
        >
          Kembali ke Dashboard
        </button>
      </div>
    );
  }

  const selectedGame = getGame(activeGame);
  const { score1, score2 } = getGameScore(activeGame);
  const selectedWinner = getGameWinner(score1, score2);
  const selectedGameFinished = selectedWinner !== 0;
  const selectedGameSaving = savingGame === activeGame;

  const scoreEditable =
    isOngoing &&
    !matchDecided &&
    gameAccess[activeGame] &&
    !selectedGameFinished;

  const selectedLockMessage =
    activeGame === 1
      ? "Mulai pertandingan terlebih dahulu untuk membuka Game 1."
      : activeGame === 2
        ? "Game 2 akan terbuka setelah Game 1 selesai."
        : "Game 3 terkunci karena salah satu peserta sudah unggul 2 game atau Game 2 belum selesai.";

  const currentViolations = violations.filter(
    (item) => Number(item.nomor_game) === activeGame
  );

  return (
    <main className="min-h-screen bg-[#F5F7F9]">
      <header className="bg-[#243B4D] text-white">
        <div className="mx-auto max-w-6xl px-5 py-5 md:px-8">
          <button
            onClick={() => router.push("/wasit/dashboard")}
            className="mb-5 flex items-center gap-2 text-sm text-white/70 transition hover:text-white"
          >
            <ArrowLeft size={18} />
            Kembali ke Dashboard
          </button>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-white/50">
                DETAIL PERTANDINGAN
              </p>

              <h1 className="mt-1 text-2xl font-bold">
                Pertandingan #{match.nomor_pertandingan}
              </h1>

              <p className="mt-2 text-sm text-white/65">
                {match.turnamen?.nama || "Turnamen"} · {match.babak}
              </p>
            </div>

            <span
              className={`w-fit rounded-md px-3 py-2 text-xs font-semibold ${
                isFinished
                  ? "bg-green-500/20 text-green-200"
                  : isOngoing
                    ? "bg-blue-400/20 text-blue-100"
                    : "bg-white/15 text-white"
              }`}
            >
              {statusLabel[match.status_pertandingan] ||
                match.status_pertandingan}
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-5 px-5 py-6 md:px-8">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* INFORMASI PERTANDINGAN */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <InfoCard
            icon={<Trophy size={18} />}
            label="Kategori"
            value={`${match.kelas_turnamen_id?.sektor || "-"} · ${
              match.kelas_turnamen_id?.kategori_usia || "-"
            }`}
          />

          <InfoCard
            icon={<Flag size={18} />}
            label="Babak"
            value={match.babak || "-"}
          />

          <InfoCard
            icon={<CalendarDays size={18} />}
            label="Tanggal"
            value={formatDate(match.tanggal_pertandingan)}
          />

          <InfoCard
            icon={<MapPin size={18} />}
            label="Lapangan"
            value={match.lapangan_id?.nama_lapangan || "Belum ditentukan"}
          />
        </section>

        {/* PEMAIN */}
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="border-b border-gray-200 px-5 py-4">
            <h2 className="text-sm font-bold text-[#243B4D]">
              Pemain Bertanding
            </h2>
          </div>

          <div className="grid items-center gap-3 p-4 md:grid-cols-[1fr_auto_1fr]">
            <PlayerCard name={player1} number={1} />

            <div className="text-center text-sm font-black text-[#8E0505]">
              VS
            </div>

            <PlayerCard name={player2} number={2} />
          </div>
        </section>

        {/* LIVE SCORE */}
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#243B4D]">
                Live Score
              </h2>

              <p className="mt-1 text-xs text-gray-400">
                Pengelolaan skor setiap game pertandingan
              </p>
            </div>

            <button
              type="button"
              onClick={loadMatch}
              className="flex w-fit items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-[#243B4D] transition hover:bg-gray-50"
            >
              <RefreshCw size={14} />
              Refresh Data
            </button>
          </div>

          <div className="p-5">
            {/* SKOR KEMENANGAN */}
            <div className="mb-5 overflow-hidden rounded-lg border border-gray-200">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center bg-[#243B4D] px-4 py-3 text-white">
                <p className="truncate text-xs font-semibold">
                  {player1}
                </p>

                <p className="px-3 text-[10px] font-bold text-white/50">
                  GAME
                </p>

                <p className="truncate text-right text-xs font-semibold">
                  {player2}
                </p>
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center px-4 py-3">
                <p className="text-2xl font-bold tabular-nums text-[#243B4D]">
                  {winner1}
                </p>

                <p className="text-xs text-gray-400">VS</p>

                <p className="text-right text-2xl font-bold tabular-nums text-[#243B4D]">
                  {winner2}
                </p>
              </div>
            </div>

            {matchDecided && (
              <div className="mb-5 flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-3">
                <CheckCircle2
                  size={18}
                  className="mt-0.5 text-green-700"
                />

                <div>
                  <p className="text-sm font-bold text-green-800">
                    Pertandingan sudah diputuskan
                  </p>

                  <p className="mt-1 text-xs text-green-700">
                    {matchWinner} unggul 2 game. Game 3 tidak dapat dimainkan.
                  </p>
                </div>
              </div>
            )}

            {/* TAB GAME */}
            <div className="mb-5 grid grid-cols-3 gap-2">
              {[1, 2, 3].map((gameNumber) => {
                const unlocked = gameAccess[gameNumber];
                const active = activeGame === gameNumber;
                const currentGame = getGame(gameNumber);

                const currentWinner = currentGame
                  ? getGameWinner(
                      currentGame.skor_peserta1,
                      currentGame.skor_peserta2
                    )
                  : 0;

                return (
                  <button
                    key={gameNumber}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      setActiveGame(gameNumber);
                      setError("");
                      setSuccess("");
                    }}
                    className={`flex items-center justify-center gap-2 rounded-lg border px-2 py-3 text-xs font-bold transition sm:text-sm ${
                      active
                        ? "border-[#243B4D] bg-[#243B4D] text-white"
                        : unlocked
                          ? "border-gray-200 bg-white text-[#243B4D] hover:bg-gray-50"
                          : "cursor-not-allowed border-gray-100 bg-gray-50 text-gray-300"
                    }`}
                  >
                    {!unlocked ? (
                      <Lock size={13} />
                    ) : currentWinner !== 0 ? (
                      <CheckCircle2 size={14} />
                    ) : null}

                    GAME {gameNumber}
                  </button>
                );
              })}
            </div>

            {!gameAccess[activeGame] ? (
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-5 py-10 text-center">
                <Lock
                  size={25}
                  className="mx-auto mb-3 text-gray-400"
                />

                <h3 className="text-sm font-bold text-[#243B4D]">
                  Game {activeGame} Terkunci
                </h3>

                <p className="mx-auto mt-2 max-w-md text-xs text-gray-500">
                  {selectedLockMessage}
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-gray-200">
                <div className="flex flex-col gap-2 border-b border-gray-200 bg-gray-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[#243B4D]">
                      Game {activeGame}
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                      {selectedGameFinished
                        ? `Pemenang: ${
                            selectedWinner === 1 ? player1 : player2
                          }`
                        : scoreEditable
                          ? "Pertandingan sedang berlangsung"
                          : "Mode lihat skor"}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-md px-3 py-1.5 text-xs font-semibold ${
                      selectedGameFinished
                        ? "bg-green-100 text-green-700"
                        : scoreEditable
                          ? "bg-blue-100 text-blue-700"
                          : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {selectedGameFinished
                      ? "Game Selesai"
                      : scoreEditable
                        ? "Sedang Berjalan"
                        : "Lihat Saja"}
                  </span>
                </div>

                {/* SKOR PESERTA */}
                <div className="divide-y divide-gray-100">
                  <ScoreRow
                    name={player1}
                    score={score1}
                    editable={scoreEditable}
                    saving={selectedGameSaving || savingGame !== null}
                    onAdd={() => handleAddPoint(activeGame, 1)}
                  />

                  <ScoreRow
                    name={player2}
                    score={score2}
                    editable={scoreEditable}
                    saving={selectedGameSaving || savingGame !== null}
                    onAdd={() => handleAddPoint(activeGame, 2)}
                  />
                </div>

                {/* CATATAN PELANGGARAN */}
                <div className="border-t border-gray-200 p-4">
                  <div className="mb-4 flex items-center gap-2">
                    <AlertTriangle
                      size={17}
                      className="text-[#8E0505]"
                    />

                    <h4 className="text-sm font-bold text-[#243B4D]">
                      Catatan Pelanggaran
                    </h4>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-[170px_1fr]">
                    <select
                      value={violationPlayer[activeGame]}
                      onChange={(e) =>
                        setViolationPlayer((previous) => ({
                          ...previous,
                          [activeGame]: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-3 text-sm text-gray-700 outline-none focus:border-[#243B4D]"
                    >
                      <option value="Peserta 1">Peserta 1</option>
                      <option value="Peserta 2">Peserta 2</option>
                    </select>

                    <input
                      type="text"
                      value={violationDescription[activeGame]}
                      onChange={(e) =>
                        setViolationDescription((previous) => ({
                          ...previous,
                          [activeGame]: e.target.value,
                        }))
                      }
                      placeholder="Masukkan keterangan pelanggaran..."
                      className="w-full rounded-lg border border-gray-200 px-3 py-3 text-sm text-gray-700 outline-none focus:border-[#243B4D]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddViolation(activeGame)}
                    disabled={savingViolation}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#8E0505] py-3 text-sm font-semibold text-white transition hover:bg-[#720404] disabled:opacity-60"
                  >
                    {savingViolation ? (
                      <Loader2
                        size={16}
                        className="animate-spin"
                      />
                    ) : (
                      <Plus size={16} />
                    )}

                    Simpan Catatan
                  </button>

                  {/* RIWAYAT PELANGGARAN */}
                  <div className="mt-5">
                    <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">
                      Riwayat Pelanggaran Game {activeGame}
                    </p>

                    {currentViolations.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-gray-200 px-4 py-6 text-center text-xs text-gray-400">
                        Belum ada catatan pelanggaran.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {currentViolations.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-lg border border-gray-200 p-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#243B4D]">
                                {getViolationPlayerName(
                                  item.pemain_pendaftaran_id
                                )}
                              </span>

                              <span className="text-xs text-gray-400">
                                {formatViolationDate(item.waktu)}
                              </span>
                            </div>

                            <p className="mt-2 break-words text-sm text-gray-600">
                              {item.jenis_pelanggaran}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {isFinished && (
            <div className="mx-5 mb-5 rounded-lg border border-green-200 bg-green-50 p-4">
              <div className="flex items-center gap-3">
                <Trophy size={25} className="text-green-700" />

                <div>
                  <h3 className="text-sm font-bold text-green-800">
                    Pertandingan Selesai
                  </h3>

                  <p className="mt-1 text-xs text-green-700">
                    Pemenang: {matchWinner || "Belum tersedia"}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* PENUGASAN WASIT */}
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-bold text-[#243B4D]">
            Informasi Penugasan Wasit
          </h2>

          <div className="space-y-2">
            {match.penugasan_wasit?.map((wasit, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-lg bg-gray-50 p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#243B4D]/10 p-2 text-[#243B4D]">
                    <UserRound size={18} />
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-[#243B4D]">
                      {wasit.nama}
                    </p>

                    <p className="text-xs capitalize text-gray-500">
                      {wasit.peran.replaceAll("_", " ")}
                    </p>
                  </div>
                </div>

                {Number(wasit.wasit_id) === userId && (
                  <span className="rounded-md bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                    Kamu
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* MULAI PERTANDINGAN */}
        {(match.status_pertandingan === "belum_dimulai" ||
          match.status_pertandingan === "terjadwal") && (
          <button
            onClick={handleStart}
            disabled={starting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#8E0505] py-4 text-sm font-bold text-white transition hover:bg-[#720404] disabled:opacity-60"
          >
            {starting ? (
              <Loader2
                size={19}
                className="animate-spin"
              />
            ) : (
              <Play size={19} fill="currentColor" />
            )}

            {starting
              ? "Memulai Pertandingan..."
              : "Mulai Pertandingan"}
          </button>
        )}

        {isOngoing && (
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
            <p className="text-sm font-semibold text-blue-800">
              Pertandingan Sedang Berlangsung
            </p>

            <p className="mt-1 text-xs text-blue-600">
              Game selanjutnya akan terbuka setelah game sebelumnya selesai.
              Jika salah satu peserta sudah menang 2 game, pertandingan
              dianggap diputuskan dan Game 3 terkunci.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

function InfoCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#243B4D]/10 text-[#243B4D]">
        {icon}
      </div>

      <p className="text-xs text-gray-400">{label}</p>

      <p className="mt-1 text-sm font-semibold text-[#243B4D]">
        {value}
      </p>
    </div>
  );
}

function PlayerCard({
  name,
  number,
}: {
  name: string;
  number: number;
}) {
  return (
    <div className="rounded-lg bg-gray-50 p-4 text-center">
      <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#243B4D]/10 text-[#243B4D]">
        <UserRound size={20} />
      </div>

      <p className="text-xs text-gray-400">Peserta {number}</p>

      <p className="mt-1 text-sm font-bold text-[#243B4D]">
        {name}
      </p>
    </div>
  );
}

function ScoreRow({
  name,
  score,
  editable,
  saving,
  onAdd,
}: {
  name: string;
  score: number;
  editable: boolean;
  saving: boolean;
  onAdd: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-4">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-gray-400">Peserta</p>

        <p className="mt-1 truncate text-sm font-bold text-[#243B4D]">
          {name}
        </p>
      </div>

      <p className="min-w-12 text-center text-3xl font-black tabular-nums text-[#243B4D]">
        {score}
      </p>

      {editable ? (
        <button
          type="button"
          onClick={onAdd}
          disabled={saving}
          className="flex min-w-24 items-center justify-center gap-1.5 rounded-lg bg-[#243B4D] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#314F65] disabled:opacity-50"
        >
          {saving ? (
            <Loader2
              size={15}
              className="animate-spin"
            />
          ) : (
            <Plus size={15} />
          )}

          +1 Poin
        </button>
      ) : (
        <span className="min-w-24 text-center text-xs font-semibold text-gray-400">
          Lihat saja
        </span>
      )}
    </div>
  );
}

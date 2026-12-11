
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  MapPin,
  Trophy,
  Play,
  Save,
  RefreshCw,
  CheckCircle2,
  UserRound,
  Flag,
  Loader2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

type Player = {
  id: number;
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

type ScoreInput = {
  skor_peserta1: string;
  skor_peserta2: string;
};

const statusLabel: Record<string, string> = {
  belum_dimulai: "Belum Dimulai",
  berlangsung: "Berlangsung",
  selesai: "Selesai",
};

export default function WasitMatchDetailPage() {
  const params = useParams();
  const router = useRouter();

  const id = String(params.id);

  const [match, setMatch] = useState<Match | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [scores, setScores] = useState<Record<number, ScoreInput>>({
    1: { skor_peserta1: "0", skor_peserta2: "0" },
    2: { skor_peserta1: "0", skor_peserta2: "0" },
    3: { skor_peserta1: "0", skor_peserta2: "0" },
  });

  const [userId, setUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [savingGame, setSavingGame] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadMatch = useCallback(async () => {
    try {
      setError("");

      const [detailResponse, scoreResponse] = await Promise.all([
        apiFetch<{ data: Match }>(`/pertandingan/${id}`),
        apiFetch<{ data: Match }>(
          `/pertandingan/${id}/live-score`
        ),
      ]);

      const detail = detailResponse.data;
      const scoreData = scoreResponse.data;

      setMatch(detail);

      const gameList = scoreData.game_pertandingan || [];
      setGames(gameList);

      setScores((previous) => {
        const updated = { ...previous };

        gameList.forEach((game) => {
          updated[game.nomor_game] = {
            skor_peserta1: String(game.skor_peserta1),
            skor_peserta2: String(game.skor_peserta2),
          };
        });

        return updated;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengambil data pertandingan"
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
    match?.peserta1?.map(
      (player) => player.nama_panggilan || player.nama_lengkap
    ).join(" / ") || "Peserta 1";

  const player2 =
    match?.peserta2?.map(
      (player) => player.nama_panggilan || player.nama_lengkap
    ).join(" / ") || "Peserta 2";

  const winner1 = games.filter(
    (game) =>
      game.skor_peserta1 > game.skor_peserta2 &&
      game.skor_peserta1 >= 21 &&
      (
        game.skor_peserta1 === 30 ||
        game.skor_peserta1 - game.skor_peserta2 >= 2
      )
  ).length;

  const winner2 = games.filter(
    (game) =>
      game.skor_peserta2 > game.skor_peserta1 &&
      game.skor_peserta2 >= 21 &&
      (
        game.skor_peserta2 === 30 ||
        game.skor_peserta2 - game.skor_peserta1 >= 2
      )
  ).length;

  const matchWinner =
    match?.status_pertandingan === "selesai"
      ? winner1 > winner2
        ? player1
        : player2
      : null;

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

      setSuccess("Pertandingan berhasil dimulai!");
      await loadMatch();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memulai pertandingan"
      );
    } finally {
      setStarting(false);
    }
  };

  const handleScoreChange = (
    gameNumber: number,
    field: keyof ScoreInput,
    value: string
  ) => {
    if (!/^\d*$/.test(value)) return;

    setScores((previous) => ({
      ...previous,
      [gameNumber]: {
        ...previous[gameNumber],
        [field]: value,
      },
    }));
  };

  const handleSaveScore = async (gameNumber: number) => {
    if (!match || savingGame !== null) return;

    const score = scores[gameNumber];

    const score1 = Number(score.skor_peserta1);
    const score2 = Number(score.skor_peserta2);

    if (
      score.skor_peserta1 === "" ||
      score.skor_peserta2 === "" ||
      !Number.isInteger(score1) ||
      !Number.isInteger(score2) ||
      score1 < 0 ||
      score2 < 0 ||
      score1 > 30 ||
      score2 > 30
    ) {
      setError("Skor harus berupa angka antara 0 sampai 30.");
      return;
    }

    if (score1 === 30 && score2 === 30) {
      setError("Skor 30-30 tidak valid.");
      return;
    }

    try {
      setSavingGame(gameNumber);
      setError("");
      setSuccess("");

      const response = await apiFetch<{
        message: string;
        data: {
          status_pertandingan: string;
        };
      }>(`/pertandingan/${id}/live-score`, {
        method: "PUT",
        body: JSON.stringify({
          nomor_game: gameNumber,
          skor_peserta1: score1,
          skor_peserta2: score2,
        }),
      });

      setSuccess(response.message || "Skor berhasil disimpan.");

      await loadMatch();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan skor"
      );
    } finally {
      setSavingGame(null);
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const formatTime = (time: string | null) => {
    if (!time) return "-";
    return time.slice(0, 5) + " WIB";
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7F9]">
        <Loader2 className="w-8 h-8 animate-spin text-[#243B4D]" />
      </div>
    );
  }

  if (error && !match) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#F5F7F9] px-6">
        <p className="text-sm text-red-600 text-center">{error}</p>
        <button
          onClick={() => router.back()}
          className="rounded-xl bg-[#243B4D] px-5 py-3 text-white text-sm"
        >
          Kembali
        </button>
      </div>
    );
  }

  if (!match) return null;

  if (!assigned) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#F5F7F9] px-6">
        <Flag className="w-10 h-10 text-[#914747]" />
        <h2 className="text-lg font-bold text-[#243B4D]">
          Akses Tidak Diizinkan
        </h2>
        <p className="text-sm text-gray-500 text-center">
          Kamu tidak ditugaskan sebagai wasit pada pertandingan ini.
        </p>
        <button
          onClick={() => router.push("/wasit/dashboard")}
          className="rounded-xl bg-[#243B4D] px-5 py-3 text-white text-sm"
        >
          Kembali ke Dashboard
        </button>
      </div>
    );
  }

  const isFinished = match.status_pertandingan === "selesai";
  const isOngoing = match.status_pertandingan === "berlangsung";

  return (
    <main className="min-h-screen bg-[#F5F7F9]">
      <header className="bg-[#243B4D] text-white">
        <div className="mx-auto max-w-6xl px-5 py-5 md:px-8">
          <button
            onClick={() => router.push("/wasit/dashboard")}
            className="mb-6 flex items-center gap-2 text-sm text-white/75 hover:text-white"
          >
            <ArrowLeft size={18} />
            Kembali ke Dashboard
          </button>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-white/60">
                DETAIL PERTANDINGAN
              </p>
              <h1 className="mt-1 text-2xl font-bold md:text-3xl">
                Pertandingan #{match.nomor_pertandingan}
              </h1>
              <p className="mt-2 text-sm text-white/70">
                {match.turnamen?.nama || "Turnamen"} ·{" "}
                {match.babak}
              </p>
            </div>

            <span
              className={`w-fit rounded-full px-4 py-2 text-xs font-semibold ${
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

      <div className="mx-auto max-w-6xl space-y-6 px-5 py-7 md:px-8">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <InfoCard
            icon={<Trophy size={19} />}
            label="Kategori"
            value={`${match.kelas_turnamen_id?.sektor || "-"} · ${
              match.kelas_turnamen_id?.kategori_usia || "-"
            }`}
          />
          <InfoCard
            icon={<Flag size={19} />}
            label="Babak"
            value={match.babak || "-"}
          />
          <InfoCard
            icon={<CalendarDays size={19} />}
            label="Tanggal"
            value={formatDate(match.tanggal_pertandingan)}
          />
          <InfoCard
            icon={<MapPin size={19} />}
            label="Lapangan"
            value={match.lapangan_id?.nama_lapangan || "Belum ditentukan"}
          />
        </section>

        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-5 py-4">
            <h2 className="font-bold text-[#243B4D]">
              Pemain Bertanding
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              Pertandingan tunggal atau ganda
            </p>
          </div>

          <div className="grid items-center gap-4 p-5 md:grid-cols-[1fr_auto_1fr]">
            <PlayerCard name={player1} number={1} />

            <div className="text-center">
              <span className="text-xl font-black text-[#914747]">
                VS
              </span>
            </div>

            <PlayerCard name={player2} number={2} />
          </div>
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-[#243B4D]">
                Live Score
              </h2>
              <p className="mt-1 text-xs text-gray-400">
                Input skor setiap game pertandingan
              </p>
            </div>

            <button
              onClick={loadMatch}
              className="flex items-center gap-2 self-start rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50"
            >
              <RefreshCw size={14} />
              Refresh
            </button>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#F5F7F9] p-4 text-center">
              <p className="text-xs text-gray-500">Kemenangan</p>
              <p className="mt-1 text-3xl font-bold text-[#243B4D]">
                {winner1}
              </p>
              <p className="mt-1 text-xs font-medium text-gray-600">
                {player1}
              </p>
            </div>

            <div className="rounded-xl bg-[#F5F7F9] p-4 text-center">
              <p className="text-xs text-gray-500">Kemenangan</p>
              <p className="mt-1 text-3xl font-bold text-[#243B4D]">
                {winner2}
              </p>
              <p className="mt-1 text-xs font-medium text-gray-600">
                {player2}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {[1, 2, 3].map((gameNumber) => {
              const savedGame = games.find(
                (game) => game.nomor_game === gameNumber
              );

              const gameFinished =
                savedGame &&
                (
                  (savedGame.skor_peserta1 >= 21 &&
                    savedGame.skor_peserta1 - savedGame.skor_peserta2 >= 2) ||
                  (savedGame.skor_peserta2 >= 21 &&
                    savedGame.skor_peserta2 - savedGame.skor_peserta1 >= 2) ||
                  savedGame.skor_peserta1 === 30 ||
                  savedGame.skor_peserta2 === 30
                );

              return (
                <div
                  key={gameNumber}
                  className="rounded-xl border border-gray-200 p-4"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="font-semibold text-[#243B4D]">
                      Game {gameNumber}
                    </h3>

                    {gameFinished && (
                      <span className="flex items-center gap-1 text-xs font-medium text-green-600">
                        <CheckCircle2 size={14} />
                        Game selesai
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <div>
                      <p className="mb-2 truncate text-xs text-gray-500">
                        {player1}
                      </p>
                      <input
                        type="number"
                        min="0"
                        max="30"
                        value={scores[gameNumber]?.skor_peserta1 ?? "0"}
                        disabled={!isOngoing || isFinished}
                        onChange={(e) =>
                          handleScoreChange(
                            gameNumber,
                            "skor_peserta1",
                            e.target.value
                          )
                        }
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-center text-2xl font-bold text-[#243B4D] outline-none focus:border-[#243B4D] disabled:opacity-60"
                      />
                    </div>

                    <span className="pt-6 text-sm font-bold text-gray-400">
                      :
                    </span>

                    <div>
                      <p className="mb-2 truncate text-xs text-gray-500">
                        {player2}
                      </p>
                      <input
                        type="number"
                        min="0"
                        max="30"
                        value={scores[gameNumber]?.skor_peserta2 ?? "0"}
                        disabled={!isOngoing || isFinished}
                        onChange={(e) =>
                          handleScoreChange(
                            gameNumber,
                            "skor_peserta2",
                            e.target.value
                          )
                        }
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-center text-2xl font-bold text-[#243B4D] outline-none focus:border-[#243B4D] disabled:opacity-60"
                      />
                    </div>
                  </div>

                  {isOngoing && !isFinished && (
                    <button
                      onClick={() => handleSaveScore(gameNumber)}
                      disabled={savingGame !== null}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#243B4D] py-3 text-sm font-semibold text-white transition hover:bg-[#314F65] disabled:opacity-60"
                    >
                      {savingGame === gameNumber ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Save size={16} />
                      )}
                      Simpan Skor Game {gameNumber}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {isFinished && (
            <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-center">
              <Trophy className="mx-auto mb-2 text-green-600" size={28} />
              <h3 className="font-bold text-green-800">
                Pertandingan Selesai
              </h3>
              <p className="mt-1 text-sm text-green-700">
                Pemenang: {matchWinner || "Lihat hasil pertandingan"}
              </p>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-bold text-[#243B4D]">
            Informasi Penugasan Wasit
          </h2>

          <div className="space-y-3">
            {match.penugasan_wasit?.map((wasit, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-xl bg-[#F5F7F9] p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-[#243B4D]/10 p-2 text-[#243B4D]">
                    <UserRound size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#243B4D]">
                      {wasit.nama}
                    </p>
                    <p className="text-xs text-gray-500">
                      {wasit.peran.replaceAll("_", " ")}
                    </p>
                  </div>
                </div>

                {Number(wasit.wasit_id) === userId && (
                  <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                    Kamu
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        {match.status_pertandingan === "belum_dimulai" && (
          <button
            onClick={handleStart}
            disabled={starting}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#8E0505] py-4 text-base font-bold text-white shadow-sm transition hover:bg-[#720404] disabled:opacity-60"
          >
            {starting ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              <Play size={20} fill="currentColor" />
            )}
            {starting ? "Memulai Pertandingan..." : "Mulai Pertandingan"}
          </button>
        )}

        {isOngoing && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-center">
            <p className="font-semibold text-blue-800">
              Pertandingan Sedang Berlangsung
            </p>
            <p className="mt-1 text-xs text-blue-600">
              Silakan input dan simpan skor setiap game.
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
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#243B4D]/10 text-[#243B4D]">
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
    <div className="rounded-xl bg-[#F5F7F9] p-5 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#243B4D]/10 text-[#243B4D]">
        <UserRound size={23} />
      </div>
      <p className="text-xs text-gray-400">Peserta {number}</p>
      <p className="mt-1 font-bold text-[#243B4D]">{name}</p>
    </div>
  );
}

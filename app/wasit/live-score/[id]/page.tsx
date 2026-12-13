
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft, CalendarDays, MapPin, Trophy, Play, CheckCircle2,
  UserRound, Flag, Loader2, Lock, Plus, AlertTriangle, RefreshCw,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

type Player = {
  id: number;
  pendaftaran_id: number;
  nama_lengkap: string;
  nama_panggilan?: string;
};

type Game = {
  id: number;
  nomor_game: number;
  skor_peserta1: number;
  skor_peserta2: number;
};

type Violation = {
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
  kelas_turnamen_id?: { sektor: string; kategori_usia: string };
  lapangan_id?: { id: number; nama_lapangan: string } | null;
  turnamen?: { nama: string };
  peserta1: Player[];
  peserta2: Player[];
  penugasan_wasit: { wasit_id: number; peran: string; nama: string }[];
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

const getGameWinner = (a: number, b: number) =>
  a >= 21 && a > b && (a === 30 || a - b >= 2) ? 1 :
  b >= 21 && b > a && (b === 30 || b - a >= 2) ? 2 : 0;

const formatDate = (date?: string | null, time = false) =>
  date
    ? new Date(date).toLocaleDateString("id-ID", time
        ? { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
        : { day: "numeric", month: "long", year: "numeric" })
    : "-";

export default function WasitMatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [match, setMatch] = useState<Match | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [violations, setViolations] = useState<Violation[]>([]);
  const [userId, setUserId] = useState<number | null>(null);
  const [activeGame, setActiveGame] = useState(1);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [savingGame, setSavingGame] = useState<number | null>(null);
  const [savingViolation, setSavingViolation] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [violationPlayer, setViolationPlayer] = useState<Record<number, string>>({
    1: "Peserta 1", 2: "Peserta 1", 3: "Peserta 1",
  });
  const [violationDescription, setViolationDescription] = useState<Record<number, string>>({
    1: "", 2: "", 3: "",
  });

  const loadMatch = useCallback(async () => {
    try {
      setError("");
      const [detail, score, violation] = await Promise.all([
        apiFetch<{ data: Match }>(`/pertandingan/${id}`),
        apiFetch<{ data: Match }>(`/pertandingan/${id}/live-score`),
        apiFetch<{ data: Violation[] }>(`/pertandingan/${id}/pelanggaran`),
      ]);

      setMatch(detail.data);
      setGames([...(score.data.game_pertandingan || [])].sort(
        (a, b) => a.nomor_game - b.nomor_game,
      ));
      setViolations(violation.data || []);
    } catch (err) {
      console.error("GAGAL MEMUAT PERTANDINGAN:", err);
      setError(err instanceof Error ? err.message : "Gagal mengambil data pertandingan.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      if (user?.role !== "wasit" || !user?.id) {
        router.replace("/login");
      } else {
        setUserId(Number(user.id));
      }
    } catch {
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    if (userId !== null) loadMatch();
  }, [userId, loadMatch]);

  const assigned = match?.penugasan_wasit?.some(
    (w) => Number(w.wasit_id) === userId,
  );

  const player1 = match?.peserta1?.map(
    (p) => p.nama_panggilan || p.nama_lengkap,
  ).join(" / ") || "Peserta 1";

  const player2 = match?.peserta2?.map(
    (p) => p.nama_panggilan || p.nama_lengkap,
  ).join(" / ") || "Peserta 2";

  const getGame = (n: number) => games.find((g) => g.nomor_game === n);
  const getScore = (n: number) => {
    const g = getGame(n);
    return [g?.skor_peserta1 ?? 0, g?.skor_peserta2 ?? 0];
  };

  const winners = [1, 2, 3].map((n) => {
    const [a, b] = getScore(n);
    return getGame(n) ? getGameWinner(a, b) : 0;
  });

  const winner1 = winners.filter((w) => w === 1).length;
  const winner2 = winners.filter((w) => w === 2).length;
  const isFinished = match?.status_pertandingan === "selesai";
  const isOngoing = match?.status_pertandingan === "berlangsung";
  const matchDecided = winner1 >= 2 || winner2 >= 2;
  const matchWinner = winner1 !== winner2 && (isFinished || matchDecided)
    ? winner1 > winner2 ? player1 : player2
    : null;

  const gameAccess = {
    1: Boolean(getGame(1) || isOngoing),
    2: Boolean(getGame(2) || (winners[0] && isOngoing && !matchDecided)),
    3: Boolean(getGame(3) || (winners[0] && winners[1] && isOngoing && !matchDecided)),
  };

  useEffect(() => {
    if (!gameAccess[activeGame as keyof typeof gameAccess]) {
      const available = [1, 2, 3].find(
        (n) => gameAccess[n as keyof typeof gameAccess],
      );
      if (available) setActiveGame(available);
    }
  }, [activeGame, games, isOngoing, matchDecided]);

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
        body: JSON.stringify({ status_pertandingan: "berlangsung" }),
      });
      setActiveGame(1);
      setSuccess("Pertandingan berhasil dimulai!");
      await loadMatch();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memulai pertandingan.");
    } finally {
      setStarting(false);
    }
  };

  const handleAddPoint = async (game: number, participant: 1 | 2) => {
    if (!match || savingGame !== null) return;
    if (!isOngoing || matchDecided) {
      setError("Pertandingan sudah selesai. Skor hanya dapat dilihat.");
      return;
    }
    if (!gameAccess[game as keyof typeof gameAccess]) {
      setError("Game ini belum dapat diakses.");
      return;
    }

    const [a, b] = getScore(game);
    if (getGameWinner(a, b)) {
      setError("Game ini sudah selesai.");
      return;
    }

    const next1 = a + (participant === 1 ? 1 : 0);
    const next2 = b + (participant === 2 ? 1 : 0);

    if (next1 > 30 || next2 > 30) {
      setError("Skor maksimal adalah 30.");
      return;
    }
    if (next1 === 30 && next2 === 30) {
      setError("Skor 30-30 tidak valid.");
      return;
    }

    try {
      setSavingGame(game);
      setError("");
      setSuccess("");
      const response = await apiFetch<{ message?: string }>(
        `/pertandingan/${id}/live-score`,
        {
          method: "PUT",
          body: JSON.stringify({
            nomor_game: game,
            skor_peserta1: next1,
            skor_peserta2: next2,
          }),
        },
      );
      setSuccess(response.message || `Poin Game ${game} berhasil ditambahkan.`);
      await loadMatch();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambahkan poin.");
    } finally {
      setSavingGame(null);
    }
  };

  const handleAddViolation = async (game: number) => {
    const player = violationPlayer[game] === "Peserta 1"
      ? match?.peserta1?.[0]
      : match?.peserta2?.[0];
    const description = violationDescription[game]?.trim();

    if (savingViolation) return;
    if (!player) return setError("Data pemain tidak ditemukan.");
    if (!description) return setError("Keterangan pelanggaran wajib diisi.");
    if (!player.pendaftaran_id) {
      return setError("ID pendaftaran pemain tidak ditemukan. Periksa data peserta dari backend.");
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
          nomor_game: game,
        }),
      });
      setViolationDescription((prev) => ({ ...prev, [game]: "" }));
      await loadMatch();
      setSuccess("Catatan pelanggaran berhasil disimpan.");
    } catch (err) {
      console.error("GAGAL MENYIMPAN PELANGGARAN:", err);
      setError(err instanceof Error ? err.message : "Gagal menyimpan catatan pelanggaran.");
    } finally {
      setSavingViolation(false);
    }
  };

  const getViolationPlayerName = (playerId: number) =>
    [...(match?.peserta1 || []), ...(match?.peserta2 || [])].find(
      (p) => Number(p.pendaftaran_id) === Number(playerId),
    )?.nama_panggilan ||
    [...(match?.peserta1 || []), ...(match?.peserta2 || [])].find(
      (p) => Number(p.pendaftaran_id) === Number(playerId),
    )?.nama_lengkap || "Pemain";

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F7F9]">
      <Loader2 className="h-8 w-8 animate-spin text-[#243B4D]" />
    </div>
  );

  if (error && !match) return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F5F7F9] px-6">
      <p className="text-center text-sm text-red-600">{error}</p>
      <button onClick={() => router.back()} className="rounded-lg bg-[#243B4D] px-5 py-3 text-sm text-white">
        Kembali
      </button>
    </div>
  );

  if (!match) return null;

  if (!assigned) return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F5F7F9] px-6">
      <Flag className="h-10 w-10 text-[#8E0505]" />
      <h2 className="text-lg font-bold text-[#243B4D]">Akses Tidak Diizinkan</h2>
      <p className="text-center text-sm text-gray-500">
        Kamu tidak ditugaskan sebagai wasit pada pertandingan ini.
      </p>
      <button onClick={() => router.push("/wasit/dashboard")} className="rounded-lg bg-[#243B4D] px-5 py-3 text-sm text-white">
        Kembali ke Dashboard
      </button>
    </div>
  );

  const selectedGame = getGame(activeGame);
  const [score1, score2] = getScore(activeGame);
  const selectedWinner = getGameWinner(score1, score2);
  const editable = isOngoing && !matchDecided &&
    gameAccess[activeGame as keyof typeof gameAccess] && !selectedWinner;
  const currentViolations = violations.filter((v) => v.nomor_game === activeGame);

  const lockMessage = activeGame === 1
    ? "Mulai pertandingan terlebih dahulu untuk membuka Game 1."
    : activeGame === 2
      ? "Game 2 akan terbuka setelah Game 1 selesai."
      : "Game 3 terkunci karena salah satu peserta sudah unggul 2 game atau Game 2 belum selesai.";

  return (
    <main className="min-h-screen bg-[#F5F7F9]">
      <header className="bg-[#243B4D] text-white">
        <div className="mx-auto max-w-6xl px-5 py-5 md:px-8">
          <button onClick={() => router.push("/wasit/dashboard")} className="mb-5 flex items-center gap-2 text-sm text-white/70 hover:text-white">
            <ArrowLeft size={18} /> Kembali ke Dashboard
          </button>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-white/50">DETAIL PERTANDINGAN</p>
              <h1 className="mt-1 text-2xl font-bold">Pertandingan #{match.nomor_pertandingan}</h1>
              <p className="mt-2 text-sm text-white/65">{match.turnamen?.nama || "Turnamen"} · {match.babak}</p>
            </div>
            <span className={`w-fit rounded-md px-3 py-2 text-xs font-semibold ${
              isFinished ? "bg-green-500/20 text-green-200" :
              isOngoing ? "bg-blue-400/20 text-blue-100" : "bg-white/15 text-white"
            }`}>
              {statusLabel[match.status_pertandingan] || match.status_pertandingan}
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-5 px-5 py-6 md:px-8">
        {error && <Alert message={error} type="error" />}
        {success && <Alert message={success} type="success" />}

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <InfoCard icon={<Trophy size={18} />} label="Kategori" value={`${match.kelas_turnamen_id?.sektor || "-"} · ${match.kelas_turnamen_id?.kategori_usia || "-"}`} />
          <InfoCard icon={<Flag size={18} />} label="Babak" value={match.babak || "-"} />
          <InfoCard icon={<CalendarDays size={18} />} label="Tanggal" value={formatDate(match.tanggal_pertandingan)} />
          <InfoCard icon={<MapPin size={18} />} label="Lapangan" value={match.lapangan_id?.nama_lapangan || "Belum ditentukan"} />
        </section>

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <h2 className="border-b border-gray-200 px-5 py-4 text-sm font-bold text-[#243B4D]">Pemain Bertanding</h2>
          <div className="grid items-center gap-3 p-4 md:grid-cols-[1fr_auto_1fr]">
            <PlayerCard name={player1} number={1} />
            <p className="text-center text-sm font-black text-[#8E0505]">VS</p>
            <PlayerCard name={player2} number={2} />
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#243B4D]">Live Score</h2>
              <p className="mt-1 text-xs text-gray-400">Pengelolaan skor setiap game pertandingan</p>
            </div>
            <button onClick={loadMatch} className="flex w-fit items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-[#243B4D] hover:bg-gray-50">
              <RefreshCw size={14} /> Refresh Data
            </button>
          </div>

          <div className="p-5">
            <div className="mb-5 overflow-hidden rounded-lg border border-gray-200">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center bg-[#243B4D] px-4 py-3 text-white">
                <p className="truncate text-xs font-semibold">{player1}</p>
                <p className="px-3 text-[10px] font-bold text-white/50">GAME</p>
                <p className="truncate text-right text-xs font-semibold">{player2}</p>
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center px-4 py-3">
                <p className="text-2xl font-bold tabular-nums text-[#243B4D]">{winner1}</p>
                <p className="text-xs text-gray-400">VS</p>
                <p className="text-right text-2xl font-bold tabular-nums text-[#243B4D]">{winner2}</p>
              </div>
            </div>

            {matchDecided && (
              <Alert message={`${matchWinner} unggul 2 game. Game 3 tidak dapat dimainkan.`} type="success" />
            )}

            <div className="mb-5 grid grid-cols-3 gap-2">
              {[1, 2, 3].map((n) => {
                const unlocked = gameAccess[n as keyof typeof gameAccess];
                const winner = winners[n - 1];
                return (
                  <button key={n} disabled={!unlocked} onClick={() => { setActiveGame(n); setError(""); setSuccess(""); }}
                    className={`flex items-center justify-center gap-2 rounded-lg border px-2 py-3 text-xs font-bold transition sm:text-sm ${
                      activeGame === n ? "border-[#243B4D] bg-[#243B4D] text-white" :
                      unlocked ? "border-gray-200 bg-white text-[#243B4D] hover:bg-gray-50" :
                      "cursor-not-allowed border-gray-100 bg-gray-50 text-gray-300"
                    }`}>
                    {!unlocked ? <Lock size={13} /> : winner ? <CheckCircle2 size={14} /> : null}
                    GAME {n}
                  </button>
                );
              })}
            </div>

            {!gameAccess[activeGame as keyof typeof gameAccess] ? (
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-5 py-10 text-center">
                <Lock size={25} className="mx-auto mb-3 text-gray-400" />
                <h3 className="text-sm font-bold text-[#243B4D]">Game {activeGame} Terkunci</h3>
                <p className="mx-auto mt-2 max-w-md text-xs text-gray-500">{lockMessage}</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-gray-200">
                <div className="flex flex-col gap-2 border-b border-gray-200 bg-gray-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[#243B4D]">Game {activeGame}</h3>
                    <p className="mt-1 text-xs text-gray-500">
                      {selectedWinner ? `Pemenang: ${selectedWinner === 1 ? player1 : player2}` : editable ? "Pertandingan sedang berlangsung" : "Mode lihat skor"}
                    </p>
                  </div>
                  <span className={`w-fit rounded-md px-3 py-1.5 text-xs font-semibold ${
                    selectedWinner ? "bg-green-100 text-green-700" :
                    editable ? "bg-blue-100 text-blue-700" : "bg-gray-200 text-gray-600"
                  }`}>
                    {selectedWinner ? "Game Selesai" : editable ? "Sedang Berjalan" : "Lihat Saja"}
                  </span>
                </div>

                <div className="divide-y divide-gray-100">
                  <ScoreRow name={player1} score={score1} editable={editable} saving={savingGame !== null} onAdd={() => handleAddPoint(activeGame, 1)} />
                  <ScoreRow name={player2} score={score2} editable={editable} saving={savingGame !== null} onAdd={() => handleAddPoint(activeGame, 2)} />
                </div>

                <div className="border-t border-gray-200 p-4">
                  <div className="mb-4 flex items-center gap-2">
                    <AlertTriangle size={17} className="text-[#8E0505]" />
                    <h4 className="text-sm font-bold text-[#243B4D]">Catatan Pelanggaran</h4>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-[170px_1fr]">
                    <select value={violationPlayer[activeGame]} onChange={(e) => setViolationPlayer((p) => ({ ...p, [activeGame]: e.target.value }))} className="w-full rounded-lg border border-gray-200 bg-white px-3 py-3 text-sm text-gray-700 outline-none focus:border-[#243B4D]">
                      <option>Peserta 1</option>
                      <option>Peserta 2</option>
                    </select>
                    <input value={violationDescription[activeGame]} onChange={(e) => setViolationDescription((p) => ({ ...p, [activeGame]: e.target.value }))} placeholder="Masukkan keterangan pelanggaran..." className="w-full rounded-lg border border-gray-200 px-3 py-3 text-sm text-gray-700 outline-none focus:border-[#243B4D]" />
                  </div>

                  <button onClick={() => handleAddViolation(activeGame)} disabled={savingViolation} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#8E0505] py-3 text-sm font-semibold text-white hover:bg-[#720404] disabled:opacity-60">
                    {savingViolation ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                    Simpan Catatan
                  </button>

                  <div className="mt-5">
                    <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">Riwayat Pelanggaran Game {activeGame}</p>
                    {currentViolations.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-gray-200 px-4 py-6 text-center text-xs text-gray-400">Belum ada catatan pelanggaran.</div>
                    ) : currentViolations.map((v) => (
                      <div key={v.id} className="mb-2 rounded-lg border border-gray-200 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#243B4D]">{getViolationPlayerName(v.pemain_pendaftaran_id)}</span>
                          <span className="text-xs text-gray-400">{formatDate(v.waktu, true)}</span>
                        </div>
                        <p className="mt-2 break-words text-sm text-gray-600">{v.jenis_pelanggaran}</p>
                      </div>
                    ))}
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
                  <h3 className="text-sm font-bold text-green-800">Pertandingan Selesai</h3>
                  <p className="mt-1 text-xs text-green-700">Pemenang: {matchWinner || "Belum tersedia"}</p>
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-bold text-[#243B4D]">Informasi Penugasan Wasit</h2>
          <div className="space-y-2">
            {match.penugasan_wasit?.map((w, i) => (
              <div key={i} className="flex items-center justify-between rounded-lg bg-gray-50 p-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#243B4D]/10 p-2 text-[#243B4D]"><UserRound size={18} /></div>
                  <div>
                    <p className="text-sm font-semibold text-[#243B4D]">{w.nama}</p>
                    <p className="text-xs capitalize text-gray-500">{w.peran.replaceAll("_", " ")}</p>
                  </div>
                </div>
                {Number(w.wasit_id) === userId && <span className="rounded-md bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">Kamu</span>}
              </div>
            ))}
          </div>
        </section>

        {["belum_dimulai", "terjadwal"].includes(match.status_pertandingan) && (
          <button onClick={handleStart} disabled={starting} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#8E0505] py-4 text-sm font-bold text-white hover:bg-[#720404] disabled:opacity-60">
            {starting ? <Loader2 size={19} className="animate-spin" /> : <Play size={19} fill="currentColor" />}
            {starting ? "Memulai Pertandingan..." : "Mulai Pertandingan"}
          </button>
        )}

        {isOngoing && (
          <Alert message="Game selanjutnya akan terbuka setelah game sebelumnya selesai. Jika salah satu peserta sudah menang 2 game, Game 3 terkunci." type="info" />
        )}
      </div>
    </main>
  );
}

function Alert({ message, type }: { message: string; type: "error" | "success" | "info" }) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-700",
    success: "border-green-200 bg-green-50 text-green-700",
    info: "border-blue-200 bg-blue-50 text-blue-800",
  };
  return <div className={`mb-4 rounded-lg border p-3 text-sm ${styles[type]}`}>{message}</div>;
}

function InfoCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#243B4D]/10 text-[#243B4D]">{icon}</div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="mt-1 text-sm font-semibold text-[#243B4D]">{value}</p>
    </div>
  );
}

function PlayerCard({ name, number }: { name: string; number: number }) {
  return (
    <div className="rounded-lg bg-gray-50 p-4 text-center">
      <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#243B4D]/10 text-[#243B4D]"><UserRound size={20} /></div>
      <p className="text-xs text-gray-400">Peserta {number}</p>
      <p className="mt-1 text-sm font-bold text-[#243B4D]">{name}</p>
    </div>
  );
}

function ScoreRow({ name, score, editable, saving, onAdd }: {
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
        <p className="mt-1 truncate text-sm font-bold text-[#243B4D]">{name}</p>
      </div>
      <p className="min-w-12 text-center text-3xl font-black tabular-nums text-[#243B4D]">{score}</p>
      {editable ? (
        <button onClick={onAdd} disabled={saving} className="flex min-w-24 items-center justify-center gap-1.5 rounded-lg bg-[#243B4D] px-3 py-2.5 text-xs font-bold text-white hover:bg-[#314F65] disabled:opacity-50">
          {saving ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
          +1 Poin
        </button>
      ) : (
        <span className="min-w-24 text-center text-xs font-semibold text-gray-400">Lihat saja</span>
      )}
    </div>
  );
}

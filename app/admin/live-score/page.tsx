
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiSearch,
  FiRadio,
  FiEye,
  FiEyeOff,
  FiX,
  FiCalendar,
  FiMapPin,
  FiUser,
  FiActivity,
  FiAlertCircle,
  FiClock,
  FiSend,
} from "react-icons/fi";

import { apiFetch } from "@/lib/api";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { StatCard, type StatItem } from "@/components/admin/StatCard";

type Status = "terjadwal" | "berlangsung" | "selesai";
type PublicationStatus = "draft" | "published";

type Game = {
  id?: number;
  no_game: number;
  skor_peserta1: number | null;
  skor_peserta2: number | null;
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
  no_pertandingan: number;
  turnamen: string;
  sektor: string;
  kategori_usia: string;
  babak: string;
  peserta1: string;
  peserta2: string;
  peserta1_pendaftaran_id: number;
  peserta2_pendaftaran_id: number;
  wasit: string;
  status_pertandingan: Status;
  status_publikasi: PublicationStatus;
  tanggal_pertandingan: string;
  waktu_pertandingan: string;
  court: string;
  games: Game[];
  pelanggaran: Violation[];
};

type RawObject = Record<string, any>;

const statusInfo: Record<
  Status,
  { label: string; style: string; dot: string }
> = {
  terjadwal: {
    label: "Terjadwal",
    style: "bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  berlangsung: {
    label: "Berlangsung",
    style: "bg-red-50 text-red-700",
    dot: "bg-red-500",
  },
  selesai: {
    label: "Selesai",
    style: "bg-slate-100 text-slate-600",
    dot: "bg-slate-400",
  },
};

/* =========================
   HELPER RESPONSE API
========================= */

function getObject(response: any): RawObject {
  if (response?.data && !Array.isArray(response.data)) {
    return response.data;
  }

  return response || {};
}

function getRelation(value: any): RawObject {
  if (Array.isArray(value)) return value[0] || {};
  if (value && typeof value === "object") return value;
  return {};
}

function getPlayerName(value: any): string {
  if (!value) return "-";

  if (typeof value === "string") return value;

  if (Array.isArray(value)) {
    return (
      value
        .map((item) => getPlayerName(item))
        .filter((name) => name !== "-")
        .join(" / ") || "-"
    );
  }

  if (typeof value === "object") {
    const directName =
      value.nama ||
      value.nama_lengkap ||
      value.nama_peserta ||
      value.nama_atlet ||
      value.name ||
      value.nama_panggilan;

    if (directName) return String(directName);

    const nested =
      value.peserta ||
      value.pemain ||
      value.player ||
      value.pendaftaran ||
      value.peserta_pendaftaran;

    if (nested) return getPlayerName(nested);

    return "-";
  }

  return "-";
}

function getStatus(value: any): Status {
  const status = String(value || "").toLowerCase();

  if (status === "berlangsung" || status === "sedang_berlangsung") {
    return "berlangsung";
  }

  if (status === "selesai") {
    return "selesai";
  }

  return "terjadwal";
}

function getPublicationStatus(value: any): PublicationStatus {
  return String(value || "").toLowerCase() === "published"
    ? "published"
    : "draft";
}

function formatDate(value: string): string {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function getSectorLabel(value: any): string {
  const labels: Record<string, string> = {
    MS: "Tunggal Putra",
    WS: "Tunggal Putri",
    MD: "Ganda Putra",
    WD: "Ganda Putri",
    XD: "Ganda Campuran",
    "Tunggal Putra": "Tunggal Putra",
    "Tunggal Putri": "Tunggal Putri",
    "Ganda Putra": "Ganda Putra",
    "Ganda Putri": "Ganda Putri",
    "Ganda Campuran": "Ganda Campuran",
  };

  return labels[value] || value || "-";
}

function getGames(response: any, match: RawObject): Game[] {
  const data = getObject(response);

  const candidates = [
    response?.data,
    data?.games,
    data?.game_pertandingan,
    match?.game_pertandingan,
    match?.games,
  ];

  const gameData = candidates.find((item) => Array.isArray(item));

  if (!Array.isArray(gameData)) return [];

  return gameData
    .map((game: RawObject) => ({
      id: game.id ? Number(game.id) : undefined,
      no_game: Number(game.nomor_game || game.no_game || 0),
      skor_peserta1:
        game.skor_peserta1 === null ||
        game.skor_peserta1 === undefined
          ? null
          : Number(game.skor_peserta1),
      skor_peserta2:
        game.skor_peserta2 === null ||
        game.skor_peserta2 === undefined
          ? null
          : Number(game.skor_peserta2),
    }))
    .sort((a, b) => a.no_game - b.no_game);
}

function getRefereeName(assignments: any): string {
  if (!Array.isArray(assignments) || assignments.length === 0) {
    return "-";
  }

  const mainReferee =
    assignments.find((item) => item.peran === "wasit_utama") ||
    assignments[0];

  const referee = getRelation(
    mainReferee.wasit_id || mainReferee.wasit
  );

  return mainReferee.nama || referee.nama || referee.name || "-";
}

function mapMatch(item: RawObject): Match {
  const kelas = getRelation(item.kelas_turnamen_id);

  const turnamen = getRelation(
    item.turnamen ||
      kelas.turnamen_id ||
      item.turnamen_id
  );

  const lapangan = getRelation(
    item.lapangan_id || item.lapangan
  );

  const peserta1 =
    item.peserta1 ||
    item.peserta1_pendaftaran_id ||
    item.peserta_1 ||
    null;

  const peserta2 =
    item.peserta2 ||
    item.peserta2_pendaftaran_id ||
    item.peserta_2 ||
    null;

  const assignments =
    item.penugasan_wasit ||
    item.penugasanWasit ||
    [];

  const violations = Array.isArray(item.riwayat_pelanggaran)
    ? item.riwayat_pelanggaran
    : [];

  return {
    id: Number(item.id),

    no_pertandingan: Number(
      item.nomor_pertandingan ||
        item.no_pertandingan ||
        item.id
    ),

    turnamen: turnamen.nama || item.nama_turnamen || "-",

    sektor: getSectorLabel(
      kelas.sektor || item.sektor
    ),

    kategori_usia:
      kelas.kategori_usia || item.kategori_usia || "-",

    babak: item.babak || "-",

    peserta1: getPlayerName(peserta1),
    peserta2: getPlayerName(peserta2),

    peserta1_pendaftaran_id: Number(
      item.peserta1_pendaftaran_id || 0
    ),

    peserta2_pendaftaran_id: Number(
      item.peserta2_pendaftaran_id || 0
    ),

    wasit: getRefereeName(assignments),

    status_pertandingan: getStatus(
      item.status_pertandingan
    ),

    status_publikasi: getPublicationStatus(
      item.status_publikasi
    ),

    tanggal_pertandingan:
      item.tanggal_pertandingan || "",

    waktu_pertandingan:
      item.waktu_pertandingan || "",

    court:
      lapangan.nama_lapangan ||
      lapangan.nama ||
      "-",

    games: getGames(null, item),

    pelanggaran: violations.map((value: any) => ({
      id: Number(value.id),
      pemain_pendaftaran_id: Number(
        value.pemain_pendaftaran_id
      ),
      jenis_pelanggaran: String(
        value.jenis_pelanggaran || ""
      ),
      nomor_game: Number(value.nomor_game || 0),
      waktu: String(value.waktu || ""),
    })),
  };
}

/* =========================
   MAIN PAGE
========================= */

export default function AdminLiveScorePage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("semua");
  const [selected, setSelected] = useState<Match | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  /* =========================
     FETCH MATCHES
  ========================= */

  const fetchMatches = useCallback(async (isRefresh = false) => {
    try {
      setError("");

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await apiFetch<any>("/pertandingan");

      console.log("DATA PERTANDINGAN:", response);

      const data = Array.isArray(response)
        ? response
        : response?.data?.data ??
          response?.data ??
          [];

      setMatches(
        Array.isArray(data) ? data.map(mapMatch) : []
      );
    } catch (error: any) {
      console.error("GAGAL FETCH PERTANDINGAN:", error);

      setError(
        error?.message || "Gagal memuat data pertandingan."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  /* =========================
     PUBLISH MATCH
  ========================= */

  async function handlePublish(match: Match) {
    if (match.status_publikasi === "published") return;

    const confirmed = window.confirm(
      `Publikasikan pertandingan Match #${match.no_pertandingan} ke publik?`
    );

    if (!confirmed) return;

    try {
      setPublishingId(match.id);

      await apiFetch(
        `/pertandingan/${match.id}/publish`,
        {
          method: "PATCH",
        }
      );

      await fetchMatches();

      setSelected((current) =>
        current?.id === match.id
          ? {
              ...current,
              status_publikasi: "published",
            }
          : current
      );

      window.alert("Pertandingan berhasil dipublikasikan.");
    } catch (err: any) {
      console.error("Gagal mempublikasikan pertandingan:", err);

      window.alert(
        err?.message || "Gagal mempublikasikan pertandingan."
      );
    } finally {
      setPublishingId(null);
    }
  }

  /* =========================
     STATISTICS
  ========================= */

  const stats: StatItem[] = [
    {
      label: "Total Pertandingan",
      value: loading ? "..." : matches.length,
      description: "Semua pertandingan",
      icon: <FiActivity size={22} />,
      variant: "blue",
    },
    {
      label: "Sedang Berlangsung",
      value: loading
        ? "..."
        : matches.filter(
            (match) =>
              match.status_pertandingan === "berlangsung"
          ).length,
      description: "Pertandingan sedang berjalan",
      icon: <FiRadio size={22} />,
      variant: "pink",
    },
    {
      label: "Tampil ke Publik",
      value: loading
        ? "..."
        : matches.filter(
            (match) =>
              match.status_publikasi === "published"
          ).length,
      description: "Pertandingan yang dipublikasikan",
      icon: <FiEye size={22} />,
      variant: "green",
    },
  ];

  /* =========================
     SEARCH & FILTER
  ========================= */

  const filtered = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return matches.filter((match) => {
      const searchable = [
        match.no_pertandingan,
        match.turnamen,
        match.sektor,
        match.kategori_usia,
        match.peserta1,
        match.peserta2,
        match.wasit,
        match.court,
        match.babak,
      ]
        .join(" ")
        .toLowerCase();

      const matchSearch = searchable.includes(keyword);

      const matchStatus =
        filter === "semua" ||
        match.status_pertandingan === filter;

      return matchSearch && matchStatus;
    });
  }, [matches, search, filter]);

  /* =========================
     RENDER
  ========================= */

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F5F7F9]">
      <AdminSidebar />

      <main
        className="
          ml-0 min-h-screen w-full min-w-0
          px-4 pb-8 pt-[76px]
          sm:px-6
          lg:ml-[260px] lg:w-[calc(100%-260px)] lg:px-8 lg:py-8
          xl:ml-[280px] xl:w-[calc(100%-280px)] xl:px-10
        "
      >
        <div className="mx-auto w-full min-w-0 max-w-[1500px]">

          {/* HEADER */}
          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold text-[#243B4D] sm:text-3xl">
                Live Score
              </h1>

              <p className="mt-2 text-sm leading-6 text-[#8493A1]">
                Kelola publikasi skor pertandingan dari wasit.
              </p>
            </div>
          </header>

          {/* STATISTICS */}
          <section className="mt-6 sm:mt-7">
            <StatCard items={stats} />
          </section>

          {/* ERROR */}
          {error && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
              <FiAlertCircle className="mt-0.5 shrink-0 text-red-600" />

              <div className="min-w-0">
                <p className="text-sm font-semibold text-red-700">
                  Gagal memuat data
                </p>

                <p className="mt-1 break-words text-xs text-red-600">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={() => fetchMatches()}
                  className="mt-2 text-xs font-semibold text-red-700 underline"
                >
                  Coba lagi
                </button>
              </div>
            </div>
          )}

          {/* TABLE CONTAINER */}
          <section className="mt-6 min-w-0 rounded-2xl border border-[#E6EAEE] bg-white p-4 shadow-sm sm:mt-8 sm:p-5">

            {/* TABLE HEADER */}
            <div className="flex min-w-0 flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#243B4D]">
                  Daftar Live Score
                </h2>

                <p className="mt-1 text-xs leading-5 text-[#8997A5]">
                  Menampilkan {filtered.length} dari {matches.length} pertandingan
                </p>
              </div>

              {/* SEARCH & FILTER */}
              <div className="grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_170px] lg:w-auto lg:min-w-[470px]">
                <div className="relative min-w-0">
                  <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA7B3]" />

                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari pertandingan, pemain, wasit..."
                    className="h-10 w-full min-w-0 rounded-lg border border-[#E2E7EB] bg-white pl-9 pr-3 text-xs outline-none transition focus:border-[#914747]"
                  />
                </div>

                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="h-10 w-full min-w-0 rounded-lg border border-[#E2E7EB] bg-white px-3 text-xs text-[#536A7E] outline-none transition focus:border-[#914747]"
                >
                  <option value="semua">Semua Status</option>
                  <option value="terjadwal">Terjadwal</option>
                  <option value="berlangsung">Berlangsung</option>
                  <option value="selesai">Selesai</option>
                </select>
              </div>
            </div>

            {/* TABLE */}
            <div className="mt-5 min-w-0 overflow-hidden rounded-xl border border-[#E6EAEE]">
              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-[1000px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[#243B4D] text-[10px] font-semibold uppercase tracking-wide text-white">
                      <th className="whitespace-nowrap px-5 py-4">
                        Pertandingan
                      </th>
                      <th className="whitespace-nowrap px-5 py-4">
                        Turnamen / Sektor
                      </th>
                      <th className="whitespace-nowrap px-5 py-4">
                        Pemain
                      </th>
                      <th className="whitespace-nowrap px-5 py-4">
                        Wasit
                      </th>
                      <th className="whitespace-nowrap px-5 py-4">
                        Status
                      </th>
                      <th className="whitespace-nowrap px-5 py-4">
                        Publik
                      </th>
                      <th className="whitespace-nowrap px-5 py-4 text-center">
                        Aksi
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {loading ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-5 py-16 text-center text-sm text-[#8997A5]"
                        >
                          Memuat data pertandingan...
                        </td>
                      </tr>
                    ) : filtered.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-5 py-16">
                          <div className="text-center">
                            <FiSearch className="mx-auto text-2xl text-[#B6C0C9]" />

                            <p className="mt-3 text-sm font-semibold text-[#536A7E]">
                              Pertandingan tidak ditemukan
                            </p>

                            <p className="mt-1 text-xs text-[#9AA7B3]">
                              Belum ada pertandingan sesuai pencarian.
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filtered.map((match) => (
                        <tr
                          key={match.id}
                          className="border-b border-[#EDF0F2] transition last:border-b-0 hover:bg-[#FAFBFC]"
                        >
                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-[#243B4D]">
                              Match{" "}
                              {String(match.no_pertandingan).padStart(2, "0")}
                            </p>

                            <p className="mt-1 text-xs text-[#8A98A6]">
                              {match.babak}
                            </p>
                          </td>

                          <td className="max-w-[230px] px-5 py-4">
                            <p className="text-sm font-medium text-[#455B6B]">
                              {match.turnamen}
                            </p>

                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              <span className="rounded-md bg-[#F3E9E9] px-2 py-1 text-[10px] font-medium text-[#914747]">
                                {match.sektor}
                              </span>

                              <span className="rounded-md bg-[#EDF2F6] px-2 py-1 text-[10px] font-medium text-[#536A7E]">
                                {match.kategori_usia}
                              </span>
                            </div>
                          </td>

                          <td className="max-w-[250px] px-5 py-4">
                            <p className="text-sm font-medium text-[#455B6B]">
                              {match.peserta1}
                            </p>

                            <p className="my-1 text-[10px] font-semibold text-[#B1BBC4]">
                              VS
                            </p>

                            <p className="text-sm font-medium text-[#455B6B]">
                              {match.peserta2}
                            </p>

                            {match.games.length > 0 && (
                              <p className="mt-2 text-[10px] font-semibold text-[#914747]">
                                {match.games.length} game tercatat
                              </p>
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2 text-xs text-[#536A7E]">
                              <FiUser className="shrink-0 text-[#9AA7B3]" />
                              <span>{match.wasit}</span>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge status={match.status_pertandingan} />
                          </td>

                          <td className="px-5 py-4">
                            <PublicationBadge
                              published={
                                match.status_publikasi === "published"
                              }
                            />
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => setSelected(match)}
                                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E7EB] px-3 text-xs font-medium text-[#536A7E] transition hover:border-[#914747] hover:text-[#914747]"
                              >
                                <FiEye size={14} />
                                Detail
                              </button>

                              {match.status_publikasi !== "published" && (
                                <button
                                  type="button"
                                  onClick={() => handlePublish(match)}
                                  disabled={publishingId === match.id}
                                  title="Publikasikan pertandingan"
                                  className="flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#8E0505] px-3 text-xs font-semibold text-white transition hover:bg-[#740404] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <FiSend size={13} />

                                  {publishingId === match.id
                                    ? "..."
                                    : "Publish"}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* TABLE FOOTER */}
            {!loading && filtered.length > 0 && (
              <p className="mt-3 text-[11px] text-[#9AA7B3]">
                Geser tabel ke samping untuk melihat seluruh kolom.
              </p>
            )}
          </section>
        </div>
      </main>

      {/* DETAIL MODAL */}
      {selected && (
        <DetailModal
          match={selected}
          publishing={publishingId === selected.id}
          onPublish={() => handlePublish(selected)}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

/* =========================
   STATUS BADGE
========================= */

function StatusBadge({ status }: { status: Status }) {
  const config = statusInfo[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[10px] font-semibold ${config.style}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

function PublicationBadge({ published }: { published: boolean }) {
  return published ? (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-700">
      <FiRadio size={11} />
      Published
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1.5 text-[10px] font-semibold text-slate-500">
      <FiEyeOff size={11} />
      Draft
    </span>
  );
}

/* =========================
   DETAIL MODAL
========================= */

function DetailModal({
  match,
  onClose,
  onPublish,
  publishing,
}: {
  match: Match;
  onClose: () => void;
  onPublish: () => void;
  publishing: boolean;
}) {
  const isPublished = match.status_publikasi === "published";

  return (
    <div
      className="
        fixed inset-0 z-[100]
        flex items-start justify-center
        overflow-y-auto bg-black/40
        p-3 pt-4
        sm:items-center sm:p-4
        lg:pl-[260px]
        xl:pl-[280px]
      "
      onClick={onClose}
    >
      <div
        className="
          my-auto flex w-full max-w-[620px] flex-col
          overflow-hidden rounded-xl bg-white shadow-xl
          max-h-[calc(100dvh-2rem)]
          sm:max-h-[90vh]
        "
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#EDF0F2] px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#914747]">
              Match #{String(match.no_pertandingan).padStart(2, "0")}
            </p>

            <h2 className="mt-1 text-lg font-bold text-[#243B4D]">
              Detail Pertandingan
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="ml-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#64788A] transition hover:bg-[#F2F4F6]"
          >
            <FiX size={18} />
          </button>
        </div>

        {/* CONTENT */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">

          {/* TOURNAMENT */}
          <div>
            <p className="text-xs text-[#8997A5]">
              Turnamen
            </p>

            <p className="mt-1 break-words text-sm font-semibold text-[#243B4D]">
              {match.turnamen}
            </p>

            <div className="mt-2 flex flex-wrap gap-2">
              <span className="rounded-md bg-[#F3E9E9] px-2.5 py-1 text-[11px] font-medium text-[#914747]">
                {match.sektor}
              </span>

              <span className="rounded-md bg-[#EDF2F6] px-2.5 py-1 text-[11px] font-medium text-[#536A7E]">
                {match.kategori_usia}
              </span>

              <span className="rounded-md bg-[#F3F4F5] px-2.5 py-1 text-[11px] text-[#64788A]">
                {match.babak}
              </span>
            </div>
          </div>

          {/* PLAYERS */}
          <div className="rounded-xl border border-[#E8EBEF] p-3 sm:p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3">
              <div className="min-w-0 text-center">
                <p className="text-[10px] text-[#9AA7B3]">
                  PEMAIN 1
                </p>

                <p className="mt-2 break-words text-xs font-semibold text-[#243B4D] sm:text-sm">
                  {match.peserta1}
                </p>
              </div>

              <span className="rounded-md bg-[#F1F3F5] px-2.5 py-1.5 text-[10px] font-bold text-[#9AA7B3] sm:px-3 sm:text-[11px]">
                VS
              </span>

              <div className="min-w-0 text-center">
                <p className="text-[10px] text-[#9AA7B3]">
                  PEMAIN 2
                </p>

                <p className="mt-2 break-words text-xs font-semibold text-[#243B4D] sm:text-sm">
                  {match.peserta2}
                </p>
              </div>
            </div>
          </div>

          {/* STATUS */}
          <div className="flex flex-wrap items-center gap-5">
            <div>
              <p className="mb-1.5 text-xs text-[#8997A5]">
                Status pertandingan
              </p>

              <StatusBadge status={match.status_pertandingan} />
            </div>

            <div>
              <p className="mb-1.5 text-xs text-[#8997A5]">
                Publikasi
              </p>

              <PublicationBadge published={isPublished} />
            </div>
          </div>

          {/* SCORES */}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-[#243B4D]">
              Skor Pertandingan
            </h3>

            {match.games.length === 0 ? (
              <p className="rounded-lg bg-[#F7F8FA] px-4 py-5 text-center text-xs text-[#8997A5]">
                Skor belum dikirim oleh wasit.
              </p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-[#E8EBEF]">
                <div className="grid grid-cols-3 bg-[#F5F7F9] px-3 py-3 text-xs font-semibold text-[#536A7E] sm:px-4">
                  <span>Game</span>
                  <span className="text-center">Pemain 1</span>
                  <span className="text-center">Pemain 2</span>
                </div>

                {match.games.map((game) => (
                  <div
                    key={game.id || game.no_game}
                    className="grid grid-cols-3 border-t border-[#EDF0F2] px-3 py-3 text-sm sm:px-4"
                  >
                    <span className="text-xs text-[#536A7E]">
                      Game {game.no_game}
                    </span>

                    <span className="text-center font-semibold text-[#243B4D]">
                      {game.skor_peserta1 ?? "-"}
                    </span>

                    <span className="text-center font-semibold text-[#243B4D]">
                      {game.skor_peserta2 ?? "-"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* VIOLATIONS */}
          <div>
            <div className="mb-2 flex items-center gap-2">
              <FiAlertCircle className="text-[#914747]" size={15} />

              <h3 className="text-sm font-semibold text-[#243B4D]">
                Pelanggaran
              </h3>

              {match.pelanggaran.length > 0 && (
                <span className="rounded-full bg-[#F3E9E9] px-2 py-0.5 text-[10px] font-semibold text-[#914747]">
                  {match.pelanggaran.length}
                </span>
              )}
            </div>

            {match.pelanggaran.length === 0 ? (
              <p className="rounded-lg bg-[#F7F8FA] px-4 py-3 text-xs text-[#8997A5]">
                Tidak ada pelanggaran yang tercatat.
              </p>
            ) : (
              <div className="space-y-2">
                {match.pelanggaran.map((item, index) => {
                  const playerName =
                    item.pemain_pendaftaran_id ===
                    match.peserta1_pendaftaran_id
                      ? match.peserta1
                      : item.pemain_pendaftaran_id ===
                          match.peserta2_pendaftaran_id
                        ? match.peserta2
                        : "Pemain tidak diketahui";

                  return (
                    <div
                      key={item.id || index}
                      className="rounded-lg bg-[#FAF5F2] px-3 py-3"
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-xs font-semibold text-[#914747]">
                          {index + 1}.
                        </span>

                        <div className="min-w-0 flex-1">
                          <p className="break-words text-xs font-semibold leading-5 text-[#725B55]">
                            {item.jenis_pelanggaran}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-2">
                            <span className="max-w-full break-words rounded-md bg-white px-2 py-1 text-[10px] text-[#64788A]">
                              {playerName}
                            </span>

                            <span className="rounded-md bg-white px-2 py-1 text-[10px] text-[#64788A]">
                              Game {item.nomor_game}
                            </span>

                            {item.waktu && (
                              <span className="rounded-md bg-white px-2 py-1 text-[10px] text-[#64788A]">
                                {new Date(item.waktu).toLocaleString(
                                  "id-ID",
                                  {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* MATCH INFORMATION */}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-[#243B4D]">
              Informasi Pertandingan
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Info
                label="Wasit"
                value={match.wasit}
                icon={<FiUser />}
              />

              <Info
                label="Court"
                value={match.court}
                icon={<FiMapPin />}
              />

              <Info
                label="Tanggal"
                value={formatDate(match.tanggal_pertandingan)}
                icon={<FiCalendar />}
              />

              <Info
                label="Waktu"
                value={match.waktu_pertandingan || "-"}
                icon={<FiClock />}
              />
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#EDF0F2] p-4 sm:flex-row sm:items-center sm:justify-between">
          {!isPublished ? (
            <button
              type="button"
              onClick={onPublish}
              disabled={publishing}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#8E0505] px-4 text-xs font-semibold text-white transition hover:bg-[#740404] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              <FiSend />

              {publishing ? "Memublikasikan..." : "Publikasikan"}
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <FiRadio />
              Pertandingan sudah dipublikasikan
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="h-10 w-full rounded-lg border border-[#E2E7EB] px-5 text-xs font-semibold text-[#536A7E] transition hover:bg-[#F5F7F9] sm:w-auto"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================
   INFORMATION ITEM
========================= */

function Info({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-lg bg-[#F7F8FA] p-3">
      <div className="flex items-center gap-2 text-[#8997A5]">
        {icon}
        <p className="text-[11px]">{label}</p>
      </div>

      <p className="mt-2 break-words text-xs font-semibold text-[#354B5A]">
        {value}
      </p>
    </div>
  );
}

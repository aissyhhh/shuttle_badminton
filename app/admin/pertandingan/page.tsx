
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiAward,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiEye,
  FiMapPin,
  FiSearch,
  FiSettings,
  FiTrash2,
  FiUser,
  FiSend,
  FiActivity,
} from "react-icons/fi";

import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { StatCard, type StatItem } from "@/components/admin/StatCard";
import { Table, type TableColumn } from "@/components/admin/Table";
import { MatchDetailModal } from "@/components/admin/MatchDetailModal";
import { MatchScheduleModal } from "@/components/admin/MatchScheduleModal";
import { apiFetch } from "@/lib/api";

type MatchStatus = "terjadwal" | "berlangsung" | "selesai";
type PublicationStatus = "draft" | "published";

type RefereeAssignment = {
  wasit_id: number;
  nama: string;
  peran: "wasit_utama" | "service_judge" | "hakim_garis";
};

export type MatchGame = {
  id: number;
  nomor_game: number;
  skor_peserta1: number | null;
  skor_peserta2: number | null;
};

export type MatchViolation = {
  id: number;
  pemain_pendaftaran_id: number;
  jenis_pelanggaran: string;
  nomor_game: number;
  waktu: string;
};

export type Match = {
  id: number;
  no_pertandingan: number;
  turnamen: string;
  sektor: string;
  kategori_usia: string;
  babak: string;
  peserta1: string;
  peserta2: string;
  peserta1_pendaftaran_id: number | null;
  peserta2_pendaftaran_id: number | null;
  wasit: string[];
  penugasan_wasit: RefereeAssignment[];
  tanggal: string;
  waktu: string;
  court: string;
  lapangan_id: number | null;
  status: MatchStatus;
  status_publikasi: PublicationStatus;
  games: MatchGame[];
  pelanggaran: MatchViolation[];
};

const sektorLabel: Record<string, string> = {
  MS: "Tunggal Putra",
  WS: "Tunggal Putri",
  MD: "Ganda Putra",
  WD: "Ganda Putri",
  XD: "Ganda Campuran",
};

const statusConfig = {
  terjadwal: {
    label: "Terjadwal",
    style: "bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  berlangsung: {
    label: "Berlangsung",
    style: "bg-[#8E0505]/10 text-[#8E0505]",
    dot: "bg-[#8E0505]",
  },
  selesai: {
    label: "Selesai",
    style: "bg-[#243B4D]/10 text-[#243B4D]",
    dot: "bg-[#243B4D]",
  },
};

const getArray = (res: any): any[] =>
  Array.isArray(res)
    ? res
    : Array.isArray(res?.data)
      ? res.data
      : [];

const getRelation = (value: any) =>
  Array.isArray(value)
    ? value[0] || null
    : value && typeof value === "object"
      ? value
      : null;

function getPlayerName(value: any): string {
  if (!value) return "Menunggu peserta";

  if (Array.isArray(value)) {
    return (
      value
        .map(getPlayerName)
        .filter((v) => v !== "Menunggu peserta")
        .join(" / ") || "Menunggu peserta"
    );
  }

  if (typeof value === "string") return value;

  if (typeof value === "object") {
    const nested =
      value.peserta ||
      value.pemain ||
      value.player ||
      value.pendaftaran;

    if (nested) return getPlayerName(nested);

    return (
      value.nama ||
      value.nama_peserta ||
      value.nama_lengkap ||
      value.nama_atlet ||
      value.name ||
      "Menunggu peserta"
    );
  }

  return "Menunggu peserta";
}

function mapMatch(item: any): Match {
  const kelas = getRelation(item.kelas_turnamen_id);
  const turnamen =
    getRelation(item.turnamen) ||
    getRelation(kelas?.turnamen_id);

  const lapangan =
    getRelation(item.lapangan_id) ||
    getRelation(item.lapangan);

  const assignments = (
    Array.isArray(item.penugasan_wasit)
      ? item.penugasan_wasit
      : []
  ).map((t: any) => ({
    wasit_id: Number(
      getRelation(t.wasit_id)?.id || t.wasit_id
    ),
    nama:
      t.nama ||
      t.name ||
      getRelation(t.wasit_id)?.nama ||
      "Wasit",
    peran: t.peran,
  }));

  const games: MatchGame[] = Array.isArray(item.game_pertandingan)
    ? item.game_pertandingan.map((game: any) => ({
        id: Number(game.id),
        nomor_game: Number(game.nomor_game),
        skor_peserta1:
          game.skor_peserta1 != null
            ? Number(game.skor_peserta1)
            : null,
        skor_peserta2:
          game.skor_peserta2 != null
            ? Number(game.skor_peserta2)
            : null,
      }))
    : [];

  const pelanggaran: MatchViolation[] = Array.isArray(
    item.riwayat_pelanggaran
  )
    ? item.riwayat_pelanggaran.map((v: any) => ({
        id: Number(v.id),
        pemain_pendaftaran_id: Number(v.pemain_pendaftaran_id),
        jenis_pelanggaran: v.jenis_pelanggaran || "-",
        nomor_game: Number(v.nomor_game),
        waktu: v.waktu || "",
      }))
    : [];

  return {
    id: Number(item.id),
    no_pertandingan: Number(
      item.nomor_pertandingan ||
        item.no_pertandingan ||
        item.id
    ),
    turnamen: turnamen?.nama || "Turnamen",
    sektor: kelas?.sektor || item.sektor || "-",
    kategori_usia: kelas?.kategori_usia || item.kategori_usia || "-",
    babak: item.babak || "-",
    peserta1: getPlayerName(item.peserta1),
    peserta2: getPlayerName(item.peserta2),
    peserta1_pendaftaran_id: item.peserta1_pendaftaran_id
      ? Number(item.peserta1_pendaftaran_id)
      : null,
    peserta2_pendaftaran_id: item.peserta2_pendaftaran_id
      ? Number(item.peserta2_pendaftaran_id)
      : null,
    wasit: assignments.map((a: RefereeAssignment) => a.nama),
    penugasan_wasit: assignments,
    tanggal: item.tanggal_pertandingan || item.tanggal || "",
    waktu: item.waktu_pertandingan || item.waktu || "",
    court:
      lapangan?.nama_lapangan ||
      lapangan?.nama ||
      lapangan?.nomor_lapangan ||
      "-",
    lapangan_id: lapangan?.id ? Number(lapangan.id) : null,
    status:
      item.status_pertandingan === "berlangsung"
        ? "berlangsung"
        : item.status_pertandingan === "selesai"
          ? "selesai"
          : "terjadwal",
    status_publikasi:
      item.status_publikasi === "published"
        ? "published"
        : "draft",
    games,
    pelanggaran,
  };
}

const formatDate = (date?: string) => {
  if (!date) return "-";

  const parsed = new Date(`${date.slice(0, 10)}T00:00:00`);

  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const formatTime = (time?: string) =>
  time ? time.slice(0, 5) : "-";

export default function AdminMatchesPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("semua");

  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [scheduleMatch, setScheduleMatch] = useState<Match | null>(null);
  const [deleteMatch, setDeleteMatch] = useState<Match | null>(null);

  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const fetchMatches = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiFetch<any>("/pertandingan");
      setMatches(getArray(response).map(mapMatch));
    } catch (e: any) {
      setError(e.message || "Gagal mengambil data pertandingan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  async function handlePublish(match: Match) {
    if (
      match.status_publikasi === "published" ||
      publishingId !== null
    ) return;

    if (
      !window.confirm(
        `Publikasikan Match #${String(match.no_pertandingan).padStart(2, "0")}?`
      )
    ) return;

    try {
      setPublishingId(match.id);

      await apiFetch(`/pertandingan/${match.id}/publish`, {
        method: "PATCH",
      });

      alert("Pertandingan berhasil dipublikasikan!");
      await fetchMatches();
    } catch (e: any) {
      alert(e.message || "Gagal mempublikasikan pertandingan.");
    } finally {
      setPublishingId(null);
    }
  }

  async function handleDelete() {
    if (!deleteMatch) return;

    try {
      setDeleting(true);

      await apiFetch(`/pertandingan/${deleteMatch.id}`, {
        method: "DELETE",
      });

      setMatches((prev) =>
        prev.filter((m) => m.id !== deleteMatch.id)
      );

      setDeleteMatch(null);
      alert("Pertandingan berhasil dihapus.");
    } catch (e: any) {
      alert(e.message || "Gagal menghapus pertandingan.");
    } finally {
      setDeleting(false);
    }
  }

  const stats: StatItem[] = [
  {
    label: "Total Pertandingan",
    value: matches.length,
    description: "Seluruh pertandingan",
    icon: <FiAward size={22} />,
    variant: "blue",
  },
  {
    label: "Terjadwal",
    value: matches.filter((m) => m.status === "terjadwal").length,
    description: "Menunggu dimulai",
    icon: <FiClock size={22} />,
    variant: "yellow",
  },
  {
    label: "Berlangsung",
    value: matches.filter((m) => m.status === "berlangsung").length,
    description: "Sedang dimainkan",
    icon: <FiActivity size={22} />,
    variant: "pink",
  },
  {
    label: "Selesai",
    value: matches.filter((m) => m.status === "selesai").length,
    description: "Pertandingan berakhir",
    icon: <FiCheckCircle size={22} />,
    variant: "green",
  },
];

  const filteredMatches = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return matches.filter((m) => {
      const text = [
        m.no_pertandingan,
        m.turnamen,
        m.sektor,
        sektorLabel[m.sektor],
        m.kategori_usia,
        m.babak,
        m.peserta1,
        m.peserta2,
        m.wasit.join(" "),
        m.court,
      ].join(" ").toLowerCase();

      return (
        text.includes(keyword) &&
        (filter === "semua" || m.status === filter)
      );
    });
  }, [matches, search, filter]);

  const columns: TableColumn<Match>[] = [
    {
      key: "no_pertandingan",
      label: "Pertandingan",
      className: "min-w-[150px]",
      render: (m) => (
        <div>
          <p className="font-bold text-[#243B4D]">
            Match #{String(m.no_pertandingan).padStart(2, "0")}
          </p>
          <p className="mt-1 text-xs text-[#8A98A6]">{m.babak}</p>
        </div>
      ),
    },
    {
      key: "turnamen",
      label: "Turnamen / Sektor",
      className: "min-w-[190px]",
      render: (m) => (
        <div>
          <p className="font-semibold text-[#354B5A]">{m.turnamen}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="rounded-md bg-[#F3E9E9] px-2 py-1 text-[10px] font-semibold text-[#914747]">
              {sektorLabel[m.sektor] || m.sektor}
            </span>
            <span className="rounded-md bg-[#EDF2F6] px-2 py-1 text-[10px] font-semibold text-[#536A7E]">
              {m.kategori_usia}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "peserta",
      label: "Pemain Bertanding",
      className: "min-w-[210px]",
      render: (m) => (
        <div className="text-xs text-[#354B5A]">
          <p>{m.peserta1}</p>
          <p className="my-1 text-[10px] font-bold text-gray-400">VS</p>
          <p>{m.peserta2}</p>
        </div>
      ),
    },
    {
      key: "wasit",
      label: "Penugasan Wasit",
      className: "min-w-[170px]",
      render: (m) =>
        m.wasit.length ? (
          <div className="space-y-2">
            {m.wasit.map((nama, i) => (
              <div
                key={i}
                className="flex items-center gap-2 text-xs text-[#536A7E]"
              >
                <FiUser />
                {nama}
              </div>
            ))}
          </div>
        ) : (
          <span className="text-xs text-gray-400">Belum ditugaskan</span>
        ),
    },
    {
      key: "jadwal",
      label: "Jadwal / Court",
      className: "min-w-[170px]",
      render: (m) => (
        <div className="space-y-2 text-xs text-[#536A7E]">
          <p className="flex items-center gap-2">
            <FiCalendar className="shrink-0 text-[#914747]" />
            {formatDate(m.tanggal)}
          </p>
          <p className="flex items-center gap-2">
            <FiClock className="shrink-0 text-[#914747]" />
            {formatTime(m.waktu)}
          </p>
          <p className="flex items-center gap-2">
            <FiMapPin className="shrink-0 text-[#914747]" />
            {m.court}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      className: "min-w-[150px]",
      render: (m) => (
        <div className="space-y-2">
          <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-semibold ${statusConfig[m.status].style}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusConfig[m.status].dot}`} />
            {statusConfig[m.status].label}
          </span>
          <p
            className={`text-[10px] font-semibold ${
              m.status_publikasi === "published"
                ? "text-[#243B4D]"
                : "text-amber-600"
            }`}
          >
            {m.status_publikasi === "published"
              ? "✓ Sudah Dipublish"
              : "● Belum Dipublish"}
          </p>
        </div>
      ),
    },
    {
      key: "aksi",
      label: "Aksi",
      className: "min-w-[190px] text-center",
      render: (m) => (
        <div className="flex items-center justify-center gap-3">
          {m.status_publikasi === "published" ? (
            <span title="Sudah dipublikasikan" className="text-[#243B4D]">
              <FiCheckCircle size={18} />
            </span>
          ) : (
            <button
              type="button"
              title="Publish pertandingan"
              onClick={() => handlePublish(m)}
              disabled={publishingId !== null || m.status === "selesai"}
              className="flex items-center gap-1.5 rounded-lg bg-[#243B4D] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[#354F63] disabled:opacity-50"
            >
              <FiSend size={13} />
              {publishingId === m.id ? "Publishing..." : "Publish"}
            </button>
          )}

          {m.status === "selesai" ? (
            <span
              title="Pertandingan sudah selesai, tidak dapat diedit"
              className="cursor-not-allowed text-gray-300"
            >
              <FiSettings size={17} />
            </span>
          ) : (
            <button
              type="button"
              title="Atur lapangan dan wasit"
              onClick={() => setScheduleMatch(m)}
              className="text-[#8E0505] transition hover:text-[#720404]"
            >
              <FiSettings size={17} />
            </button>
          )}

          <button
            type="button"
            title="Detail pertandingan"
            onClick={() => setSelectedMatch(m)}
            className="text-[#536A7E] transition hover:text-[#243B4D]"
          >
            <FiEye size={16} />
          </button>

          <button
            type="button"
            title="Hapus pertandingan"
            onClick={() => setDeleteMatch(m)}
            className="text-[#914747] transition hover:text-[#8E0505]"
          >
            <FiTrash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F7F9]">
      <AdminSidebar />

      <main className="
        ml-0 min-h-screen w-full min-w-0
        px-4 pb-8 pt-[76px]
        sm:px-6
        lg:ml-[260px] lg:w-[calc(100%-260px)] lg:px-8 lg:py-8
        xl:ml-[280px] xl:w-[calc(100%-280px)] xl:px-10
      ">
        <div className="mx-auto w-full max-w-[1500px] min-w-0">
          <header>
            <h1 className="text-2xl font-bold text-[#243B4D] sm:text-3xl">
              Kelola Pertandingan
            </h1>
            <p className="mt-2 text-sm text-[#81909E]">
              Pantau pertandingan yang terbentuk dari draw turnamen.
            </p>
          </header>

          <section className="mt-6 sm:mt-8">
            <StatCard items={stats} />
          </section>

          <section className="mt-6 min-w-0 overflow-hidden rounded-2xl border border-[#E7EBEF] bg-white shadow-sm sm:mt-8">
            <div className="border-b border-[#EDF0F2] p-4 sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#243B4D]">
                    Daftar Pertandingan
                  </h2>
                  <p className="mt-1 text-sm text-[#8A98A6]">
                    Informasi pertandingan dan penugasan wasit.
                  </p>
                </div>

                <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row lg:w-auto">
                  <div className="relative w-full min-w-0 sm:w-[280px]">
                    <FiSearch
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A2AE]"
                      size={17}
                    />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Cari pertandingan, pemain..."
                      className="h-11 w-full rounded-xl border border-[#E2E7EB] pl-9 pr-3 text-sm text-[#243B4D] outline-none transition focus:border-[#8E0505] focus:ring-2 focus:ring-[#8E0505]/10"
                    />
                  </div>

                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#E2E7EB] bg-white px-4 text-sm text-[#536A7E] outline-none focus:border-[#8E0505] sm:w-[190px]"
                  >
                    <option value="semua">Semua Status</option>
                    <option value="terjadwal">Terjadwal</option>
                    <option value="berlangsung">Berlangsung</option>
                    <option value="selesai">Selesai</option>
                  </select>
                </div>
              </div>
            </div>

            {error ? (
              <div className="m-4 rounded-xl bg-red-50 p-6 text-center sm:m-5 sm:p-8">
                <p className="text-sm font-semibold text-red-600">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={fetchMatches}
                  className="mt-3 rounded-lg bg-[#243B4D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#354F63]"
                >
                  Coba Lagi
                </button>
              </div>
            ) : (
              <div className="m-3 overflow-x-auto rounded-xl border border-[#E7EBEF] sm:m-5">
                <Table
                  columns={columns}
                  data={filteredMatches}
                  rowKey={(m: Match) => m.id}
                  loading={loading}
                  emptyMessage="Belum ada pertandingan."
                  minWidth="1150px"
                />
              </div>
            )}

            <div className="border-t border-[#EDF0F2] px-4 py-4 text-xs text-[#8A98A6] sm:px-5">
              Menampilkan{" "}
              <b className="text-[#243B4D]">{filteredMatches.length}</b>
              {" "}dari{" "}
              <b className="text-[#243B4D]">{matches.length}</b>
              {" "}pertandingan
            </div>
          </section>
        </div>
      </main>

      {scheduleMatch && (
        <MatchScheduleModal
          match={{
            id: scheduleMatch.id,
            no_pertandingan: scheduleMatch.no_pertandingan,
            turnamen: scheduleMatch.turnamen,
            sektor: sektorLabel[scheduleMatch.sektor] || scheduleMatch.sektor,
            kategori_usia: scheduleMatch.kategori_usia,
            babak: scheduleMatch.babak,
            peserta1: scheduleMatch.peserta1,
            peserta2: scheduleMatch.peserta2,
            tanggal: scheduleMatch.tanggal,
            waktu: scheduleMatch.waktu,
            court: scheduleMatch.court,
            status: scheduleMatch.status,
            lapanganId: scheduleMatch.lapangan_id,
            penugasan_wasit: scheduleMatch.penugasan_wasit,
          }}
          onClose={() => setScheduleMatch(null)}
          onSuccess={fetchMatches}
        />
      )}

      {selectedMatch && (
        <MatchDetailModal
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
        />
      )}

      {deleteMatch && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-[#152536]/60 p-3 pt-4 backdrop-blur-sm sm:p-4 lg:pl-[260px] xl:pl-[280px]">
          <div className="my-auto w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-5 shadow-xl sm:p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8E0505]/10 text-[#8E0505]">
              <FiTrash2 size={20} />
            </div>

            <h3 className="mt-4 text-lg font-bold text-[#243B4D]">
              Hapus Pertandingan?
            </h3>

            <p className="mt-2 text-sm leading-6 text-[#81909E]">
              Match #{deleteMatch.no_pertandingan} akan dihapus.
              Tindakan ini tidak dapat dibatalkan.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
              <button
                type="button"
                onClick={() => setDeleteMatch(null)}
                disabled={deleting}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-[#536A7E] transition hover:bg-gray-50 disabled:opacity-60"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-lg bg-[#8E0505] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#720404] disabled:opacity-60"
              >
                {deleting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

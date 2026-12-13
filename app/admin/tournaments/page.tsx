"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { Table, type TableColumn } from "@/components/admin/Table";
import { TournamentCategoryModal } from "@/components/admin/TournamentCategoryModal";
import { TournamentModal } from "@/components/admin/TournamentModal";
import { TournamentDetailModal } from "@/components/admin/TournamentDetailModal";
import { apiFetch } from "@/lib/api";
import {
  FiAward,
  FiUsers,
  FiCreditCard,
  FiFileText,
  FiSearch,
  FiCalendar,
  FiDownload,
  FiPlus,
  FiChevronLeft,
  FiChevronRight,
  FiEdit2,
  FiTrash2,
  FiEye,
} from "react-icons/fi";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

const PAGE_SIZE = 5;

type KelasTurnamen = {
  id: number;
  sektor: string;
  kategori_usia: string;
  harga: number;
  kapasitas: number;
  turnamen_id: number | { id: number; nama: string } | null;
};

type Tournament = {
  id: number;
  slug: string;
  gambar: string;
  nama: string;
  tanggal_mulai: string;
  tanggal_berakhir: string;
  venue: string;
  alamat: string;
  tlp: string;
  email: string;
  start_regist: string;
  end_regist: string;
  status: string;
  kelas: KelasTurnamen[];
};

type ApiResponse<T> = T[] | { data?: T[] };

function getArray<T>(response: ApiResponse<T>): T[] {
  if (Array.isArray(response)) return response;
  return Array.isArray(response?.data) ? response.data : [];
}

function formatDate(date?: string) {
  if (!date) return "-";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function getTournamentStatus(event: Tournament) {
  const status = event.status?.toLowerCase();

  if (["dibatalkan", "cancelled"].includes(status)) return "dibatalkan";
  if (status === "selesai") return "selesai";
  if (["berlangsung", "sedang_berlangsung"].includes(status))
    return "berlangsung";
  if (!event.start_regist || !event.end_regist) return "akan_datang";

  const now = new Date();
  const start = new Date(event.start_regist);
  const end = new Date(event.end_regist);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()))
    return "akan_datang";

  if (now < start) return "akan_datang";
  if (now > end) return "ditutup";

  return "dibuka";
}

const statusLabels: Record<string, string> = {
  dibuka: "Pendaftaran Dibuka",
  ditutup: "Pendaftaran Ditutup",
  akan_datang: "Akan Datang",
  berlangsung: "Berlangsung",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
};

const statusStyles: Record<string, string> = {
  dibuka: "bg-[#DDF1E1] text-[#295B32]",
  ditutup: "bg-[#FFF4D6] text-[#856404]",
  akan_datang: "bg-[#E3F3FC] text-[#243B4D]",
  berlangsung: "bg-[#E5E7FF] text-[#4E527D]",
  selesai: "bg-[#F3E8F2] text-[#894949]",
  dibatalkan: "bg-[#FCE8E8] text-[#8E0505]",
};

export default function AdminTournamentsPage() {
  const [events, setEvents] = useState<Tournament[]>([]);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("semua");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedTournament, setSelectedTournament] =
    useState<Tournament | null>(null);
  const [detailTournamentId, setDetailTournamentId] = useState<number | null>(
    null,
  );
  const [editTournamentId, setEditTournamentId] = useState<number | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // fetching data turnamen
  const fetchTournaments = async () => {
    try {
      setLoading(true);
      setError("");

      const [tournamentResponse, classResponse] = await Promise.all([
        fetch(`${API_URL}/turnamen`, { cache: "no-store" }),
        fetch(`${API_URL}/kelas-turnamen`, { cache: "no-store" }),
      ]);

      if (!tournamentResponse.ok || !classResponse.ok) {
        throw new Error("Gagal mengambil data turnamen.");
      }

      const [tournamentJson, classJson] = await Promise.all([
        tournamentResponse.json(),
        classResponse.json(),
      ]);

      const tournaments = getArray(
        tournamentJson as ApiResponse<Omit<Tournament, "kelas">>,
      );
      const classes = getArray(classJson as ApiResponse<KelasTurnamen>);

      setEvents(
        tournaments.map((event) => ({
          ...event,
          kelas: classes.filter((item) => {
            const id =
              typeof item.turnamen_id === "object" && item.turnamen_id
                ? item.turnamen_id.id
                : item.turnamen_id;

            return Number(id) === Number(event.id);
          }),
        })),
      );
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil data.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTournaments();
  }, []);

  const statistics = useMemo(() => {
    const count = (status: string) =>
      events.filter((event) => getTournamentStatus(event) === status).length;

    return [
      {
        title: "Total Seluruh Event",
        value: events.length,
        description: "Seluruh turnamen terdaftar",
        icon: FiAward,
        color: "bg-[#E2F4FC]",
        iconColor: "text-[#24394B]",
      },
      {
        title: "Pendaftaran Dibuka",
        value: count("dibuka"),
        description: "Turnamen menerima peserta",
        icon: FiUsers,
        color: "bg-[#FFFCEB]",
        iconColor: "text-[#625A26]",
      },
      {
        title: "Sedang Berlangsung",
        value: count("berlangsung"),
        description: "Turnamen sedang berjalan",
        icon: FiCreditCard,
        color: "bg-[#FDEBEC]",
        iconColor: "text-[#BF6666]",
      },
      {
        title: "Turnamen Selesai",
        value: count("selesai"),
        description: "Turnamen telah selesai",
        icon: FiFileText,
        color: "bg-[#DDF1E1]",
        iconColor: "text-[#295B32]",
      },
    ];
  }, [events]);

  const filteredEvents = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return events.filter((event) => {
      const matchSearch = [
        event.nama,
        event.slug,
        event.venue,
        event.alamat,
        String(event.id),
      ].some((value) => value?.toLowerCase().includes(keyword));

      const status = getTournamentStatus(event);

      return matchSearch && (activeTab === "semua" || activeTab === status);
    });
  }, [events, search, activeTab]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const currentEvents = filteredEvents.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const handleExport = () => {
    const headers = [
      "ID",
      "Nama Turnamen",
      "Tanggal Mulai",
      "Tanggal Berakhir",
      "Venue",
      "Alamat",
      "Mulai Pendaftaran",
      "Akhir Pendaftaran",
      "Kelas",
      "Kategori Usia",
      "Harga",
      "Kapasitas",
      "Status",
    ];

    const rows = filteredEvents.flatMap((event) =>
      (event.kelas.length ? event.kelas : [null]).map((kelas) => [
        event.id,
        event.nama,
        event.tanggal_mulai,
        event.tanggal_berakhir,
        event.venue,
        event.alamat,
        event.start_regist,
        event.end_regist,
        kelas?.sektor || "-",
        kelas?.kategori_usia || "-",
        kelas?.harga ?? "-",
        kelas?.kapasitas ?? "-",
        statusLabels[getTournamentStatus(event)] || "-",
      ]),
    );

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "jadwal-turnamen-shuttler.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Apakah kamu yakin ingin menghapus turnamen ini?"))
      return;

    try {
      await apiFetch(`/turnamen/${id}`, { method: "DELETE" });
      setEvents((prev) => prev.filter((event) => event.id !== id));
    } catch (err) {
      console.error("DELETE TURNAMEN:", err);

      try {
        const response = await fetch(`${API_URL}/turnamen`);
        const data = await response.json();
        const tournaments = getArray<Tournament>(data);

        if (!tournaments.some((event) => event.id === id)) {
          setEvents((prev) => prev.filter((event) => event.id !== id));
          return;
        }
      } catch (checkError) {
        console.error("Gagal mengecek data turnamen:", checkError);
      }

      alert("Gagal menghapus turnamen.");
    }
  };

  const columns: TableColumn<Tournament>[] = [
    {
      key: "nama",
      label: "Turnamen",
      className: "min-w-[230px]",
      render: (event) => (
        <div className="max-w-[210px]">
          <p className="truncate font-semibold text-[#344B3D]" title={event.nama}>
            {event.nama}
          </p>
          <p className="mt-1 text-[10px] text-[#8A958C]">ID #{event.id}</p>
        </div>
      ),
    },
    {
      key: "tanggal",
      label: "Periode",
      className: "min-w-[180px]",
      render: (event) => (
        <div className="flex items-start gap-2 text-[#65766B]">
          <FiCalendar size={14} className="mt-1 shrink-0" />
          <span className="leading-5">
            {formatDate(event.tanggal_mulai)}
            <br />
            s.d. {formatDate(event.tanggal_berakhir)}
          </span>
        </div>
      ),
    },
    {
      key: "lokasi",
      label: "Lokasi",
      className: "min-w-[190px]",
      render: (event) => (
        <div className="max-w-[170px]">
          <p className="truncate font-medium text-[#344B3D]" title={event.venue}>
            {event.venue || "-"}
          </p>
          <p className="mt-1 truncate text-[10px] text-[#8A958C]" title={event.alamat}>
            {event.alamat || "-"}
          </p>
        </div>
      ),
    },
    {
      key: "kelas",
      label: "Kategori & Harga",
      className: "min-w-[220px]",
      render: (event) => {
        const categories = [
          ...new Set(
            event.kelas
              .map((item) => item.kategori_usia?.trim())
              .filter(Boolean),
          ),
        ];

        return categories.length ? (
          <div>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((category) => (
                <span key={category} className="rounded-md bg-[#EEF4EE] px-2.5 py-1 text-[10px] font-semibold text-[#55765A]" >
                  {category}
                </span>
              ))}
            </div>
            <button type="button" onClick={() => setSelectedTournament(event)} className="mt-2 text-[10px] font-semibold text-[#894949] hover:text-[#8E0505]">
              Lihat Detail Sektor →
            </button>
          </div>
        ) : (
          <span className="text-xs text-[#8A958C]">Belum ada kategori</span>
        );
      },
    },
    {
      key: "status",
      label: "Status",
      className: "min-w-[155px]",
      render: (event) => {
        const status = getTournamentStatus(event);

        return (
          <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1.5 text-[10px] font-medium ${
              statusStyles[status] || "bg-[#F1EAEA] text-[#773636]"
            }`}
          >
            {statusLabels[status] || "-"}
          </span>
        );
      },
    },
    {
      key: "aksi",
      label: "Aksi",
      className: "min-w-[120px] text-center",
      render: (event) => (
        <div className="flex items-center justify-center gap-3">
          <button type="button" title="Detail turnamen" onClick={() => setDetailTournamentId(event.id)} className="text-[#65766B] hover:text-[#24394B]">
            <FiEye size={16} />
          </button>
          <button type="button" title="Edit turnamen" onClick={() => setEditTournamentId(event.id)} className="text-[#65766B] hover:text-[#894949]">
            <FiEdit2 size={15} />
          </button>
          <button type="button" title="Hapus turnamen" onClick={() => handleDelete(event.id)} className="text-[#BF6666] hover:text-[#8E0505]">
            <FiTrash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <AdminSidebar />

      <main className="ml-0 min-h-screen w-full min-w-0 px-4 pb-8 pt-[76px] sm:px-6 lg:ml-[260px] lg:w-[calc(100%-260px)] lg:px-8 lg:py-8 xl:ml-[280px] xl:w-[calc(100%-280px)] xl:px-10">
        <div className="mx-auto max-w-[1600px]">
          <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-[26px] font-bold leading-tight text-[#24394B] sm:text-[30px] xl:text-[36px]">
                Kelola Turnamen
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#52677A]">
                Buat turnamen baru, atur kelas pertandingan, dan perbarui informasi turnamen.
              </p>
            </div>

            <button type="button" onClick={handleExport}
              className="flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#084b1d] px-5 text-xs font-semibold text-white transition hover:bg-[#773636] sm:w-auto"
            >
              <FiDownload size={15} />
              Export Jadwal
            </button>
          </header>

          <section className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 2xl:grid-cols-4">
            {statistics.map((item) => (
              <div key={item.title} className={`${item.color} relative flex min-h-[125px] min-w-0 flex-col rounded-2xl px-3 py-3 sm:min-h-[135px] sm:px-4 sm:py-4`}>
                <div className="absolute right-3 top-3 flex h-[38px] w-[38px] items-center justify-center rounded-lg bg-white">
                  <item.icon size={19} className={item.iconColor} />
                </div>

                <div className="min-w-0 pr-8">
                  <p className="text-[11px] font-medium leading-snug text-[#52677A] sm:text-[13px]">
                    {item.title}
                  </p>
                  <h2 className="mt-1 text-[25px] font-bold leading-tight text-[#454545] sm:text-[28px]">
                    {item.value}
                  </h2>
                  <p className="mt-2 text-[9px] leading-relaxed text-[#52677A] sm:text-[10px]">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </section>

          <section className="min-w-0 rounded-[20px] border border-[#E8ECEF] bg-white p-3 shadow-sm sm:rounded-[24px] sm:p-6 lg:p-8">
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="shrink-0">
                <h2 className="text-[22px] font-bold text-[#24394B]">
                  Turnamen Terbaru
                </h2>
                <p className="mt-1 text-[14px] text-[#87939D]">
                  Daftar turnamen yang terakhir ditambahkan
                </p>
              </div>

              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_44px] gap-2 sm:grid-cols-[minmax(0,1fr)_190px_40px] lg:flex lg:flex-1 lg:justify-end">
                <div className="col-span-2 flex h-11 min-w-0 items-center gap-3 rounded-xl border border-[#E0E5E9] bg-white px-3 sm:col-span-1 sm:px-4 lg:w-[240px] lg:flex-none">
                  <FiSearch size={17} className="shrink-0 text-[#687B89]" />
                  <input type="text" value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Cari nama atau venue"
                    className="w-full min-w-0 bg-transparent text-xs text-[#24394B] outline-none placeholder:text-[#9AA5AE]"
                  />
                </div>

                <select value={activeTab}
                  onChange={(e) => {
                    setActiveTab(e.target.value);
                    setPage(1);
                  }}
                  className="h-11 w-full min-w-0 cursor-pointer rounded-xl border border-[#E0E5E9] bg-white px-3 text-xs text-[#52677A] outline-none focus:border-[#9A5555] lg:w-[190px] lg:flex-none"
                >
                  <option value="semua">Semua Status</option>
                  <option value="dibuka">Pendaftaran Dibuka</option>
                  <option value="ditutup">Pendaftaran Ditutup</option>
                  <option value="akan_datang">Akan Datang</option>
                  <option value="berlangsung">Berlangsung</option>
                  <option value="selesai">Selesai</option>
                  <option value="dibatalkan">Dibatalkan</option>
                </select>

                <button type="button"
                  onClick={() => setShowCreateModal(true)}
                  title="Buat Turnamen"
                  aria-label="Buat Turnamen"
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8E0505] text-white transition hover:bg-[#773636] lg:h-11 lg:w-11 lg:flex-none"
                >
                  <FiPlus size={20} />
                </button>
              </div>
            </div>

            <Table
              columns={columns}
              data={currentEvents}
              rowKey={(event) => event.id}
              loading={loading}
              emptyMessage={error || "Tidak ada turnamen yang ditemukan."}
              minWidth="1150px"
            />

            {!loading && !error && filteredEvents.length > 0 && (
              <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <p className="text-[12px] text-[#8A958C]">
                  Menampilkan {currentEvents.length} dari{" "}
                  {filteredEvents.length} hasil pencarian. Maksimal {PAGE_SIZE}{" "}
                  turnamen terbaru.
                </p>

                <div className="flex items-center justify-end gap-2">
                  <button type="button" disabled={currentPage === 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE2E8] text-[#24394B] hover:bg-[#F3E8E8] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <FiChevronLeft size={16} />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (number) => (
                      <button key={number} type="button" onClick={() => setPage(number)}
                        className={`h-9 min-w-9 rounded-lg px-2 text-[12px] ${
                          currentPage === number
                            ? "bg-[#8E0505] text-white"
                            : "border border-[#DCE2E8] text-[#24394B] hover:bg-[#F3E8E8]"
                        }`}
                      >
                        {number}
                      </button>
                    ),
                  )}

                  <button type="button" disabled={currentPage === totalPages}
                    onClick={() =>
                      setPage((prev) => Math.min(totalPages, prev + 1))
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE2E8] text-[#24394B] hover:bg-[#F3E8E8] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <FiChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      <TournamentCategoryModal
        tournament={selectedTournament}
        onClose={() => setSelectedTournament(null)}
      />

      {detailTournamentId !== null && (
        <TournamentDetailModal
          tournamentId={detailTournamentId}
          onClose={() => setDetailTournamentId(null)}
        />
      )}

      {showCreateModal && (
        <TournamentModal
          mode="create"
          onClose={() => {
            setShowCreateModal(false);
            fetchTournaments();
          }}
        />
      )}

      {editTournamentId !== null && (
        <TournamentModal
          mode="edit"
          tournamentId={editTournamentId}
          onClose={() => {
            setEditTournamentId(null);
            fetchTournaments();
          }}
        />
      )}
    </div>
  );
}
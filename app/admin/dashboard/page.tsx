"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FiUsers,
  FiAward,
  FiClipboard,
  FiCalendar,
  FiArrowUpRight,
  FiActivity,
  FiSearch,
} from "react-icons/fi";

import { apiFetch } from "@/lib/api";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { StatCard, type StatItem } from "@/components/admin/StatCard";
import { Table, type TableColumn } from "@/components/admin/Table";
import { TournamentCategoryModal } from "@/components/admin/TournamentCategoryModal";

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
  nama: string;
  status: string;
  tanggal_mulai: string;
  tanggal_berakhir: string;
  venue: string;
  alamat: string;
  kelas: KelasTurnamen[];
};

type Player = {
  id: number;
  nama: string;
};

const getArray = <T,>(data: any): T[] => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const formatDate = (date?: string) => {
  if (!date) return "-";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const statusLabels: Record<string, string> = {
  akan_datang: "Akan Datang",
  pendaftaran: "Pendaftaran Dibuka",
  pendaftaran_ditutup: "Pendaftaran Ditutup",
  berlangsung: "Berlangsung",
  sedang_berlangsung: "Berlangsung",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
  cancelled: "Dibatalkan",
};

const statusStyles: Record<string, string> = {
  akan_datang: "bg-[#DDF1E1] text-[#295B32]",
  pendaftaran: "bg-[#DDF1E1] text-[#295B32]",
  pendaftaran_ditutup: "bg-[#FFF4D6] text-[#856404]",
  berlangsung: "bg-[#E5E7FF] text-[#4E527D]",
  sedang_berlangsung: "bg-[#E5E7FF] text-[#4E527D]",
  selesai: "bg-[#F3E8F2] text-[#894949]",
  dibatalkan: "bg-[#FCE8E8] text-[#8E0505]",
  cancelled: "bg-[#FCE8E8] text-[#8E0505]",
};

export default function AdminDashboardPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [registrationCount, setRegistrationCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [selectedTournament, setSelectedTournament] =
    useState<Tournament | null>(null);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        setLoading(true);

        const [tournamentRes, classRes, playerRes] = await Promise.all([
          apiFetch("/turnamen"),
          apiFetch("/kelas-turnamen"),
          apiFetch("/players"),
        ]);

        const tournamentData =
          getArray<Omit<Tournament, "kelas">>(tournamentRes);

        const classData = getArray<KelasTurnamen>(classRes);

        const combined: Tournament[] = tournamentData.map((event) => ({
          ...event,
          kelas: classData.filter((item) => {
            const id =
              typeof item.turnamen_id === "object"
                ? item.turnamen_id?.id
                : item.turnamen_id;

            return Number(id) === Number(event.id);
          }),
        }));

        setTournaments(combined);
        setPlayers(getArray<Player>(playerRes));

        const counts = await Promise.all(
          combined.map(async (event) => {
            try {
              const result = await apiFetch<any>(
                `/turnamen/${event.id}/pendaftaran?page=1&limit=1`,
              );

              return Number(
                result?.meta?.total ?? result?.data?.meta?.total ?? 0,
              );
            } catch {
              return 0;
            }
          }),
        );

        setRegistrationCount(counts.reduce((total, count) => total + count, 0));
      } catch (error) {
        console.error("Gagal mengambil data dashboard:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();
  }, []);

  const activeTournamentCount = tournaments.filter((item) =>
    ["berlangsung", "sedang_berlangsung"].includes(item.status?.toLowerCase()),
  ).length;

  const stats: StatItem[] = [
    {
      label: "Total Turnamen",
      value: loading ? "..." : tournaments.length,
      description: "Seluruh turnamen terdaftar",
      icon: <FiAward size={22} className="text-[#243B4D]" />,
      variant: "blue",
    },
    {
      label: "Total Pemain",
      value: loading ? "..." : players.length,
      description: "Pemain terdaftar di Shuttler",
      icon: <FiUsers size={22} className="text-[#39744A]" />,
      variant: "green",
    },
    {
      label: "Total Pendaftaran",
      value: loading ? "..." : registrationCount,
      description: "Seluruh data pendaftaran",
      icon: <FiClipboard size={22} className="text-[#A34F70]" />,
      variant: "pink",
    },
    {
      label: "Turnamen Berlangsung",
      value: loading ? "..." : activeTournamentCount,
      description: "Turnamen sedang berjalan",
      icon: <FiActivity size={22} className="text-[#A18432]" />,
      variant: "yellow",
    },
  ];

  const recentTournaments = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return tournaments
      .filter((item) => {
        const matchSearch = [item.nama, item.venue, item.alamat].some((value) =>
          value?.toLowerCase().includes(keyword),
        );

        const matchStatus =
          statusFilter === "semua" ||
          item.status?.toLowerCase() === statusFilter;

        return matchSearch && matchStatus;
      })
      .sort((a, b) => b.id - a.id)
      .slice(0, 5);
  }, [tournaments, search, statusFilter]);

  const columns: TableColumn<Tournament>[] = [
    {
      key: "nama",
      label: "Turnamen",
      className: "min-w-[230px] max-w-[230px]",
      render: (event) => (
        <div className="max-w-[210px]">
          <p
            className="truncate font-semibold text-[#24394B]"
            title={event.nama}
          >
            {event.nama}
          </p>
          <p className="mt-1 text-[10px] text-[#8A958C]">ID #{event.id}</p>
        </div>
      ),
    },
    {
      key: "periode",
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
      className: "min-w-[190px] max-w-[190px]",
      render: (event) => (
        <div className="max-w-[170px]">
          <p
            className="truncate font-medium text-[#344B3D]"
            title={event.venue}
          >
            {event.venue || "-"}
          </p>
          <p
            className="mt-1 truncate text-[10px] text-[#8A958C]"
            title={event.alamat}
          >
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

        return (
          <div>
            {categories.length ? (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((category) => (
                    <span
                      key={category}
                      className="rounded-md bg-[#EEF4EE] px-2.5 py-1 text-[10px] font-semibold text-[#55765A]"
                    >
                      {category}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedTournament(event)}
                  className="mt-2 text-[10px] font-semibold text-[#894949] hover:text-[#8E0505]"
                >
                  Lihat Detail Sektor →
                </button>
              </>
            ) : (
              <span className="text-xs text-[#8A958C]">Belum ada kategori</span>
            )}
          </div>
        );
      },
    },
    {
      key: "status",
      label: "Status",
      className: "min-w-[145px]",
      render: (event) => {
        const status = event.status?.toLowerCase();

        return (
          <span
            className={`inline-block whitespace-nowrap rounded-full px-3 py-1.5 text-[10px] font-medium ${
              statusStyles[status] || "bg-[#F1EAEA] text-[#773636]"
            }`}
          >
            {statusLabels[status] || event.status || "-"}
          </span>
        );
      },
    },
  ];

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F7F8FA]">
      <AdminSidebar />

      <main className="ml-0 min-h-screen w-full min-w-0 px-4 pb-8 pt-[76px] sm:px-6 lg:ml-[260px] lg:w-[calc(100%-260px)] lg:px-8 lg:pt-6 xl:ml-[280px] xl:w-[calc(100%-280px)]">
        <div className="mx-auto w-full max-w-[1600px]">
          <header className="mb-7">
            <h1 className="text-[25px] font-bold text-[#243B4D] sm:text-[30px]">
              Dashboard
            </h1>
            <p className="mt-2 text-sm text-[#718096]">
              Selamat datang di halaman pengelolaan Shuttler.
            </p>
          </header>

          <StatCard items={stats} />

          {/* TURNAMEN TERBARU */}
          <section className="mt-8 rounded-[22px] border border-[#E6EAEE] bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-bold text-[#243B4D]">Turnamen Terbaru</h2>
                <p className="mt-1 text-xs text-[#8996A3]">
                  Daftar turnamen yang terakhir ditambahkan
                </p>
              </div>

              <div className="grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_180px] lg:w-auto lg:min-w-[420px]">
                <div className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-[#DCE2E8] px-3 focus-within:border-[#914747]">
                  <FiSearch size={15} className="shrink-0 text-[#52677A]" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama atau venue"
                    className="w-full min-w-0 bg-transparent text-xs text-[#24394B] outline-none"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#DCE2E8] bg-white px-3 text-xs text-[#24394B] outline-none focus:border-[#914747]"
                >
                  <option value="semua">Semua Status</option>
                  <option value="akan_datang">Akan Datang</option>
                  <option value="pendaftaran">Pendaftaran Dibuka</option>
                  <option value="pendaftaran_ditutup">
                    Pendaftaran Ditutup
                  </option>
                  <option value="berlangsung">Berlangsung</option>
                  <option value="selesai">Selesai</option>
                  <option value="dibatalkan">Dibatalkan</option>
                </select>
              </div>
            </div>

            <Table
              columns={columns}
              data={recentTournaments}
              rowKey={(event) => event.id}
              loading={loading}
              emptyMessage="Tidak ada turnamen yang ditemukan."
              minWidth="1150px"
            />

            {!loading && (
              <p className="mt-3 text-[11px] text-[#8A958C]">
                Menampilkan {recentTournaments.length} hasil. Maksimal 5
                turnamen terbaru.
              </p>
            )}
          </section>

          {/* AKSES CEPAT */}
          <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#E8EBEF] bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#FCEAEC] p-3 text-[#914747]">
                  <FiClipboard size={21} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#243B4D]">
                    Pendaftaran
                  </h3>
                  <p className="mt-1 text-xs text-[#8996A3]">
                    Total seluruh pendaftaran
                  </p>
                </div>
              </div>

              <p className="mt-5 text-3xl font-bold text-[#243B4D]">
                {loading ? "..." : registrationCount}
              </p>

              <a
                href="/admin/registrations"
                className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#914747] hover:underline"
              >
                Kelola Pendaftaran <FiArrowUpRight size={14} />
              </a>
            </div>

            {/* TURNAMEN AKTIF */}
            <div className="rounded-2xl border border-[#E8EBEF] bg-white p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#E3F3FC] p-3 text-[#243B4D]">
                  <FiActivity size={21} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#243B4D]">
                    Turnamen Berlangsung
                  </h3>
                  <p className="mt-1 text-xs text-[#8996A3]">
                    Turnamen yang sedang berlangsung
                  </p>
                </div>
              </div>

              <p className="mt-5 text-3xl font-bold text-[#243B4D]">
                {loading ? "..." : activeTournamentCount}
              </p>

              <a
                href="/admin/tournaments"
                className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#914747] hover:underline"
              >
                Kelola Turnamen <FiArrowUpRight size={14} />
              </a>
            </div>
          </section>
        </div>
      </main>

      <TournamentCategoryModal
        tournament={selectedTournament}
        onClose={() => setSelectedTournament(null)}
      />
    </div>
  );
}

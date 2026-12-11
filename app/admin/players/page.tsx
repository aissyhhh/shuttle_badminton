"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FiSearch,
  FiUsers,
  FiUser,
  FiEye,
  FiChevronLeft,
  FiChevronRight,
  FiAward,
} from "react-icons/fi";

import { playerApi, type Player } from "@/lib/playerApi";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { PlayerDetailModal } from "@/components/admin/PlayerDetailModal";

type PlayerWithHistory = Player & {
  id: number;
  nama: string;
  nik?: string;
  gambar_diri?: string | null;
  sektor?: string;
  rank?: number;
  point?: number;
  pendaftaran_id?: number;
  urutan_pemain?: number;
  riwayat_turnamen?: {
    pendaftaran_id?: number;
    nama_turnamen?: string;
    tanggal_mulai?: string | null;
    tanggal_berakhir?: string | null;
    tanggal_daftar?: string | null;
    status_pendaftaran?: string;
    sektor?: string;
  } | null;
  tanggal_lahir?: string | null;
};

type PlayerGroup = {
  key: string;
  members: PlayerWithHistory[];
  representative: PlayerWithHistory;
};

const PAGE_SIZE = 10;

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337";

const SECTOR_OPTIONS = [
  "Tunggal Putra",
  "Tunggal Putri",
  "Ganda Putra",
  "Ganda Putri",
  "Ganda Campuran",
];

function normalizeSector(sector?: string) {
  return (sector || "").trim().toLowerCase();
}

function isSingles(player: PlayerWithHistory) {
  const sector = normalizeSector(player.sektor);

  return ["ms", "ws"].includes(sector) || sector.includes("tunggal");
}

function isDoubles(player: PlayerWithHistory) {
  const sector = normalizeSector(player.sektor);

  return ["md", "wd", "xd"].includes(sector) || sector.includes("ganda");
}

function getTeamKey(player: PlayerWithHistory) {
  const sector = normalizeSector(player.sektor);

  if (player.pendaftaran_id) {
    return `${player.pendaftaran_id}-${sector}`;
  }

  return `player-${player.id}`;
}

function getSectorLabel(sector?: string) {
  const value = (sector || "").trim();
  const normalized = value.toUpperCase();

  const labels: Record<string, string> = {
    MS: "Tunggal Putra",
    WS: "Tunggal Putri",
    MD: "Ganda Putra",
    WD: "Ganda Putri",
    XD: "Ganda Campuran",
  };

  return labels[normalized] || value || "-";
}

function getSectorStyle(sector?: string) {
  const value = normalizeSector(getSectorLabel(sector));

  const styles: Record<string, string> = {
    "tunggal putra": "bg-blue-100 text-blue-700",
    "tunggal putri": "bg-pink-100 text-pink-700",
    "ganda putra": "bg-green-100 text-green-700",
    "ganda putri": "bg-orange-100 text-orange-700",
    "ganda campuran": "bg-purple-100 text-purple-700",
  };

  return styles[value] || "bg-gray-100 text-gray-600";
}

function getPhotoUrl(path?: string | null) {
  if (!path) return "/default-avatar.png";

  if (path.startsWith("http")) return path;

  return `${API_BASE.replace(/\/$/, "")}/${path.replace(/^\/+/, "")}`;
}

function getPlayerGroups(players: PlayerWithHistory[]): PlayerGroup[] {
  const groups = new Map<string, PlayerGroup>();

  players.forEach((player) => {
    const key = isDoubles(player) ? getTeamKey(player) : `single-${player.id}`;

    const existing = groups.get(key);

    if (existing) {
      existing.members.push(player);
    } else {
      groups.set(key, {
        key,
        members: [player],
        representative: player,
      });
    }
  });

  return Array.from(groups.values());
}

export default function AdminPlayersPage() {
  const [players, setPlayers] = useState<PlayerWithHistory[]>([]);
  const [search, setSearch] = useState("");
  const [sectorFilter, setSectorFilter] = useState("Semua");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [selectedPlayer, setSelectedPlayer] =
    useState<PlayerWithHistory | null>(null);

  useEffect(() => {
    fetchPlayers();
  }, []);

  async function fetchPlayers() {
    try {
      setLoading(true);

      const response = await playerApi.getAll();

      setPlayers((response.data || []) as PlayerWithHistory[]);
    } catch (error) {
      console.error("Gagal mengambil data pemain:", error);
      setPlayers([]);
    } finally {
      setLoading(false);
    }
  }

  function getName(player: PlayerWithHistory) {
    return player.nama || "Nama pemain";
  }

  const totalSingles = players.filter(isSingles).length;

  const totalDoubles = new Set(players.filter(isDoubles).map(getTeamKey)).size;

  const playerGroups = useMemo(() => getPlayerGroups(players), [players]);

  const filteredPlayers = useMemo(() => {
    return playerGroups.filter((group) => {
      const keyword = search.toLowerCase().trim();

      const matchesSearch = group.members.some((player) => {
        const name = getName(player).toLowerCase();
        const nik = (player.nik || "").toLowerCase();

        return name.includes(keyword) || nik.includes(keyword);
      });

      const matchesSector =
        sectorFilter === "Semua" ||
        group.members.some(
          (player) =>
            getSectorLabel(player.sektor).toLowerCase() ===
            sectorFilter.toLowerCase(),
        );

      return matchesSearch && matchesSector;
    });
  }, [playerGroups, search, sectorFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredPlayers.length / PAGE_SIZE));

  const currentPage = Math.min(page, totalPages);

  const paginatedPlayers = filteredPlayers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  useEffect(() => {
    setPage(1);
  }, [search, sectorFilter]);

  const selectedTeamMembers = selectedPlayer
    ? isDoubles(selectedPlayer)
      ? players.filter(
          (item) => getTeamKey(item) === getTeamKey(selectedPlayer),
        )
      : [selectedPlayer]
    : [];

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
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
        <div className="mx-auto max-w-[1500px]">
          {/* HEADER HALAMAN */}
          <header>
            <h1 className="text-[25px] font-bold tracking-tight text-[#243B4D] sm:text-[32px]">
              Kelola Pemain
            </h1>

            <p className="mt-2 text-xs leading-6 text-[#61768A] sm:text-sm">
              Data pemain badminton yang terdaftar di Shuttler.
            </p>
          </header>

          {/* STATISTIK */}
          <section className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4 xl:grid-cols-3">
            {/* TOTAL PEMAIN */}
            <div className="rounded-2xl bg-[#E3F3FC] p-3.5 sm:rounded-[20px] sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-[#59758C] sm:text-sm">
                    Total Pemain
                  </p>

                  <p className="mt-2 text-2xl font-bold leading-none text-[#354B5A] sm:text-[28px]">
                    {loading ? "-" : players.length}
                  </p>
                </div>

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#243B4D] sm:h-12 sm:w-12">
                  <FiUsers size={19} className="sm:hidden" />
                  <FiUsers size={21} className="hidden sm:block" />
                </div>
              </div>

              <p className="mt-3 text-[10px] leading-relaxed text-[#71879A] sm:mt-4 sm:text-xs">
                Seluruh pemain terdaftar
              </p>
            </div>

            {/* PEMAIN TUNGGAL */}
            <div className="rounded-2xl bg-[#FCE8ED] p-3.5 sm:rounded-[20px] sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-[#986578] sm:text-sm">
                    Pemain Tunggal
                  </p>

                  <p className="mt-2 text-2xl font-bold leading-none text-[#354B5A] sm:text-[28px]">
                    {loading ? "-" : totalSingles}
                  </p>
                </div>

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#A34F70] sm:h-12 sm:w-12">
                  <FiUser size={19} className="sm:hidden" />
                  <FiUser size={21} className="hidden sm:block" />
                </div>
              </div>

              <p className="mt-3 text-[10px] leading-relaxed text-[#A27A8A] sm:mt-4 sm:text-xs">
                Dihitung berdasarkan jumlah pemain
              </p>
            </div>

            {/* TIM GANDA */}
            <div className="col-span-2 rounded-2xl bg-[#E1F1E5] p-3.5 sm:col-span-1 sm:rounded-[20px] sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-[#597C60] sm:text-sm">Tim Ganda</p>

                  <p className="mt-2 text-2xl font-bold leading-none text-[#354B5A] sm:text-[28px]">
                    {loading ? "-" : totalDoubles}
                  </p>
                </div>

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#39744A] sm:h-12 sm:w-12">
                  <FiUsers size={19} className="sm:hidden" />
                  <FiUsers size={21} className="hidden sm:block" />
                </div>
              </div>

              <p className="mt-3 text-[10px] leading-relaxed text-[#718B77] sm:mt-4 sm:text-xs">
                Dihitung berdasarkan jumlah tim
              </p>
            </div>
          </section>

          {/* DAFTAR PEMAIN */}
          <section className="mt-6 overflow-hidden rounded-[20px] border border-[#E8EBEF] bg-white p-4 shadow-sm sm:mt-8 sm:rounded-[24px] sm:p-6">
            {/* JUDUL + SEARCH + FILTER */}
            <div className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              {/* JUDUL */}
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-[#243B4D] sm:text-[20px]">
                  Daftar Pemain
                </h2>

                <p className="mt-1 text-xs text-[#8A98A6] sm:text-sm">
                  Daftar pemain yang terdaftar di Shuttler
                </p>
              </div>

              {/* SEARCH DAN FILTER */}
              <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_190px] lg:w-auto lg:min-w-[430px]">
                {/* SEARCH */}
                <div className="relative min-w-0">
                  <FiSearch
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#718394]"
                    size={17}
                  />

                  <input
                    type="text"
                    placeholder="Cari nama atau NIK"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#E1E6EA] bg-white pl-11 pr-4 text-sm text-[#354B5A] outline-none transition placeholder:text-[#A0ACB7] focus:border-[#243B4D]"
                  />
                </div>

                {/* FILTER SEKTOR */}
                <select
                  value={sectorFilter}
                  onChange={(e) => setSectorFilter(e.target.value)}
                  className="h-11 w-full min-w-0 cursor-pointer rounded-xl border border-[#E1E6EA] bg-white px-4 text-sm text-[#354B5A] outline-none transition focus:border-[#243B4D]"
                >
                  <option value="Semua">Semua Sektor</option>

                  {SECTOR_OPTIONS.map((sector) => (
                    <option key={sector} value={sector}>
                      {sector}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* TABLE */}
            <div className="overflow-hidden rounded-[18px] border border-[#E8EBEF]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] border-collapse text-left">
                  {/* TABLE HEADER */}
                  <thead className="bg-[#243B4D] text-[11px] font-semibold uppercase tracking-wide text-white">
                    <tr>
                      <th className="px-5 py-5">Pemain</th>

                      <th className="px-5 py-5">NIK</th>

                      <th className="px-5 py-5">Sektor</th>

                      <th className="px-5 py-5 text-center">Ranking</th>

                      <th className="px-5 py-5 text-center">Poin</th>

                      <th className="px-5 py-5 text-center">Aksi</th>
                    </tr>
                  </thead>

                  {/* TABLE BODY */}
                  <tbody>
                    {loading ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-5 py-16 text-center text-sm text-[#9AA6B2]"
                        >
                          Memuat data pemain...
                        </td>
                      </tr>
                    ) : paginatedPlayers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-16 text-center">
                          <div className="flex flex-col items-center">
                            <FiSearch
                              size={25}
                              className="mb-3 text-[#B5C0C9]"
                            />

                            <p className="text-sm font-semibold text-[#52677A]">
                              Tidak ada pemain ditemukan
                            </p>

                            <p className="mt-1 text-xs text-[#9AA6B2]">
                              Coba gunakan kata kunci atau filter sektor lain.
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      paginatedPlayers.map((group) => {
                        const player = group.representative;
                        const members = group.members;

                        return (
                          <tr
                            key={group.key}
                            className="border-b border-[#EDF0F2] transition-colors last:border-b-0 hover:bg-[#FAFBFC]"
                          >
                            {/* PEMAIN */}
                            <td className="px-5 py-5">
                              <div className="flex flex-col gap-3">
                                {members.map((member) => (
                                  <div
                                    key={member.id}
                                    className="flex min-h-[48px] items-center gap-3"
                                  >
                                    <img
                                      src={getPhotoUrl(member.gambar_diri)}
                                      alt={member.nama}
                                      onError={(e) => {
                                        e.currentTarget.src =
                                          "/default-avatar.png";
                                      }}
                                      className="h-11 w-11 shrink-0 rounded-full border border-[#EDF0F2] bg-[#F1F4F6] object-cover"
                                    />

                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-semibold text-[#243B4D]">
                                        {member.nama}
                                      </p>

                                      <p className="mt-1 text-xs text-[#97A3AE]">
                                        ID Pemain #{member.id}
                                      </p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </td>

                            {/* NIK */}
                            <td className="px-5 py-5">
                              <div className="flex flex-col gap-3">
                                {members.map((member) => (
                                  <p
                                    key={member.id}
                                    className="flex min-h-[48px] items-center text-sm text-[#61768A]"
                                  >
                                    {member.nik || "-"}
                                  </p>
                                ))}
                              </div>
                            </td>

                            {/* SEKTOR */}
                            <td className="px-5 py-5 align-middle">
                              <span
                                className={`inline-flex whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium ${getSectorStyle(
                                  player.sektor,
                                )}`}
                              >
                                {getSectorLabel(player.sektor)}
                              </span>
                            </td>

                            {/* RANKING */}
                            <td className="px-5 py-5 text-center align-middle">
                              <span className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[#243B4D]">
                                <FiAward size={15} className="text-[#B28A46]" />
                                {player.rank ?? 0}
                              </span>
                            </td>

                            {/* POIN */}
                            <td className="px-5 py-5 text-center align-middle">
                              <span className="text-sm font-semibold text-[#61768A]">
                                {(player.point ?? 0).toLocaleString("id-ID")}
                              </span>
                            </td>

                            {/* AKSI */}
                            <td className="px-5 py-5 text-center align-middle">
                              <button
                                type="button"
                                title="Detail pemain"
                                onClick={() => setSelectedPlayer(player)}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E1E6EA] text-[#52687A] transition hover:border-[#914747] hover:bg-[#914747]/5 hover:text-[#914747]"
                              >
                                <FiEye size={16} />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* FOOTER + PAGINATION */}
            {!loading && filteredPlayers.length > 0 && (
              <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                {/* JUMLAH DATA */}
                <p className="text-xs text-[#8A98A6]">
                  Menampilkan {(currentPage - 1) * PAGE_SIZE + 1}
                  {" - "}
                  {Math.min(
                    currentPage * PAGE_SIZE,
                    filteredPlayers.length,
                  )}{" "}
                  dari {filteredPlayers.length} data pemain
                </p>

                {/* PAGINATION */}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E1E6EA] text-[#52687A] transition hover:bg-[#F5F7F9] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <FiChevronLeft size={16} />
                  </button>

                  {Array.from(
                    { length: totalPages },
                    (_, index) => index + 1,
                  ).map((number) => (
                    <button
                      key={number}
                      type="button"
                      onClick={() => setPage(number)}
                      className={`flex h-9 min-w-9 items-center justify-center rounded-lg px-3 text-xs font-medium transition ${
                        currentPage === number
                          ? "bg-[#243B4D] text-white"
                          : "border border-[#E1E6EA] text-[#52687A] hover:bg-[#F5F7F9]"
                      }`}
                    >
                      {number}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() =>
                      setPage((prev) => Math.min(totalPages, prev + 1))
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E1E6EA] text-[#52687A] transition hover:bg-[#F5F7F9] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <FiChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* DETAIL PEMAIN */}
      {selectedPlayer && (
        <PlayerDetailModal
          isOpen={Boolean(selectedPlayer)}
          player={selectedPlayer}
          teamMembers={selectedTeamMembers}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </div>
  );
}

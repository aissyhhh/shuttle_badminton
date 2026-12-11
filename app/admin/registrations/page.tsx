
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FiSearch,
  FiClipboard,
  FiClock,
  FiCheckCircle,
  FiXCircle,
  FiEye,
  FiEdit2,
  FiChevronLeft,
  FiChevronRight,
  FiRefreshCw,
} from "react-icons/fi";

import { apiFetch } from "@/lib/api";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import {
  RegistrationDetailModal,
  type Registration,
} from "@/components/admin/RegistrationDetailModal";
import {
  StatCard,
  type StatItem,
} from "@/components/admin/StatCard";

type Tournament = {
  id: number;
  nama?: string;
  nama_turnamen?: string;
  name?: string;
};

const PAGE_SIZE = 10;

function extractArray(response: any): any[] {
  if (Array.isArray(response)) return response;

  const candidates = [
    response?.data?.data,
    response?.data,
    response?.pendaftaran,
    response?.registrations,
    response?.result,
  ];

  return candidates.find(Array.isArray) || [];
}

function getTournamentName(item: Registration) {
  return (
    item.turnamen_id?.nama ||
    item.turnamen_id?.nama_turnamen ||
    item.turnamen?.nama ||
    item.turnamen?.nama_turnamen ||
    "-"
  );
}

function getRegistrationCode(item: Registration) {
  return item.kode_pendaftaran || `REG-${item.id}`;
}

function getParticipants(item: Registration) {
  return Array.isArray(item.peserta_pendaftaran)
    ? item.peserta_pendaftaran
    : [];
}

function getClassData(item: Registration) {
  return item.kelas_turnamen_id || item.kelas_turnamen || {};
}

function getSector(item: Registration) {
  const kelas = getClassData(item);
  const registration = item as Registration & { sektor?: string };

  return kelas.sektor || registration.sektor || "-";
}

function getAgeCategory(item: Registration) {
  const kelas = getClassData(item);
  const registration = item as Registration & {
    kategori_usia?: string;
  };

  return kelas.kategori_usia || registration.kategori_usia || "-";
}

function getPaymentList(item: Registration) {
  if (Array.isArray(item.pembayaran)) return item.pembayaran;

  if (item.pembayaran && typeof item.pembayaran === "object") {
    return [item.pembayaran];
  }

  return [];
}

function getPaymentStatus(item: Registration) {
  const payments = getPaymentList(item);

  if (payments.length === 0) {
    return "Belum Bayar";
  }

  const statuses = payments
    .map((payment) =>
      String(
        payment.status_pembayaran ||
          payment.status ||
          ""
      ).toLowerCase()
    )
    .filter(Boolean);

  if (
    statuses.some((status) =>
      [
        "verified",
        "success",
        "paid",
        "berhasil",
        "lunas",
        "terverifikasi",
      ].includes(status)
    )
  ) {
    return "Lunas";
  }

  if (
    statuses.some((status) =>
      [
        "pending",
        "menunggu",
        "waiting",
        "menunggu_verifikasi",
      ].includes(status)
    )
  ) {
    return "Menunggu";
  }

  if (
    statuses.some((status) =>
      ["rejected", "ditolak", "failed", "gagal"].includes(status)
    )
  ) {
    return "Ditolak";
  }

  return statuses[0]
    ? statuses[0].replaceAll("_", " ")
    : "Belum Bayar";
}

function getRegistrationStatusLabel(status?: string) {
  const labels: Record<string, string> = {
    pending: "Pending",
    confirmed: "Confirmed",
    cancelled: "Cancelled",
    rejected: "Rejected",
  };

  return labels[status || ""] || status || "-";
}

function getRegistrationStatusStyle(status?: string) {
  const styles: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700",
    confirmed: "bg-emerald-50 text-emerald-700",
    cancelled: "bg-gray-100 text-gray-600",
    rejected: "bg-red-50 text-red-700",
  };

  return styles[status || ""] || "bg-gray-100 text-gray-600";
}

function getPaymentStatusStyle(status: string) {
  const normalized = status.toLowerCase();

  if (normalized === "lunas") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (normalized === "menunggu") {
    return "bg-amber-50 text-amber-700";
  }

  if (normalized === "ditolak") {
    return "bg-red-50 text-red-700";
  }

  return "bg-gray-100 text-gray-600";
}

function formatDate(value?: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatCurrency(value?: number | string) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export default function AdminRegistrationsPage() {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [paymentFilter, setPaymentFilter] = useState("Semua");
  const [tournamentFilter, setTournamentFilter] = useState("Semua");

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [modalMode, setModalMode] = useState<"detail" | "edit">("detail");

  const [selectedRegistration, setSelectedRegistration] =
    useState<Registration | null>(null);

  useEffect(() => {
    fetchRegistrations();
  }, []);

  async function fetchRegistrations() {
    try {
      setLoading(true);

      const tournamentResponse = await apiFetch<any>("/turnamen", {
        method: "GET",
      });

      const tournamentList = extractArray(
        tournamentResponse
      ) as Tournament[];

      setTournaments(tournamentList);

      const registrationResponses = await Promise.all(
        tournamentList.map(async (tournament) => {
          try {
            const response = await apiFetch<any>(
              `/turnamen/${tournament.id}/pendaftaran`,
              { method: "GET" }
            );

            const data = extractArray(response);

            return data.map((item: Registration) => ({
              ...item,
              turnamen_id: item.turnamen_id || tournament,
              turnamen: item.turnamen || tournament,
            }));
          } catch (error) {
            console.error(
              `Gagal mengambil pendaftaran turnamen ${tournament.id}:`,
              error
            );

            return [];
          }
        })
      );

      const allRegistrations = registrationResponses.flat();

      const uniqueRegistrations = Array.from(
        new Map(
          allRegistrations.map((item) => [item.id, item])
        ).values()
      );

      setRegistrations(uniqueRegistrations);
    } catch (error) {
      console.error("Gagal mengambil data pendaftaran:", error);
      setRegistrations([]);
    } finally {
      setLoading(false);
    }
  }

  const filteredRegistrations = useMemo(() => {
    return registrations.filter((item) => {
      const participants = getParticipants(item);
      const keyword = search.toLowerCase().trim();

      const matchesSearch =
        getRegistrationCode(item).toLowerCase().includes(keyword) ||
        getTournamentName(item).toLowerCase().includes(keyword) ||
        getSector(item).toLowerCase().includes(keyword) ||
        getAgeCategory(item).toLowerCase().includes(keyword) ||
        participants.some((participant) =>
          (participant.nama_lengkap || "")
            .toLowerCase()
            .includes(keyword)
        );

      const matchesStatus =
        statusFilter === "Semua" ||
        item.status_pendaftaran === statusFilter;

      const matchesPayment =
        paymentFilter === "Semua" ||
        getPaymentStatus(item) === paymentFilter;

      const matchesTournament =
        tournamentFilter === "Semua" ||
        String(
          item.turnamen_id?.id ||
            item.turnamen?.id ||
            item.turnamen_id ||
            ""
        ) === tournamentFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPayment &&
        matchesTournament
      );
    });
  }, [
    registrations,
    search,
    statusFilter,
    paymentFilter,
    tournamentFilter,
  ]);

  const totalPending = registrations.filter(
    (item) => item.status_pendaftaran === "pending"
  ).length;

  const totalConfirmed = registrations.filter(
    (item) => item.status_pendaftaran === "confirmed"
  ).length;

  const totalRejected = registrations.filter(
    (item) => item.status_pendaftaran === "rejected"
  ).length;

  const totalCancelled = registrations.filter(
    (item) => item.status_pendaftaran === "cancelled"
  ).length;

  // STATISTICS
  const stats: StatItem[] = [
    {
      label: "Total Pendaftaran",
      value: loading ? "..." : registrations.length,
      description: "Semua pendaftaran",
      icon: <FiClipboard size={22} className="text-[#243B4D]" />,
      variant: "blue",
    },
    {
      label: "Menunggu",
      value: loading ? "..." : totalPending,
      description: "Menunggu konfirmasi",
      icon: <FiClock size={22} className="text-[#A18432]" />,
      variant: "yellow",
    },
    {
      label: "Dikonfirmasi",
      value: loading ? "..." : totalConfirmed,
      description: "Pendaftaran confirmed",
      icon: <FiCheckCircle size={22} className="text-[#39744A]" />,
      variant: "green",
    },
    {
      label: "Ditolak / Batal",
      value: loading ? "..." : totalRejected + totalCancelled,
      description: `${totalRejected} ditolak · ${totalCancelled} dibatalkan`,
      icon: <FiXCircle size={22} className="text-[#A34F70]" />,
      variant: "pink",
    },
  ];

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRegistrations.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const paginatedRegistrations = filteredRegistrations.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, paymentFilter, tournamentFilter]);

  async function handleUpdateStatus(
    registration: Registration,
    newStatus: string
  ) {
    try {
      await apiFetch(`/pendaftaran/${registration.id}/status`, {
        method: "PUT",
        body: JSON.stringify({
          status_pendaftaran: newStatus,
        }),
      });

      setRegistrations((previous) =>
        previous.map((item) =>
          item.id === registration.id
            ? { ...item, status_pendaftaran: newStatus }
            : item
        )
      );

      setSelectedRegistration((previous) =>
        previous?.id === registration.id
          ? { ...previous, status_pendaftaran: newStatus }
          : previous
      );
    } catch (error) {
      console.error(error);
      alert("Gagal mengubah status pendaftaran.");
      throw error;
    }
  }

  function openModal(
    registration: Registration,
    mode: "detail" | "edit"
  ) {
    setSelectedRegistration(registration);
    setModalMode(mode);
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F7F8FA]">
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
        <div className="mx-auto w-full max-w-[1500px]">
          {/* HEADER */}
          <header>
            <h1 className="text-[25px] font-bold tracking-tight text-[#243B4D] sm:text-[32px]">
              Kelola Pendaftaran
            </h1>

            <p className="mt-2 text-xs leading-6 text-[#61768A] sm:text-sm">
              Kelola pendaftaran peserta turnamen Shuttler.
            </p>
          </header>

          {/* STATISTICS */}
          <section className="mt-6 sm:mt-8">
            <StatCard items={stats} />
          </section>

          {/* TABLE */}
          <section className="mt-6 overflow-hidden rounded-[20px] border border-[#E8EBEF] bg-white shadow-sm sm:mt-8 sm:rounded-[22px]">
            {/* FILTER */}
            <div className="flex flex-col gap-4 border-b border-[#EDF0F2] px-4 py-5 sm:px-5 xl:flex-row xl:items-center xl:justify-between">
              <div className="shrink-0">
                <h2 className="text-base font-semibold text-[#243B4D]">
                  Daftar Pendaftaran
                </h2>

                <p className="mt-1 text-xs text-[#8A98A6]">
                  {filteredRegistrations.length} data pendaftaran
                </p>
              </div>

              {/* SEARCH & FILTER */}
              <div className="grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:w-auto xl:flex-1 xl:grid-cols-[minmax(180px,1fr)_180px_180px_180px] xl:max-w-[850px]">
                {/* SEARCH */}
                <div className="relative min-w-0 sm:col-span-2 xl:col-span-1">
                  <FiSearch
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8292A2]"
                    size={16}
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari kode, peserta, kategori..."
                    className="h-10 w-full min-w-0 rounded-lg border border-[#E1E6EA] bg-white pl-9 pr-3 text-sm text-[#354B5A] outline-none transition placeholder:text-[#A0ACB7] focus:border-[#914747]"
                  />
                </div>

                {/* FILTER TURNAMEN */}
                <select
                  value={tournamentFilter}
                  onChange={(e) => setTournamentFilter(e.target.value)}
                  className="h-10 w-full min-w-0 rounded-lg border border-[#E1E6EA] bg-white px-3 text-sm text-[#536A7E] outline-none transition focus:border-[#914747]"
                >
                  <option value="Semua">Semua Turnamen</option>

                  {tournaments.map((tournament) => (
                    <option
                      key={tournament.id}
                      value={String(tournament.id)}
                    >
                      {tournament.nama ||
                        tournament.nama_turnamen ||
                        tournament.name ||
                        `Turnamen ${tournament.id}`}
                    </option>
                  ))}
                </select>

                {/* FILTER PENDAFTARAN */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-10 w-full min-w-0 rounded-lg border border-[#E1E6EA] bg-white px-3 text-sm text-[#536A7E] outline-none transition focus:border-[#914747]"
                >
                  <option value="Semua">Semua Pendaftaran</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="rejected">Rejected</option>
                  <option value="cancelled">Cancelled</option>
                </select>

                {/* FILTER PEMBAYARAN */}
                <select
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value)}
                  className="h-10 w-full min-w-0 rounded-lg border border-[#E1E6EA] bg-white px-3 text-sm text-[#536A7E] outline-none transition focus:border-[#914747]"
                >
                  <option value="Semua">Semua Pembayaran</option>
                  <option value="Belum Bayar">Belum Bayar</option>
                  <option value="Menunggu">Menunggu</option>
                  <option value="Lunas">Lunas</option>
                  <option value="Ditolak">Ditolak</option>
                </select>
              </div>
            </div>

            {/* TABLE CONTENT */}
            <div className="mx-3 mb-4 overflow-hidden rounded-[18px] border border-[#E6EAEE] sm:mx-5">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1250px] border-collapse text-left">
                  <thead className="bg-[#243B4D] text-[11px] font-semibold uppercase tracking-wide text-white">
                    <tr>
                      <th className="px-5 py-4">Pendaftaran</th>
                      <th className="px-5 py-4">Turnamen</th>
                      <th className="px-5 py-4">Kategori</th>
                      <th className="px-5 py-4">Peserta</th>
                      <th className="px-5 py-4">Tanggal</th>
                      <th className="px-5 py-4">Biaya</th>
                      <th className="px-5 py-4">Status Pendaftaran</th>
                      <th className="px-5 py-4">Status Pembayaran</th>
                      <th className="px-5 py-4 text-center">Aksi</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loading ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="py-16 text-center text-sm text-[#9AA6B2]"
                        >
                          <span className="inline-flex items-center gap-2">
                            <FiRefreshCw className="animate-spin" />
                            Memuat data pendaftaran...
                          </span>
                        </td>
                      </tr>
                    ) : paginatedRegistrations.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="py-16 text-center text-sm text-[#9AA6B2]"
                        >
                          Tidak ada data pendaftaran ditemukan.
                        </td>
                      </tr>
                    ) : (
                      paginatedRegistrations.map((item) => {
                        const participants = getParticipants(item);
                        const paymentStatus = getPaymentStatus(item);

                        return (
                          <tr
                            key={item.id}
                            className="border-b border-[#EDF0F2] transition last:border-b-0 hover:bg-[#FAFBFC]"
                          >
                            {/* PENDAFTARAN */}
                            <td className="px-5 py-4">
                              <p className="text-sm font-semibold text-[#243B4D]">
                                {getRegistrationCode(item)}
                              </p>

                              <p className="mt-1 text-xs text-[#97A3AE]">
                                ID #{item.id}
                              </p>
                            </td>

                            {/* TURNAMEN */}
                            <td className="max-w-[210px] px-5 py-4">
                              <p className="line-clamp-2 text-sm font-medium text-[#354B5A]">
                                {getTournamentName(item)}
                              </p>
                            </td>

                            {/* KATEGORI */}
                            <td className="px-5 py-4">
                              <p className="text-sm font-medium text-[#354B5A]">
                                {getSector(item)}
                              </p>

                              <p className="mt-1 text-xs text-[#97A3AE]">
                                {getAgeCategory(item)}
                              </p>
                            </td>

                            {/* PESERTA */}
                            <td className="px-5 py-4">
                              <p className="text-sm font-medium text-[#354B5A]">
                                {participants[0]?.nama_lengkap || "-"}
                              </p>

                              {participants.length > 1 && (
                                <p className="mt-1 text-xs text-[#8A98A6]">
                                  + {participants.length - 1} pemain lainnya
                                </p>
                              )}

                              <p className="mt-1 text-xs text-[#97A3AE]">
                                {participants.length} peserta
                              </p>
                            </td>

                            {/* TANGGAL */}
                            <td className="px-5 py-4">
                              <span className="whitespace-nowrap text-sm text-[#61768A]">
                                {formatDate(item.tanggal_daftar)}
                              </span>
                            </td>

                            {/* BIAYA */}
                            <td className="px-5 py-4">
                              <span className="whitespace-nowrap text-sm font-medium text-[#354B5A]">
                                {formatCurrency(item.total_biaya)}
                              </span>
                            </td>

                            {/* STATUS PENDAFTARAN */}
                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${getRegistrationStatusStyle(
                                  item.status_pendaftaran
                                )}`}
                              >
                                {getRegistrationStatusLabel(
                                  item.status_pendaftaran
                                )}
                              </span>
                            </td>

                            {/* STATUS PEMBAYARAN */}
                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium capitalize ${getPaymentStatusStyle(
                                  paymentStatus
                                )}`}
                              >
                                {paymentStatus}
                              </span>
                            </td>

                            {/* AKSI */}
                            <td className="px-5 py-4">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  type="button"
                                  title="Detail pendaftaran"
                                  onClick={() => openModal(item, "detail")}
                                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E1E6EA] text-[#243B4D] transition hover:border-[#914747] hover:bg-[#914747]/5 hover:text-[#914747]"
                                >
                                  <FiEye size={16} />
                                </button>

                                <button
                                  type="button"
                                  title="Edit pendaftaran"
                                  onClick={() => openModal(item, "edit")}
                                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E1E6EA] text-[#84919D] transition hover:border-[#914747] hover:bg-[#914747]/5 hover:text-[#914747]"
                                >
                                  <FiEdit2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* PAGINATION */}
            {!loading && filteredRegistrations.length > 0 && (
              <div className="flex flex-col gap-3 border-t border-[#EDF0F2] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <p className="text-xs text-[#8A98A6]">
                  Menampilkan{" "}
                  {(currentPage - 1) * PAGE_SIZE + 1}
                  {" - "}
                  {Math.min(
                    currentPage * PAGE_SIZE,
                    filteredRegistrations.length
                  )}{" "}
                  dari {filteredRegistrations.length} pendaftaran
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() =>
                      setPage((prev) => Math.max(1, prev - 1))
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E1E6EA] text-[#52687A] transition hover:bg-[#F5F7F9] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <FiChevronLeft size={16} />
                  </button>

                  <span className="flex h-9 min-w-9 items-center justify-center rounded-lg bg-[#243B4D] px-3 text-xs font-semibold text-white">
                    {currentPage}
                  </span>

                  <span className="text-xs text-[#8A98A6]">
                    dari {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() =>
                      setPage((prev) =>
                        Math.min(totalPages, prev + 1)
                      )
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

      {/* DETAIL / EDIT MODAL */}
      <RegistrationDetailModal
        registration={selectedRegistration}
        mode={modalMode}
        onClose={() => setSelectedRegistration(null)}
        onUpdateStatus={handleUpdateStatus}
      />
    </div>
  );
}

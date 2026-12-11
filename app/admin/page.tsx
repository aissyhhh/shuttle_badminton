"use client";

import { useMemo, useState } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { StatCard } from "@/components/admin/StatCard";
import { Search, MapPin, UserRound } from "lucide-react";
import { Trophy, Users, Wallet, Newspaper } from "lucide-react";

const statistics = [
  {
    title: "Total Event Aktif",
    value: "5",
    description: "+ 1 turnamen dibuka",
    icon: <Trophy size={28} strokeWidth={1.8} />,
    variant: "blue" as const,
  },
  {
    title: "Total Player & Tim",
    value: "37",
    description: "+ 3 Player",
    icon: <Users size={28} strokeWidth={1.8} />,
    variant: "yellow" as const,
  },
  {
    title: "Registrasi",
    value: "Rp.5JT",
    description: "6 transaksi pending",
    icon: <Wallet size={28} strokeWidth={1.8} />,
    variant: "pink" as const,
  },
  {
    title: "Total Artikel",
    value: "17",
    description: "+ 2 artikel",
    icon: <Newspaper size={28} strokeWidth={1.8} />,
    variant: "green" as const,
  },
];

// ========================= EVENTS =========================

const events = [
  {
    code: "EVT-2026-001",
    name: "Kejurda PBSI DIY 2026",
    category: "Tunggal Dewasa",
    location: "DIY Indonesia",
    price: "Rp. 250.000",
    status: "Sedang Berjalan",
    statusColor: "bg-[#E5E7FF] text-[#4E527D]",
    referees: "Budi S..., Hendra W...",
  },
  {
    code: "EVT-2026-002",
    name: "Shuttler Open Championship",
    category: "Ganda Dewasa",
    location: "Jakarta Indonesia",
    price: "Rp. 200.000",
    status: "Pendaftaran Dibuka",
    statusColor: "bg-[#DDF1E1] text-[#295B32]",
    referees: "Andi P..., Rizky A...",
  },
  {
    code: "EVT-2026-003",
    name: "Junior Badminton Cup",
    category: "Junior",
    location: "Bogor Indonesia",
    price: "Rp. 150.000",
    status: "Pendaftaran Ditutup",
    statusColor: "bg-[#FCE8E8] text-[#8E0505]",
    referees: "Doni S..., Fajar R...",
  },
  {
    code: "EVT-2026-004",
    name: "National Badminton Series",
    category: "Tunggal Dewasa",
    location: "Bandung Indonesia",
    price: "Rp. 250.000",
    status: "Selesai (Podium)",
    statusColor: "bg-[#EDE7F2] text-[#773636]",
    referees: "Budi S..., Hendra W...",
  },
];

const PAGE_SIZE = 4;

// ========================= STATUS OPTIONS =========================

const statusOptions = [
  "Semua Status",
  "Sedang Berjalan",
  "Pendaftaran Dibuka",
  "Pendaftaran Ditutup",
  "Selesai (Podium)",
];

// ========================= PAGE =========================

export default function AdminDashboardPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("Semua Status");
  const [page, setPage] = useState(1);

  // ========================= FILTER EVENTS =========================

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const keyword = search.toLowerCase().trim();

      const matchSearch =
        event.name.toLowerCase().includes(keyword) ||
        event.code.toLowerCase().includes(keyword) ||
        event.location.toLowerCase().includes(keyword);

      const matchStatus =
        status === "Semua Status" || event.status === status;

      return matchSearch && matchStatus;
    });
  }, [search, status]);

  // ========================= PAGINATION =========================

  const totalPages = Math.max(
    1,
    Math.ceil(filteredEvents.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const currentEvents = filteredEvents.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // ========================= RENDER =========================

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <AdminSidebar />

      <main className="min-h-screen min-w-0 px-8 py-8 md:ml-[316px] xl:px-10">
        <div className="mx-auto max-w-[1600px]">

          {/* ================= HEADER ================= */}

          <header className="mb-12">
            <h1 className="text-[40px] font-bold leading-tight text-[#24394B]">
              Dashboard
            </h1>

            <p className="mt-2 text-[18px] text-[#52677A]">
              Ringkasan aktivitas turnamen, peserta, dan transaksi secara
              keseluruhan.
            </p>
          </header>

          {/* ================= STATISTICS ================= */}

          <section className="mb-14">
            <StatCard
              items={statistics.map((item) => ({
                label: item.title,
                value: item.value,
                description: item.description,
                icon: item.icon,
                variant: item.variant,
              }))}
            />
          </section>

          {/* ================= EVENT LIST ================= */}

          <section className="overflow-hidden rounded-[20px] bg-white">

            {/* HEADER TABLE */}

            <div className="flex flex-col gap-5 px-6 py-8 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <h2 className="text-[24px] font-bold text-[#24394B]">
                  Daftar Event Terkini
                </h2>

                <p className="mt-2 text-[15px] text-[#52677A]">
                  Kelola status jalannya laga, serta alokasi wasit per kompetisi.
                </p>
              </div>

              {/* SEARCH & FILTER */}

              <div className="flex flex-wrap items-center gap-2">

                {/* SEARCH */}

                <div className="flex items-center gap-2 rounded-lg border border-[#DCE2E8] bg-[#F8FAFC] px-3 py-2.5">
                  <Search size={16} className="shrink-0 text-[#52677A]" />

                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Cari kode atau nama turnamen"
                    className="w-[200px] bg-transparent text-[12px] text-[#24394B] outline-none placeholder:text-[#8795A2]"
                  />
                </div>

                {/* STATUS FILTER */}

                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setPage(1);
                  }}
                  className="cursor-pointer rounded-lg border border-[#DCE2E8] bg-white px-4 py-3 text-[12px] text-[#454545] outline-none transition focus:border-[#894949]"
                >
                  {statusOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>

              </div>
            </div>

            {/* ================= TABLE ================= */}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] border-collapse text-left">

                {/* TABLE HEADER */}

                <thead className="bg-[#24394B] text-[11px] uppercase tracking-wide text-white">
                  <tr>
                    <th className="px-6 py-5 font-semibold">
                      Kode Event
                    </th>

                    <th className="px-6 py-5 font-semibold">
                      Nama Event
                    </th>

                    <th className="px-6 py-5 font-semibold">
                      Kategori & Lokasi
                    </th>

                    <th className="px-6 py-5 font-semibold">
                      Biaya Daftar
                    </th>

                    <th className="px-6 py-5 font-semibold">
                      Status
                    </th>

                    <th className="px-6 py-5 font-semibold">
                      Wasit Tugas
                    </th>

                    <th className="px-6 py-5 text-center font-semibold">
                      Aksi
                    </th>
                  </tr>
                </thead>

                {/* TABLE BODY */}

                <tbody className="divide-y divide-[#E9EDF0]">
                  {currentEvents.length > 0 ? (
                    currentEvents.map((event) => (
                      <tr
                        key={event.code}
                        className="text-[12px] text-[#24394B] transition hover:bg-[#FAF8F8]"
                      >
                        {/* KODE EVENT */}

                        <td className="w-[120px] px-6 py-6 font-bold leading-5 text-[#8E0505]">
                          <span className="block">EVT-</span>
                          <span className="block">2026</span>
                          <span className="block">
                            -{event.code.split("-")[2]}
                          </span>
                        </td>

                        {/* NAMA EVENT */}

                        <td className="px-6 py-6">
                          <p className="max-w-[240px] font-semibold leading-5">
                            {event.name}
                          </p>
                        </td>

                        {/* KATEGORI & LOKASI */}

                        <td className="px-6 py-6">
                          <p className="font-semibold">
                            {event.category}
                          </p>

                          <p className="mt-1 flex items-center gap-1 text-[11px] text-[#52677A]">
                            <MapPin size={13} />
                            {event.location}
                          </p>
                        </td>

                        {/* BIAYA */}

                        <td className="whitespace-nowrap px-6 py-6 font-semibold">
                          {event.price}
                        </td>

                        {/* STATUS */}

                        <td className="px-6 py-6">
                          <span
                            className={`inline-block whitespace-nowrap rounded-full px-3 py-2 text-[10px] font-medium ${event.statusColor}`}
                          >
                            {event.status}
                          </span>
                        </td>

                        {/* WASIT */}

                        <td className="px-6 py-6">
                          <div className="flex items-center gap-2 font-medium">
                            <UserRound
                              size={16}
                              className="shrink-0 text-[#894949]"
                            />

                            <span className="whitespace-nowrap">
                              {event.referees}
                            </span>
                          </div>
                        </td>

                        {/* ACTION */}

                        <td className="px-6 py-6 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              window.location.href = "/admin/tournaments";
                            }}
                            className="rounded-lg bg-[#8E0505] px-5 py-2.5 text-[11px] font-semibold text-white transition hover:bg-[#773636]"
                          >
                            Detail
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-6 py-16 text-center text-[13px] text-[#937A7A]"
                      >
                        Event tidak ditemukan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* ================= PAGINATION ================= */}

            <div className="flex items-center justify-between border-t border-[#EDF0F2] px-6 py-5">
              <p className="text-xs text-[#8A98A6]">
                Menampilkan {currentEvents.length} dari {filteredEvents.length} event
              </p>

              <div className="flex items-center gap-2">

                {/* PREVIOUS */}

                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() =>
                    setPage((prev) => Math.max(1, prev - 1))
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE2E8] text-[#24394B] transition hover:bg-[#F5F7F8] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ‹
                </button>

                {/* PAGE NUMBER */}

                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1
                ).map((number) => (
                  <button
                    key={number}
                    type="button"
                    onClick={() => setPage(number)}
                    className={`h-9 min-w-9 rounded-lg px-2 text-xs transition ${
                      currentPage === number
                        ? "bg-[#8E0505] text-white"
                        : "border border-[#DCE2E8] text-[#24394B] hover:bg-[#F5F7F8]"
                    }`}
                  >
                    {number}
                  </button>
                ))}

                {/* NEXT */}

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() =>
                    setPage((prev) =>
                      Math.min(totalPages, prev + 1)
                    )
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE2E8] text-[#24394B] transition hover:bg-[#F5F7F8] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ›
                </button>
              </div>
            </div>

          </section>
        </div>
      </main>
    </div>
  );
}
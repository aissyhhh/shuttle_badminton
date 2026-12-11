
"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getTournaments } from "@/lib/tournamentsApi";
import { TournamentFilter } from "./TournamentFilter";
import { TournamentCard } from "./TournamentCard";
import { Pagination } from "./Pagination";

const PAGE_SIZE = 5;

// Mengubah ISO date menjadi YYYY-MM-DD berdasarkan waktu WIB
function getWIBDate(dateString: string): string {
  if (!dateString) return "";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function Tournament() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const {
    data: tournaments = [],
    isError,
    isLoading,
  } = useQuery({
    queryKey: ["tournaments"],
    queryFn: getTournaments,
  });

  // Daftar kategori usia dari data backend
  const ageCategories = useMemo(() => {
    return Array.from(
      new Set(
        tournaments.flatMap((tournament) =>
          (tournament.kelas_turnamen ?? [])
            .map((kelas) => kelas.kategori_usia)
            .filter(Boolean)
        )
      )
    ).sort();
  }, [tournaments]);

  // Filter turnamen
  const filteredTournaments = useMemo(() => {
    return tournaments.filter((tournament) => {
      const matchSearch = (tournament.nama ?? "")
        .toLowerCase()
        .includes(search.toLowerCase().trim());

      const matchStatus =
        status === "all" || tournament.status === status;

      // Kategori berdasarkan sektor atau kategori usia
      const matchCategory =
        category === "all" ||
        tournament.kelas_turnamen?.some((kelas) => {
          const sektor = (kelas.sektor ?? "").toLowerCase();
          const kategoriUsia = (kelas.kategori_usia ?? "").toLowerCase();

          const categoryValue = category.toLowerCase();

          const sektorMap: Record<string, string> = {
            ms: "tunggal-putra",
            ws: "tunggal-putri",
            md: "ganda-putra",
            wd: "ganda-putri",
            xd: "ganda-campuran",
          };

          const normalizedSektor = sektor
            .replace(/[\s_]+/g, "-");

          const normalizedCategory = categoryValue
            .replace(/[\s_]+/g, "-");

          return (
            normalizedSektor === normalizedCategory ||
            sektorMap[sektor] === normalizedCategory ||
            kategoriUsia === categoryValue
          );
        });

      // Tanggal pelaksanaan dalam WIB
      const tanggalMulai = getWIBDate(tournament.tanggal_mulai);
      const tanggalBerakhir = getWIBDate(tournament.tanggal_berakhir);

      // Turnamen harus beririsan dengan rentang tanggal yang dipilih
      const matchFromDate =
        !fromDate || tanggalBerakhir >= fromDate;

      const matchToDate =
        !toDate || tanggalMulai <= toDate;

      return (
        matchSearch &&
        matchStatus &&
        matchCategory &&
        matchFromDate &&
        matchToDate
      );
    });
  }, [
    tournaments,
    search,
    status,
    category,
    fromDate,
    toDate,
  ]);

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredTournaments.length / PAGE_SIZE)
  );

  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;

  const currentTournaments = filteredTournaments.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  // Reset halaman ketika filter berubah
  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatus = (value: string) => {
    setStatus(value);
    setPage(1);
  };

  const handleCategory = (value: string) => {
    setCategory(value);
    setPage(1);
  };

  const handleFromDate = (value: string) => {
    setFromDate(value);
    setPage(1);
  };

  const handleToDate = (value: string) => {
    setToDate(value);
    setPage(1);
  };

  return (
    <section className="bg-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-stretch gap-6 lg:flex-row lg:items-start lg:gap-5">
          <TournamentFilter
            search={search}
            status={status}
            category={category}
            fromDate={fromDate}
            toDate={toDate}
            ageCategories={ageCategories}
            onSearchChange={handleSearch}
            onStatusChange={handleStatus}
            onCategoryChange={handleCategory}
            onFromDateChange={handleFromDate}
            onToDateChange={handleToDate}
          />

          <div className="flex flex-1 flex-col gap-3">
            {isLoading ? (
              <div className="flex min-h-50 items-center justify-center text-sm text-[#9BA3AA]">
                Memuat data turnamen...
              </div>
            ) : isError ? (
              <div className="flex min-h-50 items-center justify-center rounded-lg bg-white p-4 text-center text-sm text-red-500 shadow">
                Gagal memuat data turnamen. Silakan coba lagi.
              </div>
            ) : currentTournaments.length > 0 ? (
              currentTournaments.map((tournament) => (
                <TournamentCard
                  key={tournament.id}
                  tournament={tournament}
                />
              ))
            ) : (
              <div className="flex min-h-50 items-center justify-center rounded-lg bg-white shadow">
                <p className="text-sm text-[#9BA3AA]">
                  Turnamen tidak ditemukan.
                </p>
              </div>
            )}
          </div>
        </div>

        {!isLoading && !isError && filteredTournaments.length > 0 && (
          <div className="mt-10 flex justify-center">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>
    </section>
  );
}

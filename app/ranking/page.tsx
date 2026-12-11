
"use client";

import { useEffect, useMemo, useState } from "react";
import { PlayerCategory } from "@/lib/players";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Pagination } from "@/components/Pagination";
import { RankHero } from "@/components/RankHero";
import { RankFilter } from "@/components/RankFilter";
import { RankTable, RankPlayer } from "@/components/RankTable";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337";

const PAGE_SIZE = 10;
interface ApiPlayer {
  id: number;
  player_id?: number;
  nama?: string;
  nama_lengkap?: string;
  nama_panggilan?: string;
  sektor?: string;
  rank?: number;
  point?: number;
  riwayat_turnamen?: {
    pendaftaran_id?: number;
    nama_turnamen?: string;
    status_pendaftaran?: string;
    urutan_pemain?: number;
  } | null;
}

interface ApiResponse {
  message?: string;
  success?: boolean;
  data?: ApiPlayer[];
}

const categoryMap: Record<string, PlayerCategory> = {
  "tunggal putra": "tunggal-putra",
  "tunggal putri": "tunggal-putri",
  "ganda putra": "ganda-putra",
  "ganda putri": "ganda-putri",
  "ganda campuran": "ganda-campuran",
};

export default function RankingPage() {
  const [players, setPlayers] = useState<RankPlayer[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] =
    useState<PlayerCategory>("tunggal-putra");

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchPlayers = async () => {
  try {
    setLoading(true);
    setError("");

    const response = await fetch(`${API_URL}/players`, {
      cache: "no-store",
    });

    const result: ApiResponse | ApiPlayer[] =
      await response.json();

    if (!response.ok) {
      throw new Error(
        (result as ApiResponse).message ||
          "Gagal mengambil data pemain"
      );
    }

    const apiPlayers = Array.isArray(result)
      ? result
      : result.data ?? [];

    const playerMap = new Map<
      string,
      {
        player: RankPlayer;
        tournaments: Set<string>;
      }
    >();

    apiPlayers.forEach((player) => {
      const sector = String(player.sektor ?? "")
        .toLowerCase()
        .trim();

      const category = categoryMap[sector];

      const registrationId =
        player.riwayat_turnamen?.pendaftaran_id;

      const isDoubles = [
        "ganda-putra",
        "ganda-putri",
        "ganda-campuran",
      ].includes(category);

      const playerId = isDoubles && registrationId
        ? `ganda-${registrationId}`
        : String(player.player_id ?? player.id);

      const name =
        player.nama_panggilan ||
        player.nama ||
        player.nama_lengkap ||
        "Pemain";

      const tournamentName =
        player.riwayat_turnamen?.nama_turnamen?.trim();

      const isConfirmed =
        player.riwayat_turnamen?.status_pendaftaran ===
        "confirmed";

      if (!playerMap.has(playerId)) {
        playerMap.set(playerId, {
          player: {
            id: playerId,
            name,
            category,
            points: Number(player.point ?? 0),
            tournaments: 0,
          },
          tournaments: new Set<string>(),
        });
      } else if (isDoubles) {
        const existing = playerMap.get(playerId)!;

        if (!existing.player.name.includes(name)) {
          existing.player.name += ` / ${name}`;
        }
      }

      const existing = playerMap.get(playerId)!;

      if (
        isConfirmed &&
        tournamentName &&
        tournamentName !== "-"
      ) {
        existing.tournaments.add(
          tournamentName.toLowerCase()
        );
      }
    });

    const mappedPlayers: RankPlayer[] = Array.from(
      playerMap.values()
    ).map(({ player, tournaments }) => ({
      ...player,
      tournaments: tournaments.size,
    }));

    setPlayers(mappedPlayers);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Terjadi kesalahan saat mengambil ranking"
    );
  } finally {
    setLoading(false);
  }
};

    fetchPlayers();
  }, []);

  const filteredPlayers = useMemo(() => {
    return players
      .filter((player) => {
        const matchSearch = player.name
          .toLowerCase()
          .includes(search.toLowerCase().trim());

        const matchCategory = player.category === category;

        return matchSearch && matchCategory;
      })
      .sort((a, b) => {
        if (b.points !== a.points) {
          return b.points - a.points;
        }

        return a.name.localeCompare(b.name);
      })
      .map((player, index) => ({
        ...player,
        worldRank: index + 1,
      }));
  }, [players, search, category]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPlayers.length / PAGE_SIZE)
  );

  const safePage = Math.min(page, totalPages);

  const currentPlayers = filteredPlayers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleCategoryChange = (value: PlayerCategory) => {
    setCategory(value);
    setPage(1);
  };

  return (
    <>
      <Navbar />
      <RankHero />

      <main className="min-h-screen bg-white">
        <div className="mx-auto w-full max-w-[1376px] px-4 py-10 sm:px-6 lg:px-8">
          <RankFilter
            search={search}
            category={category}
            onSearchChange={handleSearch}
            onCategoryChange={handleCategoryChange}
          />

          {loading ? (
            <div className="rounded-xl border border-[#D9DDE0] py-16 text-center">
              <p className="text-sm text-[#52616D]">
                Memuat ranking pemain...
              </p>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 py-12 text-center">
              <p className="text-sm font-semibold text-red-700">
                {error}
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 rounded-lg bg-[#263D50] px-5 py-2 text-xs font-semibold text-white"
              >
                Coba Lagi
              </button>
            </div>
          ) : (
            <>
              <RankTable players={currentPlayers} />

              <div className="mt-6 flex justify-center">
                <Pagination
                  currentPage={safePage}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}

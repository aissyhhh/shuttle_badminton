
"use client";

import { useEffect, useMemo, useState } from "react";
import type { PlayerCategory } from "@/lib/players";
import { SearchInput } from "@/components/SearchInput";
import { PlayerFilter } from "@/components/PlayerFilter";
import { PlayerCard } from "@/components/PlayerCard";
import { Pagination } from "@/components/Pagination";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

const PAGE_SIZE = 10;

interface ApiPlayer {
  id: number;
  player_id?: number;
  nama?: string;
  nama_lengkap?: string;
  nama_panggilan?: string;
  country?: string;
  gambar_diri?: string | null;
  sektor?: string;
  rank?: number;
  point?: number;
  pendaftaran_id?: number;
  urutan_pemain?: number;
}

interface ApiResponse {
  success?: boolean;
  message?: string;
  data?: ApiPlayer[];
}

interface TeamMember {
  id: number;
  name: string;
  image: string | null;
}

interface PlayerData {
  id: number;
  name: string;
  country: string;
  image: string | null;
  category: PlayerCategory;
  rank: number;
  point: number;
  pendaftaran_id?: number;
  urutan_pemain: number;
  teamMembers: TeamMember[];
}

const categoryMap: Record<string, PlayerCategory> = {
  "tunggal putra": "tunggal-putra",
  "tunggal putri": "tunggal-putri",
  "ganda putra": "ganda-putra",
  "ganda putri": "ganda-putri",
  "ganda campuran": "ganda-campuran",
};

export function Players() {
  const [players, setPlayers] = useState<PlayerData[]>([]);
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

        // Ubah data API menjadi format frontend.
        const mappedPlayers: PlayerData[] = apiPlayers
          .map((player) => ({
            id: player.player_id ?? player.id,
            name:
              player.nama_panggilan ||
              player.nama ||
              player.nama_lengkap ||
              "Pemain",
            country: player.country ?? "",
            image: player.gambar_diri ?? null,
            category:
              categoryMap[
                String(player.sektor ?? "")
                  .toLowerCase()
                  .trim()
              ],
            rank: Number(player.rank ?? 0),
            point: Number(player.point ?? 0),
            pendaftaran_id: player.pendaftaran_id,
            urutan_pemain: Number(player.urutan_pemain ?? 1),
            teamMembers: [],
          }))
          .filter((player) => Boolean(player.category));

        // Hindari data pemain yang sama muncul berulang kali.
        const uniquePlayers = Array.from(
          new Map(
            mappedPlayers.map((player) => [player.id, player])
          ).values()
        );

        // Kelompokkan pasangan ganda berdasarkan pendaftaran_id.
        const groupedPlayers = new Map<string, PlayerData[]>();

        uniquePlayers.forEach((player) => {
          const isDoubles = player.category.startsWith("ganda-");

          const groupKey =
            isDoubles && player.pendaftaran_id
              ? `${player.pendaftaran_id}-${player.category}`
              : `player-${player.id}`;

          const group = groupedPlayers.get(groupKey) ?? [];

          group.push(player);
          groupedPlayers.set(groupKey, group);
        });

        // Bentuk satu data untuk setiap pemain atau pasangan.
        const finalPlayers: PlayerData[] = Array.from(
          groupedPlayers.values()
        ).map((group) => {
          const sortedMembers = [...group].sort(
            (a, b) => a.urutan_pemain - b.urutan_pemain
          );

          const firstPlayer = sortedMembers[0];

          return {
            ...firstPlayer,
            teamMembers: sortedMembers.map((member) => ({
              id: member.id,
              name: member.name,
              image: member.image,
            })),
          };
        });

        setPlayers(finalPlayers);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengambil data pemain"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchPlayers();
  }, []);

  // Filter berdasarkan nama anggota maupun nama pasangan.
  const filteredPlayers = useMemo(() => {
    return players.filter((player) => {
      const keyword = search.toLowerCase().trim();

      const matchSearch =
        player.teamMembers.some((member) =>
          member.name.toLowerCase().includes(keyword)
        );

      const matchCategory = player.category === category;

      return matchSearch && matchCategory;
    });
  }, [players, search, category]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPlayers.length / PAGE_SIZE)
  );

  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;

  const currentPlayers = filteredPlayers.slice(
    startIndex,
    startIndex + PAGE_SIZE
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
    <div className="mx-10 py-7">
      <div className="mb-9 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="w-full xl:max-w-[420px]">
          <SearchInput
            value={search}
            onChange={handleSearch}
            placeholder="Cari Pemain..."
          />
        </div>

        <PlayerFilter
          category={category}
          onCategoryChange={handleCategoryChange}
        />
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <p className="text-sm text-[#52616D]">
            Memuat data pemain...
          </p>
        </div>
      ) : error ? (
        <div className="py-20 text-center">
          <p className="text-sm font-medium text-red-600">
            {error}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-[#263D50] px-5 py-2 text-sm font-semibold text-white"
          >
            Coba Lagi
          </button>
        </div>
      ) : currentPlayers.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-5">
            {currentPlayers.map((player) => (
              <PlayerCard
                key={player.id}
                player={{
                  ...player,
                  id: String(player.id),
                  image: player.image
                    ? player.image.startsWith("http")
                      ? player.image
                      : `${API_URL}/${player.image.replace(/^\/+/, "")}`
                    : "",
                }}
                teamMembers={player.teamMembers.map((member) => ({
                  ...member,
                  image: member.image
                    ? member.image.startsWith("http")
                      ? member.image
                      : `${API_URL}/${member.image.replace(/^\/+/, "")}`
                    : null,
                }))}
              />
            ))}
          </div>

          <div className="mt-12 flex justify-center">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        </>
      ) : (
        <div className="py-20 text-center">
          <p className="text-[16px] text-[#9BA3AA]">
            Pemain tidak ditemukan.
          </p>
        </div>
      )}
    </div>
  );
}

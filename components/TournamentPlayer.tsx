
"use client";

import { useEffect, useMemo, useState } from "react";
import { SearchInput } from "./SearchInput";
import { FilterButton } from "./FilterButton";
import { Pagination } from "./Pagination";

interface TournamentPlayerProps {
  tournamentId: string;
}

interface ApiParticipant {
  id: number;
  player_id: number;
  nama: string;
  nama_panggilan?: string | null;
  gambar_diri: string | null;
  rank: number | null;
  point: number;
  urutan_pemain: number;
}

interface ApiRegistration {
  id: number;
  pendaftaran_id: number;
  kode_pendaftaran: string;
  kelas_turnamen_id: number;
  sektor: string;
  kategori_usia: string;
  nama_tampil: string;
  jumlah_pemain: number;
  peserta: ApiParticipant[];
}

interface ApiPlayer {
  id: number;
  pendaftaran_id: number;
  nama: string;
  gambar_diri: string | null;
  sektor: string;
  rank: number | null;
  point: number;
  kategori_usia: string | null;
  urutan_pemain: number;
}

type PlayerCategory =
  | "tunggal-putra"
  | "tunggal-putri"
  | "ganda-putra"
  | "ganda-putri"
  | "ganda-campuran";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

const PAGE_SIZE = 10;

const categories: {
  label: string;
  value: PlayerCategory;
  sector: string;
}[] = [
  {
    label: "Tunggal Putra",
    value: "tunggal-putra",
    sector: "Tunggal Putra",
  },
  {
    label: "Tunggal Putri",
    value: "tunggal-putri",
    sector: "Tunggal Putri",
  },
  {
    label: "Ganda Putra",
    value: "ganda-putra",
    sector: "Ganda Putra",
  },
  {
    label: "Ganda Putri",
    value: "ganda-putri",
    sector: "Ganda Putri",
  },
  {
    label: "Ganda Campuran",
    value: "ganda-campuran",
    sector: "Ganda Campuran",
  },
];

function getPlayerImage(image: string | null) {
  if (!image) return null;

  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  return `${API_URL}/${image.replace(/^\/+/, "")}`;
}

function normalizePlayers(
  registrations: ApiRegistration[]
): ApiPlayer[] {
  return registrations.flatMap((registration) => {
    const participants = Array.isArray(registration.peserta)
      ? registration.peserta
      : [];

    return participants.map((participant) => ({
      id: participant.id,
      pendaftaran_id: registration.pendaftaran_id,
      nama:
        participant.nama_panggilan?.trim() ||
        participant.nama?.trim() ||
        registration.nama_tampil ||
        "Tanpa Nama",
      gambar_diri: participant.gambar_diri,
      sektor: registration.sektor,
      rank: participant.rank,
      point: participant.point ?? 0,
      kategori_usia: registration.kategori_usia,
      urutan_pemain: participant.urutan_pemain,
    }));
  });
}

export function TournamentPlayer({
  tournamentId,
}: TournamentPlayerProps) {
  const [players, setPlayers] = useState<ApiPlayer[]>([]);
  const [search, setSearch] = useState("");

  const [category, setCategory] =
    useState<PlayerCategory>("tunggal-putra");

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!tournamentId) return;

    const controller = new AbortController();

    async function fetchPlayers() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/turnamen/${tournamentId}/peserta`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Gagal mengambil data pemain."
          );
        }

        const registrations: ApiRegistration[] =
          Array.isArray(result.data) ? result.data : [];

        const normalizedPlayers = normalizePlayers(registrations);

        console.log("DATA PENDAFTARAN:", registrations);
        console.log("DATA PEMAIN:", normalizedPlayers);

        setPlayers(normalizedPlayers);
      } catch (err) {
        if (
          err instanceof Error &&
          err.name === "AbortError"
        ) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengambil data pemain."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchPlayers();

    return () => controller.abort();
  }, [tournamentId]);

  const filteredPlayers = useMemo(() => {
  const selectedSector = categories.find(
    (item) => item.value === category
  )?.sector;

  return players.filter((player) => {
    const nama = String(player?.nama ?? "");

    const sektor = String(player?.sektor ?? "");

    const matchSearch = nama
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchCategory =
      sektor.trim().toLowerCase() ===
      String(selectedSector ?? "").trim().toLowerCase();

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

  const handleCategory = (value: PlayerCategory) => {
    setCategory(value);
    setPage(1);
  };

  return (
    <section>
      <h2 className="border-b border-[#A5A5A5] pb-3 text-base font-bold text-[#914747]">
        PLAYERS
      </h2>

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="w-full lg:min-w-48 lg:max-w-113 lg:flex-1">
          <SearchInput
            value={search}
            onChange={handleSearch}
            placeholder="Cari Pemain..."
          />
        </div>

        <div className="grid grid-cols-2 gap-3 lg:flex lg:shrink-0 lg:items-center">
          {categories.map((item) => (
            <FilterButton
              key={item.value}
              label={item.label}
              active={category === item.value}
              onClick={() => handleCategory(item.value)}
            />
          ))}
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-lg bg-white shadow-[0_2px_8px_rgba(0,0,0,0.14)]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[11px] text-[#263D50]">
            <thead>
              <tr className="border-b border-[#9BA3AA]">
                <th className="w-16 px-4 py-3 text-left font-semibold">
                  NO
                </th>
                <th className="px-4 py-3 text-left font-semibold">
                  PLAYER
                </th>
                <th className="w-32 px-4 py-3 text-center font-semibold">
                  NATION
                </th>
                <th className="w-36 px-4 py-3 text-center font-semibold">
                  WORLD RANK
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-10 text-center text-[#9BA3AA]"
                  >
                    Memuat data pemain...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-10 text-center text-red-500"
                  >
                    {error}
                  </td>
                </tr>
              ) : currentPlayers.length > 0 ? (
                currentPlayers.map((player, index) => {
                  const image = getPlayerImage(
                    player.gambar_diri
                  );

                  return (
                    <tr
                      key={player.id}
                      className="border-b border-[#D9DDE0] last:border-b-0"
                    >
                      <td className="px-4 py-3">
                        {startIndex + index + 1}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-200">
                            {image ? (
                              <img
                                src={image}
                                alt={player.nama}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span className="text-sm font-semibold text-gray-500">
                                {player.nama
                                  .charAt(0)
                                  .toUpperCase()}
                              </span>
                            )}
                          </div>

                          <span className="font-semibold">
                            {player.nama}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-center">
                        INA
                      </td>

                      <td className="px-4 py-3 text-center font-semibold">
                        {player.rank && player.rank > 0
                          ? `#${player.rank}`
                          : "-"}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={4}
                    className="py-10 text-center text-[#9BA3AA]"
                  >
                    {players.length === 0
                      ? "Belum ada pemain yang terdaftar."
                      : "Pemain tidak ditemukan."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!loading &&
        !error &&
        filteredPlayers.length > 0 && (
          <div className="mt-6 flex justify-center">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        )}
    </section>
  );
}

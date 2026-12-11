
"use client";

import { useEffect, useState } from "react";
import { TurnamenApi } from "@/lib/tournamentsApi";

interface TournamentInfoProps {
  tournament: TurnamenApi;
}

interface KelasTurnamenDisplay {
  id: number;
  sektor: string;
  kategori_usia: string;
  harga: number;
  jumlah_atlet?: number;
  kuota_atlet?: number;
}

interface ParticipantRegistration {
  id: number;
  pendaftaran_id: number;
  kelas_turnamen_id: number;
  jumlah_pemain: number;
  peserta?: unknown[];
}

type RegistrationStatus =
  | "Belum Dibuka"
  | "Dibuka"
  | "Ditutup";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337";

const sektorMap: Record<string, string> = {
  MS: "Tunggal Putra",
  WS: "Tunggal Putri",
  MD: "Ganda Putra",
  WD: "Ganda Putri",
  XD: "Ganda Campuran",
};

function formatDate(date: string) {
  if (!date) return "-";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "-";

  return parsedDate.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatCurrency(price: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(price);
}

function getRegistrationStatus(
  start: string,
  end: string
): RegistrationStatus {
  if (!start || !end) return "Ditutup";

  const now = Date.now();
  const startDate = new Date(start).getTime();
  const endDate = new Date(end).getTime();

  if (
    Number.isNaN(startDate) ||
    Number.isNaN(endDate)
  ) {
    return "Ditutup";
  }

  if (now < startDate) {
    return "Belum Dibuka";
  }

  if (now > endDate) {
    return "Ditutup";
  }

  return "Dibuka";
}

export function TournamentInfo({
  tournament,
}: TournamentInfoProps) {
  const [selectedAge, setSelectedAge] = useState("");

  const [jumlahAtletPerKelas, setJumlahAtletPerKelas] =
    useState<Record<number, number>>({});

  const [loadingParticipants, setLoadingParticipants] =
    useState(true);

  const [participantError, setParticipantError] =
    useState("");

  const kelasTurnamen = (
    tournament.kelas_turnamen ?? []
  ) as unknown as KelasTurnamenDisplay[];

  // ==================================
  // FETCH JUMLAH PESERTA TURNAMEN
  // ==================================

  useEffect(() => {
    const controller = new AbortController();

    async function fetchParticipants() {
      try {
        setLoadingParticipants(true);
        setParticipantError("");

        const response = await fetch(
          `${API_URL}/turnamen/${tournament.id}/peserta`,
          {
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            "Gagal mengambil data peserta turnamen."
          );
        }

        const result = await response.json();

        const participants: ParticipantRegistration[] =
          Array.isArray(result.data)
            ? result.data
            : [];

        const counts: Record<number, number> = {};

        participants.forEach((item) => {
          const kelasId = Number(item.kelas_turnamen_id);

          const jumlah = Number(
            item.jumlah_pemain ??
            item.peserta?.length ??
            0
          );

          if (!kelasId) return;

          counts[kelasId] =
            (counts[kelasId] || 0) + jumlah;
        });

        console.log(
          "JUMLAH ATLET PER KELAS:",
          counts
        );

        setJumlahAtletPerKelas(counts);
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        console.error(
          "Gagal mengambil jumlah atlet:",
          error
        );

        setParticipantError(
          "Jumlah atlet gagal dimuat."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingParticipants(false);
        }
      }
    }

    fetchParticipants();

    return () => {
      controller.abort();
    };
  }, [tournament.id]);

  // ==================================
  // FILTER KATEGORI USIA
  // ==================================

  const kategoriUsia = Array.from(
    new Set(
      kelasTurnamen
        .map((item) => item.kategori_usia)
        .filter(Boolean)
    )
  ).sort((a, b) => {
    const numA = parseInt(a.replace(/\D/g, "")) || 0;
    const numB = parseInt(b.replace(/\D/g, "")) || 0;

    return numA - numB;
  });

  const activeAge = kategoriUsia.includes(selectedAge)
    ? selectedAge
    : kategoriUsia[0] || "";

  const filteredClasses = kelasTurnamen.filter(
    (item) => item.kategori_usia === activeAge
  );

  // ==================================
  // STATUS PENDAFTARAN
  // ==================================

  const registrationStatus = getRegistrationStatus(
    tournament.start_regist,
    tournament.end_regist
  );

  const registrationStyle = {
    "Belum Dibuka":
      "bg-yellow-50 text-yellow-700 border-yellow-200",
    Dibuka:
      "bg-green-50 text-green-700 border-green-200",
    Ditutup:
      "bg-red-50 text-red-700 border-red-200",
  };

  // ==================================
  // RENDER
  // ==================================

  return (
    <section className="mx-auto w-full max-w-7xl rounded-xl bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.10)] sm:p-6 md:p-8 lg:p-9">

      <h2 className="border-b border-[#A5A5A5] pb-3 text-base font-bold text-[#914747]">
        {tournament.nama}
      </h2>

      <div className="grid grid-cols-1 gap-10 py-6 sm:py-8 lg:grid-cols-2 lg:gap-14">

        {/* DETAIL KEJUARAAN */}
        <div>
          <h3 className="text-base font-bold text-[#263D50]">
            DETAIL KEJUARAAN
          </h3>

          <div className="mt-5 space-y-3 text-xs text-[#52616D]">

            <InfoRow
              label="Nama Kejuaraan"
              value={tournament.nama}
            />

            <InfoRow
              label="Kode"
              value={String(tournament.id)}
            />

            <InfoRow
              label="Tanggal Kejuaraan"
              value={`${formatDate(
                tournament.tanggal_mulai
              )} - ${formatDate(
                tournament.tanggal_berakhir
              )}`}
            />

            <InfoRow
              label="Alamat"
              value={
                tournament.alamat ||
                tournament.venue ||
                "-"
              }
            />

            <InfoRow
              label="Negara"
              value="Indonesia"
            />

            <InfoRow
              label="Telp"
              value={tournament.tlp || "-"}
            />

            <InfoRow
              label="Email"
              value={tournament.email || "-"}
            />

          </div>
        </div>

        {/* ATURAN PENDAFTARAN */}
        <div>
          <h3 className="text-base font-bold text-[#263D50]">
            ATURAN PENDAFTARAN
          </h3>

          <div className="mt-5 space-y-3 text-xs text-[#52616D]">

            <InfoRow
              label="Mulai Pendaftaran"
              value={formatDate(
                tournament.start_regist
              )}
            />

            <InfoRow
              label="Akhir Pendaftaran"
              value={formatDate(
                tournament.end_regist
              )}
            />

            <div className="grid grid-cols-[160px_20px_1fr] items-center">
              <span>Status Pendaftaran</span>
              <span>:</span>

              <span
                className={`w-fit rounded-md border px-3 py-1.5 text-[10px] font-bold ${registrationStyle[registrationStatus]}`}
              >
                {registrationStatus.toUpperCase()}
              </span>
            </div>

          </div>
        </div>
      </div>

      {/* GOLONGAN PERTANDINGAN */}
      <div className="mt-5">

        <div className="flex items-center justify-between gap-3">

          <h3 className="text-base font-bold text-[#263D50]">
            Golongan Pertandingan
          </h3>

          <select
            id="kategori-usia"
            value={activeAge}
            onChange={(e) =>
              setSelectedAge(e.target.value)
            }
            disabled={kategoriUsia.length === 0}
            className="w-28 cursor-pointer rounded-md border border-[#D9DDE0] bg-white px-3 py-2 text-xs font-semibold text-[#263D50] outline-none transition focus:border-[#914747] focus:ring-2 focus:ring-[#914747]/10 disabled:cursor-not-allowed disabled:bg-gray-100 sm:w-32"
          >
            {kategoriUsia.length === 0 ? (
              <option value="">
                Belum ada kategori
              </option>
            ) : (
              kategoriUsia.map((usia) => (
                <option key={usia} value={usia}>
                  {usia}
                </option>
              ))
            )}
          </select>

        </div>

        {/* TABLE */}
        <div className="mt-4 overflow-hidden rounded-lg bg-white shadow-[0_2px_8px_rgba(0,0,0,0.14)]">

          <div className="overflow-x-auto">

            <table className="w-full border-collapse text-xs text-[#52616D]">

              <thead>
                <tr className="border-b border-[#A5A5A5]">

                  <th className="px-5 py-4 text-left font-bold text-[#263D50]">
                    KODE
                  </th>

                  <th className="px-5 py-4 text-left font-bold text-[#263D50]">
                    SEKTOR
                  </th>

                  <th className="px-5 py-4 text-left font-bold text-[#263D50]">
                    BIAYA PENDAFTARAN
                  </th>

                  <th className="px-5 py-4 text-center font-bold text-[#263D50]">
                    ATLET MENDAFTAR
                  </th>

                </tr>
              </thead>

              <tbody>

                {filteredClasses.map((item) => {

                  // JUMLAH ATLET BERDASARKAN ID KELAS
                  const jumlahAtlet =
                    jumlahAtletPerKelas[item.id] ??
                    item.jumlah_atlet ??
                    0;

                  // KUOTA DEFAULT 32
                  const kuota =
                    item.kuota_atlet ?? 32;

                  // PERSENTASE PROGRESS BAR
                  const persentase =
                    kuota > 0
                      ? Math.min(
                          (jumlahAtlet / kuota) * 100,
                          100
                        )
                      : 0;

                  return (
                    <tr
                      key={item.id}
                      className="border-b border-[#D9DDE0] last:border-b-0 transition-colors hover:bg-[#FAF7F7]"
                    >

                      <td className="px-5 py-4 font-semibold text-[#914747]">
                        {item.sektor}
                      </td>

                      <td className="px-5 py-4">
                        {sektorMap[item.sektor] ||
                          item.sektor}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {formatCurrency(item.harga)}
                      </td>

                      <td className="min-w-[150px] px-5 py-4">

                        <div className="flex flex-col items-center gap-2">

                          <span className="font-semibold text-[#263D50]">
                            {loadingParticipants
                              ? "Memuat..."
                              : `${jumlahAtlet}/${kuota}`}
                          </span>

                          <div className="h-1.5 w-full max-w-24 overflow-hidden rounded-full bg-[#E8E8E8]">

                            <div
                              className="h-full rounded-full bg-[#914747] transition-all duration-500"
                              style={{
                                width: `${
                                  loadingParticipants
                                    ? 0
                                    : persentase
                                }%`,
                              }}
                            />

                          </div>

                        </div>

                      </td>

                    </tr>
                  );
                })}

                {filteredClasses.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-8 text-center text-[#9BA3AA]"
                    >
                      Belum ada pertandingan untuk kategori ini.
                    </td>
                  </tr>
                )}

              </tbody>
            </table>

          </div>
        </div>

        {participantError && (
          <p className="mt-3 text-xs text-red-600">
            {participantError}
          </p>
        )}

      </div>
    </section>
  );
}

// ==================================
// INFORMATION ROW
// ==================================

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="grid grid-cols-[160px_20px_1fr]">
      <span>{label}</span>
      <span>:</span>
      <span className="break-words">{value}</span>
    </div>
  );
}


"use client";

import { useEffect, useState } from "react";
import {
  FiCalendar,
  FiMapPin,
  FiChevronRight,
} from "react-icons/fi";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

interface PlayerOverviewProps {
  registrationIds: number[];
}

interface MatchData {
  id: number;
  babak?: string;
  status_pertandingan?: string;
  tanggal_pertandingan?: string;
  waktu_pertandingan?: string;
  peserta1_pendaftaran_id?: number | { id?: number };
  peserta2_pendaftaran_id?: number | { id?: number };
  peserta1?: any;
  peserta2?: any;
  turnamen?: any;
  turnamen_id?: any;
  kelas_turnamen_id?: any;
  lapangan_id?: any;
  lapangan?: any;
}

interface MatchCardData {
  id: number;
  opponent: string;
  tournament: string;
  date: string;
  location: string;
  image: string;
}

function getRelation(value: any): any {
  if (Array.isArray(value)) return value[0] || {};
  if (value && typeof value === "object") return value;
  return {};
}

function getId(value: any): number {
  if (value && typeof value === "object") {
    return Number(value.id || value.pendaftaran_id || 0);
  }

  return Number(value || 0);
}

function getNames(value: any): string {
  if (!value) return "";

  if (Array.isArray(value)) {
    return value
      .map((item) => getNames(item))
      .filter(Boolean)
      .join(" / ");
  }

  if (typeof value === "string") return value;

  if (typeof value === "object") {
    const name =
      value.nama_panggilan ||
      value.nama_lengkap ||
      value.nama_tampil ||
      value.nama ||
      value.name;

    if (name) return String(name);

    return getNames(
      value.peserta ||
      value.pemain ||
      value.player
    );
  }

  return "";
}

function getImageUrl(image?: string): string {
  if (!image) return "/shutter.png";

  if (/^https?:\/\//i.test(image)) return image;

  return `${API_URL}/${image.replace(/^\/+/, "")}`;
}

function getMatchDate(match: MatchData): number {
  if (!match.tanggal_pertandingan) return 0;

  const date = new Date(
    `${match.tanggal_pertandingan}T${match.waktu_pertandingan || "00:00:00"}`
  );

  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

function formatDate(date: number): string {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function mapMatch(
  match: MatchData,
  registrationIds: number[],
): MatchCardData | null {
  const peserta1Id = getId(match.peserta1_pendaftaran_id);
  const peserta2Id = getId(match.peserta2_pendaftaran_id);

  const isPlayer1 = registrationIds.includes(peserta1Id);
  const isPlayer2 = registrationIds.includes(peserta2Id);

  if (!isPlayer1 && !isPlayer2) return null;

  const opponent = isPlayer1
    ? getNames(match.peserta2)
    : getNames(match.peserta1);

  const kelas = getRelation(match.kelas_turnamen_id);

  const turnamen = getRelation(
    match.turnamen ||
    match.turnamen_id ||
    kelas.turnamen_id
  );

  const lapangan = getRelation(
    match.lapangan_id || match.lapangan
  );

  const poster =
    turnamen.poster ||
    turnamen.gambar ||
    turnamen.thumbnail ||
    turnamen.banner ||
    turnamen.foto ||
    "";

  return {
    id: match.id,
    opponent: opponent || "Lawan belum tersedia",
    tournament: turnamen.nama || "Turnamen",
    date: formatDate(getMatchDate(match)),
    location:
      turnamen.alamat ||
      turnamen.venue ||
      turnamen.lokasi ||
      lapangan.nama_lapangan ||
      lapangan.nama ||
      "-",
    image: getImageUrl(poster),
  };
}

export function PlayerOverview({
  registrationIds,
}: PlayerOverviewProps) {
  const [nextMatch, setNextMatch] =
    useState<MatchCardData | null>(null);

  const [previousMatch, setPreviousMatch] =
    useState<MatchCardData | null>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (registrationIds.length === 0) {
      setLoading(false);
      return;
    }

    const fetchMatches = async () => {
      try {
        setLoading(true);

        const response = await fetch(
          `${API_URL}/pertandingan`,
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error("Gagal mengambil pertandingan");
        }

        const result = await response.json();

        const matches: MatchData[] = Array.isArray(result)
          ? result
          : Array.isArray(result.data)
            ? result.data
            : Array.isArray(result.data?.data)
              ? result.data.data
              : [];

        const playerMatches = matches
          .filter((match) => {
            const status = String(
              match.status_pertandingan || ""
            ).toLowerCase();

            return (
              status === "terjadwal" ||
              status === "selesai"
            );
          })
          .map((match) => {
            return {
              match,
              date: getMatchDate(match),
              status: String(
                match.status_pertandingan || ""
              ).toLowerCase(),
            };
          })
          .filter(({ match }) =>
            mapMatch(match, registrationIds) !== null
          );

        const upcoming = playerMatches
          .filter(({ status, date }) =>
            status === "terjadwal" &&
            (!date || date >= Date.now())
          )
          .sort((a, b) => {
            if (!a.date) return 1;
            if (!b.date) return -1;
            return a.date - b.date;
          });

        const completed = playerMatches
          .filter(({ status }) => status === "selesai")
          .sort((a, b) => b.date - a.date);

        setNextMatch(
          upcoming.length > 0
            ? mapMatch(upcoming[0].match, registrationIds)
            : null
        );

        setPreviousMatch(
          completed.length > 0
            ? mapMatch(completed[0].match, registrationIds)
            : null
        );
      } catch (error) {
        console.error("Gagal mengambil overview pemain:", error);
        setNextMatch(null);
        setPreviousMatch(null);
      } finally {
        setLoading(false);
      }
    };

    fetchMatches();
  }, [registrationIds]);

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-9">
      <h2 className="mb-6 text-2xl font-bold text-[#243B4D]">
        OVERVIEW
      </h2>

      {loading ? (
        <div className="py-10 text-center text-sm text-[#8997A5]">
          Memuat pertandingan...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <MatchCard
            title="NEXT MATCH"
            match={nextMatch}
            emptyText="Belum ada pertandingan berikutnya."
          />

          <MatchCard
            title="PREVIOUS MATCH"
            match={previousMatch}
            emptyText="Belum ada riwayat pertandingan."
          />
        </div>
      )}
    </section>
  );
}

function MatchCard({
  title,
  match,
  emptyText,
}: {
  title: string;
  match: MatchCardData | null;
  emptyText: string;
}) {
  return (
    <div className="min-h-[165px] rounded-xl border border-[#E9E9E9] bg-white p-5 shadow-[0_3px_12px_rgba(0,0,0,0.12)]">
      <h3 className="mb-3 text-sm font-bold text-[#914747] underline underline-offset-4">
        {title}
      </h3>

      {!match ? (
        <div className="flex min-h-[95px] items-center justify-center">
          <p className="text-center text-xs text-[#9AA3AB]">
            {emptyText}
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <img
            src={match.image}
            alt={match.tournament}
            className="h-[105px] w-[105px] shrink-0 rounded-lg object-cover"
          />

          <div className="min-w-0 flex-1">
            <p className="text-xs text-[#8997A5]">
              VS{" "}
              <span className="font-bold text-[#914747]">
                {match.opponent}
              </span>
            </p>

            <p className="mt-1 line-clamp-2 text-xs font-semibold text-[#536A7E]">
              {match.tournament}
            </p>

            <div className="mt-3 space-y-2">
              <div className="flex items-start gap-2 text-xs text-[#806B6B]">
                <FiCalendar className="mt-0.5 shrink-0" />
                <span>{match.date}</span>
              </div>

              <div className="flex items-start gap-2 text-xs text-[#806B6B]">
                <FiMapPin className="mt-0.5 shrink-0" />
                <span className="line-clamp-2">
                  {match.location}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

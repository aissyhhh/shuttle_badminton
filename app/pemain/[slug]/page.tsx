
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { DetailHero } from "@/components/DetailHero";
import { TournamentHistory } from "@/components/TournamentHistory";
import { apiFetch } from "@/lib/api";

type PlayerCategory =
  | "tunggal-putra"
  | "tunggal-putri"
  | "ganda-putra"
  | "ganda-putri"
  | "ganda-campuran";

interface Player {
  id: string;
  name: string;
  image: string;
  country: string;
  category: PlayerCategory;
  worldRank?: number;
  tournaments?: number;
  points?: string;
  tournamentHistory?: {
    tournament: string;
    date: string;
    result: string;
    position: string;
    year: number;
  }[];
}

interface BackendPlayer {
  id: number;
  player_id?: number;
  nama?: string;
  nama_lengkap?: string;
  nama_panggilan?: string;
  gambar_diri?: string;
  sektor?: string;
  rank?: number;
  point?: number;
  pendaftaran_id?: number;
  urutan_pemain?: number;
}

interface BackendParticipant {
  nama?: string;
  nama_lengkap?: string;
  nama_panggilan?: string;
  pendaftaran_id?: number;
}

interface BackendMatch {
  id: number;
  babak?: string;
  nomor_pertandingan?: number;
  status_pertandingan?: string;
  tanggal_pertandingan?: string;
  waktu_pertandingan?: string;
  court?: string;

  peserta1_pendaftaran_id?: number;
  peserta2_pendaftaran_id?: number;

  peserta1?: BackendParticipant[];
  peserta2?: BackendParticipant[];

  kelas_turnamen_id?: {
    sektor?: string;
    kategori_usia?: string;
    turnamen_id?: number | {
      id?: number;
      nama?: string;
    };
  } | number;
}

interface BackendTournament {
  id: number;
  nama?: string;
  alamat?: string;
  venue?: string;
  poster?: string;
  gambar?: string;
  thumbnail?: string;
  banner?: string;
}

interface PlayerDetailPageProps {
  params: Promise<{ slug: string }>;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

const categoryMap: Record<string, PlayerCategory> = {
  "Tunggal Putra": "tunggal-putra",
  "Tunggal Putri": "tunggal-putri",
  "Ganda Putra": "ganda-putra",
  "Ganda Putri": "ganda-putri",
  "Ganda Campuran": "ganda-campuran",
};

function normalizeName(name?: string) {
  return (name || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function createSlug(name: string, id: number) {
  return `${normalizeName(name)}-${id}`;
}

function getImageUrl(image?: string) {
  if (!image) return "/shutter.png";

  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  if (image.startsWith("/uploads/") || image.startsWith("uploads/")) {
    return `${API_URL}/${image.replace(/^\/+/, "")}`;
  }

  return image.startsWith("/") ? image : `/${image}`;
}

function getTournamentId(
  kelas?: BackendMatch["kelas_turnamen_id"]
): number | undefined {
  if (!kelas || typeof kelas !== "object") {
    return undefined;
  }

  const turnamen = kelas.turnamen_id;

  if (typeof turnamen === "number") {
    return turnamen;
  }

  return turnamen?.id;
}

function getTournamentName(
  match: BackendMatch,
  tournaments: BackendTournament[]
) {
  const kelas = match.kelas_turnamen_id;

  if (!kelas || typeof kelas !== "object") {
    return "Turnamen";
  }

  if (
    typeof kelas.turnamen_id === "object" &&
    kelas.turnamen_id?.nama
  ) {
    return kelas.turnamen_id.nama;
  }

  const tournamentId = getTournamentId(kelas);

  return (
    tournaments.find((item) => item.id === tournamentId)?.nama ||
    "Turnamen"
  );
}

function getTournamentLocation(
  match: BackendMatch,
  tournaments: BackendTournament[]
) {
  const tournamentId = getTournamentId(match.kelas_turnamen_id);

  const tournament = tournaments.find(
    (item) => item.id === tournamentId
  );

  return (
    tournament?.alamat ||
    tournament?.venue ||
    "Lokasi belum tersedia"
  );
}

function getTournamentImage(
  match: BackendMatch,
  tournaments: BackendTournament[]
) {
  const tournamentId = getTournamentId(match.kelas_turnamen_id);

  const tournament = tournaments.find(
    (item) => item.id === tournamentId
  );

  return getImageUrl(
    tournament?.poster ||
    tournament?.gambar ||
    tournament?.thumbnail ||
    tournament?.banner
  );
}

function getParticipantName(
  participants?: BackendParticipant[]
) {
  if (!participants || participants.length === 0) {
    return "Pemain";
  }

  return participants
    .map(
      (player) =>
        player.nama_panggilan ||
        player.nama ||
        player.nama_lengkap ||
        "Pemain"
    )
    .join(" / ");
}

function getMatchDate(date?: string) {
  if (!date) return "-";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }

  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getMatchTimestamp(match: BackendMatch) {
  if (!match.tanggal_pertandingan) {
    return 0;
  }

  const timestamp = new Date(
    match.tanggal_pertandingan
  ).getTime();

  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function getMatchStatus(status?: string) {
  return (status || "").toLowerCase().trim();
}

function isUpcomingMatch(match: BackendMatch) {
  const status = getMatchStatus(match.status_pertandingan);

  return [
    "terjadwal",
    "dijadwalkan",
    "belum dimulai",
  ].includes(status);
}

function isFinishedMatch(match: BackendMatch) {
  return getMatchStatus(match.status_pertandingan) === "selesai";
}

/* =====================================
   MENCARI PEMAIN LAWAN BERDASARKAN
   PENDAFTARAN_ID
===================================== */

function getOpponentPlayers(
  match: BackendMatch,
  registrationIds: number[],
  players: BackendPlayer[]
) {
  const participant1Id = Number(
    match.peserta1_pendaftaran_id
  );

  const participant2Id = Number(
    match.peserta2_pendaftaran_id
  );

  let opponentRegistrationId: number | undefined;

  if (registrationIds.includes(participant1Id)) {
    opponentRegistrationId = participant2Id;
  } else if (registrationIds.includes(participant2Id)) {
    opponentRegistrationId = participant1Id;
  }

  if (!opponentRegistrationId) {
    return [];
  }

  return players
    .filter(
      (player) =>
        Number(player.pendaftaran_id) === opponentRegistrationId
    )
    .sort(
      (a, b) =>
        (a.urutan_pemain ?? 0) - (b.urutan_pemain ?? 0)
    );
}

/* =====================================
   OVERVIEW MATCH CARD
===================================== */

interface OverviewMatchProps {
  title: string;
  match?: BackendMatch;
  registrationIds: number[];
  tournaments: BackendTournament[];
  players: BackendPlayer[];
}

function OverviewMatch({
  title,
  match,
  registrationIds,
  tournaments,
  players,
}: OverviewMatchProps) {
  if (!match) {
    return (
      <div className="rounded-xl bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.12)]">
        <h3 className="mb-4 text-sm font-bold text-[#914747] underline underline-offset-4">
          {title}
        </h3>

        <p className="py-8 text-center text-sm text-[#9BA3AA]">
          Belum ada pertandingan.
        </p>
      </div>
    );
  }

  const tournamentName = getTournamentName(
    match,
    tournaments
  );

  const opponentPlayers = getOpponentPlayers(
    match,
    registrationIds,
    players
  );

  const fallbackOpponent =
    Number(match.peserta1_pendaftaran_id) ===
    Number(registrationIds[0])
      ? getParticipantName(match.peserta2)
      : getParticipantName(match.peserta1);

  const location = getTournamentLocation(
    match,
    tournaments
  );

  const image = getTournamentImage(
    match,
    tournaments
  );

  return (
    <div className="min-w-0 rounded-xl bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.12)]">
      <h3 className="mb-4 text-sm font-bold text-[#914747] underline underline-offset-4">
        {title}
      </h3>

      <div className="flex items-start gap-4">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-[#F2EEEE]">
          <Image
            src={image}
            alt={tournamentName}
            fill
            sizes="96px"
            className="object-cover"
            unoptimized
          />
        </div>

        <div className="min-w-0 space-y-2 text-xs text-[#756060]">
          <p className="break-words leading-5">
            <span className="text-[#914747]">vs</span>{" "}

            {opponentPlayers.length > 0 ? (
              opponentPlayers.map((person, index) => {
                const name =
                  person.nama ||
                  person.nama_lengkap ||
                  person.nama_panggilan ||
                  "Pemain";

                return (
                  <span key={person.id}>
                    <Link
href={`/pemain/${createSlug(name, person.id)}`}                      className="font-bold text-[#914747] transition hover:underline"
                    >
                      {name}
                    </Link>

                    {index < opponentPlayers.length - 1 && " / "}
                  </span>
                );
              })
            ) : (
              <span className="font-bold">
                {fallbackOpponent}
              </span>
            )}
          </p>

          <p className="break-words text-[11px]">
            {tournamentName}
          </p>

          <div className="flex items-center gap-2">
            <span className="text-[#914747]">▦</span>
            <span>
              {getMatchDate(match.tanggal_pertandingan)}
            </span>
          </div>

          <div className="flex items-start gap-2">
            <span className="text-[#914747]">⌖</span>
            <span className="break-words">
              {location}
            </span>
          </div>

          {match.waktu_pertandingan && (
            <p className="text-[11px]">
              Pukul {match.waktu_pertandingan}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/* =====================================
   PLAYER OVERVIEW
===================================== */

interface PlayerOverviewProps {
  matches: BackendMatch[];
  registrationIds: number[];
  tournaments: BackendTournament[];
  players: BackendPlayer[];
}

function PlayerOverview({
  matches,
  registrationIds,
  tournaments,
  players,
}: PlayerOverviewProps) {
  const playerMatches = matches.filter((match) => {
    const participant1Id = Number(
      match.peserta1_pendaftaran_id
    );

    const participant2Id = Number(
      match.peserta2_pendaftaran_id
    );

    return (
      registrationIds.includes(participant1Id) ||
      registrationIds.includes(participant2Id)
    );
  });

  const nextMatch = playerMatches
    .filter(isUpcomingMatch)
    .sort(
      (a, b) =>
        getMatchTimestamp(a) - getMatchTimestamp(b)
    )[0];

  const previousMatch = playerMatches
    .filter(isFinishedMatch)
    .sort(
      (a, b) =>
        getMatchTimestamp(b) - getMatchTimestamp(a)
    )[0];

  return (
    <section className="mx-auto w-full max-w-6xl px-6 pt-10">
      <h2 className="mb-6 text-2xl font-bold text-[#263D50]">
        OVERVIEW
      </h2>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <OverviewMatch
          title="NEXT MATCH"
          match={nextMatch}
          registrationIds={registrationIds}
          tournaments={tournaments}
          players={players}
        />

        <OverviewMatch
          title="PREVIOUS MATCH"
          match={previousMatch}
          registrationIds={registrationIds}
          tournaments={tournaments}
          players={players}
        />
      </div>
    </section>
  );
}

/* =====================================
   PLAYER DETAIL PAGE
===================================== */

export default async function PlayerDetailPage({
  params,
}: PlayerDetailPageProps) {
  const { slug } = await params;

  let player: Player | undefined;
let partners: {
  id: number;
  name: string;
  slug: string;
}[] = [];
  let players: BackendPlayer[] = [];
  let matches: BackendMatch[] = [];
  let tournaments: BackendTournament[] = [];

  let registrationIds: number[] = [];

  try {
    const [
      playerResponse,
      matchResponse,
      tournamentResponse,
    ] = await Promise.all([
      apiFetch<{
        data?: BackendPlayer[] | {
          data?: BackendPlayer[];
        };
      }>("/players"),

      apiFetch<{
        data?: BackendMatch[];
      }>("/pertandingan"),

      apiFetch<{
        data?: BackendTournament[];
      }>("/turnamen"),
    ]);

    /* DATA PEMAIN */

    const rawPlayers = playerResponse?.data;

    players = Array.isArray(rawPlayers)
      ? rawPlayers
      : Array.isArray(rawPlayers?.data)
        ? rawPlayers.data
        : [];

    /* DATA PERTANDINGAN */

    matches = Array.isArray(matchResponse?.data)
      ? matchResponse.data
      : [];

    /* DATA TURNAMEN */

    tournaments = Array.isArray(tournamentResponse?.data)
      ? tournamentResponse.data
      : [];

    /* CARI PEMAIN BERDASARKAN SLUG */

    const item = players.find((p) => {
      const name =
        p.nama ||
        p.nama_lengkap ||
        p.nama_panggilan ||
        "";

      return createSlug(name, p.id) === slug;
    });

    if (item) {
      const name =
        item.nama ||
        item.nama_lengkap ||
        item.nama_panggilan ||
        "Pemain";

      const category =
        categoryMap[item.sektor || ""] ||
        "tunggal-putra";

      /* HILANGKAN DATA PEMAIN DUPLIKAT */

      const uniquePlayers = Array.from(
        new Map(
          players.map((p) => [p.id, p])
        ).values()
      );

      /* HITUNG RANKING BERDASARKAN POIN */

      const sortedPlayers = [...uniquePlayers].sort(
        (a, b) => (b.point ?? 0) - (a.point ?? 0)
      );

      const playerPoints = item.point ?? 0;

      const calculatedRank =
        playerPoints > 0
          ? 1 +
            sortedPlayers.filter(
              (p) => (p.point ?? 0) > playerPoints
            ).length
          : undefined;

      /* AMBIL PARTNER PEMAIN GANDA */

      const isDoubles = category.startsWith("ganda-");

      const team =
        isDoubles && item.pendaftaran_id
          ? players
              .filter(
                (p) =>
                  p.pendaftaran_id === item.pendaftaran_id &&
                  p.sektor === item.sektor
              )
              .sort(
                (a, b) =>
                  (a.urutan_pemain ?? 0) -
                  (b.urutan_pemain ?? 0)
              )
          : [item];

      /* ID PENDAFTARAN UNTUK MENCARI PERTANDINGAN */

      registrationIds = item.pendaftaran_id
        ? [Number(item.pendaftaran_id)]
        : [];

      const teamName = team
        .map(
          (p) =>
            p.nama ||
            p.nama_lengkap ||
            p.nama_panggilan ||
            "Pemain"
        )
        .join(" / ");

      player = {
        id: String(item.id),
        name: teamName,
        image: getImageUrl(item.gambar_diri),
        country: "Indonesia",
        category,
        worldRank: calculatedRank,
        points: playerPoints.toLocaleString("id-ID"),
      };
    }
  } catch (error) {
    console.error(
      "GAGAL MENGAMBIL DETAIL PEMAIN:",
      error
    );
  }

  if (!player) {
    notFound();
  }

  return (
    <>
      <Navbar />

      <DetailHero player={player} />

      <PlayerOverview
        matches={matches}
        registrationIds={registrationIds}
        tournaments={tournaments}
        players={players}
      />

      <section className="mx-auto w-full max-w-6xl px-6 py-10">
        <TournamentHistory player={player} />
      </section>

      <Footer />
    </>
  );
}

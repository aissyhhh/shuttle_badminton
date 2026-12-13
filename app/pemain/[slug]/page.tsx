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
  images?: string[];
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
  kelas_turnamen_id?:
    | {
        sektor?: string;
        kategori_usia?: string;
        turnamen_id?:
          | number
          | {
              id?: number;
              nama?: string;
            };
      }
    | number;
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

function getImageUrl(image?: string | null) {
  if (!image) return "/shutter.png";

  if (/^https?:\/\//i.test(image)) return image;

  if (image.startsWith("/uploads/") || image.startsWith("uploads/")) {
    return `${API_URL}/${image.replace(/^\/+/, "")}`;
  }

  return image.startsWith("/") ? image : `/${image}`;
}

function getTournamentId(
  kelas?: BackendMatch["kelas_turnamen_id"],
): number | undefined {
  if (!kelas || typeof kelas !== "object") return undefined;

  const turnamen = kelas.turnamen_id;

  return typeof turnamen === "number" ? turnamen : turnamen?.id;
}

function getTournamentName(
  match: BackendMatch,
  tournaments: BackendTournament[],
) {
  const kelas = match.kelas_turnamen_id;

  if (!kelas || typeof kelas !== "object") return "Turnamen";

  if (typeof kelas.turnamen_id === "object" && kelas.turnamen_id?.nama) {
    return kelas.turnamen_id.nama;
  }

  const id = getTournamentId(kelas);

  return tournaments.find((item) => item.id === id)?.nama || "Turnamen";
}

function getTournamentLocation(
  match: BackendMatch,
  tournaments: BackendTournament[],
) {
  const id = getTournamentId(match.kelas_turnamen_id);
  const tournament = tournaments.find((item) => item.id === id);

  return tournament?.alamat || tournament?.venue || "Lokasi belum tersedia";
}

function getTournamentImage(
  match: BackendMatch,
  tournaments: BackendTournament[],
) {
  const id = getTournamentId(match.kelas_turnamen_id);
  const tournament = tournaments.find((item) => item.id === id);

  return getImageUrl(
    tournament?.poster ||
      tournament?.gambar ||
      tournament?.thumbnail ||
      tournament?.banner,
  );
}

function getParticipantName(participants?: BackendParticipant[]) {
  if (!participants?.length) return "Pemain";

  return participants
    .map((p) => p.nama_panggilan || p.nama || p.nama_lengkap || "Pemain")
    .join(" / ");
}

function getMatchDate(date?: string) {
  if (!date) return "-";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "-"
    : parsed.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
}

function getMatchTimestamp(match: BackendMatch) {
  const timestamp = match.tanggal_pertandingan
    ? new Date(match.tanggal_pertandingan).getTime()
    : 0;

  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function isUpcomingMatch(match: BackendMatch) {
  return ["terjadwal", "dijadwalkan", "belum dimulai"].includes(
    (match.status_pertandingan || "").toLowerCase().trim(),
  );
}

function isFinishedMatch(match: BackendMatch) {
  return (match.status_pertandingan || "").toLowerCase().trim() === "selesai";
}

function getOpponentPlayers(
  match: BackendMatch,
  registrationIds: number[],
  players: BackendPlayer[],
) {
  const id1 = Number(match.peserta1_pendaftaran_id);
  const id2 = Number(match.peserta2_pendaftaran_id);

  const opponentId = registrationIds.includes(id1)
    ? id2
    : registrationIds.includes(id2)
      ? id1
      : undefined;

  if (!opponentId) return [];

  return players
    .filter((p) => Number(p.pendaftaran_id) === opponentId)
    .sort((a, b) => (a.urutan_pemain ?? 0) - (b.urutan_pemain ?? 0));
}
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

  const opponent = getOpponentPlayers(match, registrationIds, players);

  const fallbackOpponent =
    Number(match.peserta1_pendaftaran_id) === Number(registrationIds[0])
      ? getParticipantName(match.peserta2)
      : getParticipantName(match.peserta1);

  const tournamentName = getTournamentName(match, tournaments);

  return (
    <div className="min-w-0 rounded-xl bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.12)]">
      <h3 className="mb-4 text-sm font-bold text-[#914747] underline underline-offset-4">
        {title}
      </h3>

      <div className="flex items-start gap-4">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-[#F2EEEE]">
          <Image src={getTournamentImage(match, tournaments)} alt={tournamentName} fill
            sizes="96px" unoptimized className="object-cover"
          />
        </div>

        <div className="min-w-0 space-y-2 text-xs text-[#756060]">
          <p className="break-words leading-5">
            <span className="text-[#914747]">vs</span>{" "}
            {opponent.length > 0 ? (
              opponent.map((person, index) => {
                const name =
                  person.nama ||
                  person.nama_lengkap ||
                  person.nama_panggilan ||
                  "Pemain";

                return (
                  <span key={person.id}>
                    <Link href={`/pemain/${createSlug(name, person.id)}`} className="font-bold text-[#914747] hover:underline">
                      {name}
                    </Link>
                    {index < opponent.length - 1 && " / "}
                  </span>
                );
              })
            ) : (
              <span className="font-bold">{fallbackOpponent}</span>
            )}
          </p>

          <p className="break-words text-[11px]">{tournamentName}</p>
          <p>
            <span className="text-[#914747]">▦</span>{" "}
            {getMatchDate(match.tanggal_pertandingan)}
          </p>

          <p className="break-words">
            <span className="text-[#914747]">⌖</span>{" "}
            {getTournamentLocation(match, tournaments)}
          </p>

          {match.waktu_pertandingan && <p>Pukul {match.waktu_pertandingan}</p>}
        </div>
      </div>
    </div>
  );
}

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
  const playerMatches = matches.filter(
    (match) =>
      registrationIds.includes(Number(match.peserta1_pendaftaran_id)) ||
      registrationIds.includes(Number(match.peserta2_pendaftaran_id)),
  );

  const nextMatch = playerMatches
    .filter(isUpcomingMatch)
    .sort((a, b) => getMatchTimestamp(a) - getMatchTimestamp(b))[0];

  const previousMatch = playerMatches
    .filter(isFinishedMatch)
    .sort((a, b) => getMatchTimestamp(b) - getMatchTimestamp(a))[0];

  return (
    <section className="mx-auto w-full max-w-6xl px-6 pt-10">
      <h2 className="mb-6 text-2xl font-bold text-[#263D50]">OVERVIEW</h2>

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


export default async function PlayerDetailPage({
  params,
}: PlayerDetailPageProps) {
  const { slug } = await params;

  let player: Player | undefined;
  let partners: { id: number; name: string; slug: string }[] = [];

  let players: BackendPlayer[] = [];
  let matches: BackendMatch[] = [];
  let tournaments: BackendTournament[] = [];
  let registrationIds: number[] = [];

  try {
    const [playerResponse, matchResponse, tournamentResponse] =
      await Promise.all([
        apiFetch<{ data?: BackendPlayer[] | { data?: BackendPlayer[] } }>(
          "/players",
        ),
        apiFetch<{ data?: BackendMatch[] }>("/pertandingan"),
        apiFetch<{ data?: BackendTournament[] }>("/turnamen"),
      ]);

    const rawPlayers = playerResponse?.data;

    players = Array.isArray(rawPlayers)
      ? rawPlayers
      : Array.isArray(rawPlayers?.data)
        ? rawPlayers.data
        : [];

    matches = Array.isArray(matchResponse?.data) ? matchResponse.data : [];

    tournaments = Array.isArray(tournamentResponse?.data)
      ? tournamentResponse.data
      : [];

    const item = players.find((p) => {
      const name = p.nama || p.nama_lengkap || p.nama_panggilan || "";
      return createSlug(name, p.id) === slug;
    });

    if (item) {
      const name =
        item.nama || item.nama_lengkap || item.nama_panggilan || "Pemain";

      const category = categoryMap[item.sektor || ""] || "tunggal-putra";

      const uniquePlayers = Array.from(
        new Map(players.map((p) => [p.id, p])).values(),
      );

      const sortedPlayers = [...uniquePlayers].sort(
        (a, b) => (b.point ?? 0) - (a.point ?? 0),
      );

      const playerPoints = item.point ?? 0;

      const calculatedRank =
        playerPoints > 0
          ? 1 +
            sortedPlayers.filter((p) => (p.point ?? 0) > playerPoints).length
          : undefined;

      const isDoubles = category.startsWith("ganda-");

      const team =
        isDoubles && item.pendaftaran_id
          ? players
              .filter(
                (p) =>
                  Number(p.pendaftaran_id) === Number(item.pendaftaran_id) &&
                  p.sektor === item.sektor,
              )
              .sort((a, b) => (a.urutan_pemain ?? 0) - (b.urutan_pemain ?? 0))
          : [item];

      registrationIds = item.pendaftaran_id
        ? [Number(item.pendaftaran_id)]
        : [];

      const teamName = team
        .map((p) => p.nama || p.nama_lengkap || p.nama_panggilan || "Pemain")
        .join(" / ");

      const teamImages = team.map((p) => getImageUrl(p.gambar_diri));

      partners = team
        .filter((p) => p.id !== item.id)
        .map((p) => {
          const partnerName =
            p.nama || p.nama_lengkap || p.nama_panggilan || "Pemain";

          return {
            id: p.id,
            name: partnerName,
            slug: createSlug(partnerName, p.id),
          };
        });

      player = {
        id: String(item.id),
        name: teamName,
        image: teamImages[0] || "/shutter.png",
        images: teamImages,
        country: "Indonesia",
        category,
        worldRank: calculatedRank,
        points: playerPoints.toLocaleString("id-ID"),
      };
    }
  } catch (error) {
    console.error("GAGAL MENGAMBIL DETAIL PEMAIN:", error);
  }

  if (!player) notFound();

  return (
    <>
      <Navbar />

      <DetailHero player={player} partners={partners} />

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

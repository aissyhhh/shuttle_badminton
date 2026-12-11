
"use client";

import { useEffect, useMemo, useState } from "react";
import { FilterButton } from "./FilterButton";

interface TournamentDrawProps {
  tournamentId: string;
}

interface TournamentClass {
  id: number;
  sektor: string;
  kategori_usia: string;
  harga: number;
  kapasitas: number;
  turnamen_id: number;
}

interface DrawParticipant {
  pendaftaran_id: number;
}

interface DrawData {
  id: number;
  kelas_turnamen_id: number | { id: number };
  peserta: DrawParticipant[];
  status: "draft" | "published";
}

interface RegistrationParticipant {
  id: number;
  nama?: string;
  nama_lengkap?: string;
  nama_panggilan?: string;
  urutan_pemain?: number;
}

interface RegistrationData {
  id: number;
  pendaftaran_id?: number;
  kelas_turnamen_id: number | { id: number };
  nama_tampil?: string;
  peserta?: RegistrationParticipant[];
}

interface GameData {
  id: number;
  nomor_game: number;
  skor_peserta1: number;
  skor_peserta2: number;
}

interface MatchData {
  id: number;
  kelas_turnamen_id: number | { id: number };
  peserta1_pendaftaran_id: number | null;
  peserta2_pendaftaran_id: number | null;
  pemenang_pendaftaran_id: number | null;
  babak: string;
  nomor_pertandingan: number;
  status_pertandingan: string;
  status_publikasi: string;
  peserta1: RegistrationParticipant[];
  peserta2: RegistrationParticipant[];
  game_pertandingan: GameData[];
}

interface ApiResponse<T> {
  message?: string;
  data?: T;
}

interface DisplaySlot {
  type: "match" | "bye";
  nomor: number;
  match?: MatchData;
  byeName?: string;
}

interface DisplayRound {
  key: string;
  label: string;
  slots: DisplaySlot[];
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

const CARD_WIDTH = 190;
const CARD_HEIGHT = 64;
const COLUMN_WIDTH = 230;
const ROW_GAP = 92;

const ROUND_CONFIG = [
  { key: "Round of 64", label: "ROUND 64" },
  { key: "Round of 32", label: "ROUND 32" },
  { key: "Round of 16", label: "ROUND 16" },
  { key: "Quarter Final", label: "QUARTER FINAL" },
  { key: "Semifinal", label: "SEMI FINAL" },
  { key: "Final", label: "FINAL" },
];

async function readResponse<T>(response: Response): Promise<T> {
  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result?.message || `Request gagal (${response.status})`
    );
  }

  return result.data ?? result;
}

function getClassId(
  value: number | { id: number } | null | undefined
) {
  if (typeof value === "object" && value !== null) {
    return Number(value.id);
  }

  return Number(value);
}

function getRegistrationId(item: RegistrationData) {
  return Number(item.pendaftaran_id ?? item.id);
}

function getRegistrationName(item?: RegistrationData) {
  if (!item) return "";

  if (item.nama_tampil) {
    return item.nama_tampil;
  }

  return [...(item.peserta || [])]
    .sort(
      (a, b) =>
        Number(a.urutan_pemain || 0) -
        Number(b.urutan_pemain || 0)
    )
    .map(
      (player) =>
        player.nama_panggilan ||
        player.nama_lengkap ||
        player.nama ||
        ""
    )
    .filter(Boolean)
    .join(" / ");
}

function getParticipantName(
  participants: RegistrationParticipant[]
) {
  if (!Array.isArray(participants) || participants.length === 0) {
    return "";
  }

  return [...participants]
    .sort(
      (a, b) =>
        Number(a.urutan_pemain || 0) -
        Number(b.urutan_pemain || 0)
    )
    .map(
      (player) =>
        player.nama_panggilan ||
        player.nama_lengkap ||
        player.nama ||
        ""
    )
    .filter(Boolean)
    .join(" / ");
}

function getGameScore(match: MatchData) {
  let score1 = 0;
  let score2 = 0;

  (match.game_pertandingan || []).forEach((game) => {
    const first = Number(game.skor_peserta1 || 0);
    const second = Number(game.skor_peserta2 || 0);
    const highest = Math.max(first, second);
    const difference = Math.abs(first - second);

    if (
      highest >= 21 &&
      (highest === 30 || difference >= 2)
    ) {
      if (first > second) score1++;
      else if (second > first) score2++;
    }
  });

  return { score1, score2 };
}

function getTop(index: number, round: number) {
  return (
    50 +
    index * ROW_GAP * Math.pow(2, round) +
    ((Math.pow(2, round) - 1) * ROW_GAP) / 2
  );
}

export function TournamentDraw({
  tournamentId,
}: TournamentDrawProps) {
  const [classes, setClasses] = useState<TournamentClass[]>([]);
  const [selectedSector, setSelectedSector] = useState("");
  const [selectedAge, setSelectedAge] = useState("");
  const [selectedClassId, setSelectedClassId] = useState<number | null>(
    null
  );

  const [draw, setDraw] = useState<DrawData | null>(null);
  const [matches, setMatches] = useState<MatchData[]>([]);
  const [registrations, setRegistrations] = useState<
    RegistrationData[]
  >([]);

  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingDraw, setLoadingDraw] = useState(false);
  const [error, setError] = useState("");

  // Ambil kelas turnamen
  useEffect(() => {
    const controller = new AbortController();

    async function fetchClasses() {
      try {
        setLoadingClasses(true);
        setError("");

        const response = await fetch(
          `${API_URL}/turnamen/${tournamentId}/kelas-turnamen`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const result = await readResponse<TournamentClass[]>(
          response
        );

        const classList = Array.isArray(result) ? result : [];

        setClasses(classList);

        if (classList.length > 0) {
          setSelectedSector(classList[0].sektor);
          setSelectedAge(classList[0].kategori_usia);
          setSelectedClassId(classList[0].id);
        } else {
          setSelectedClassId(null);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Gagal mengambil kelas turnamen"
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingClasses(false);
        }
      }
    }

    fetchClasses();

    return () => controller.abort();
  }, [tournamentId]);

  // Ambil draw, pertandingan, dan data pendaftaran
  useEffect(() => {
    if (!selectedClassId) {
      setDraw(null);
      setMatches([]);
      setRegistrations([]);
      return;
    }

    const controller = new AbortController();

    async function fetchDraw() {
      try {
        setLoadingDraw(true);
        setError("");

        setDraw(null);
        setMatches([]);
        setRegistrations([]);

        const [drawResponse, matchResponse, registrationResponse] =
          await Promise.all([
            fetch(`${API_URL}/draw/${selectedClassId}`, {
              cache: "no-store",
              signal: controller.signal,
            }),

            fetch(
              `${API_URL}/pertandingan?kelas_turnamen_id=${selectedClassId}`,
              {
                cache: "no-store",
                signal: controller.signal,
              }
            ),

            fetch(`${API_URL}/turnamen/${tournamentId}/peserta`, {
              cache: "no-store",
              signal: controller.signal,
            }),
          ]);

        let drawResult: DrawData | null = null;

        if (drawResponse.status !== 404) {
          drawResult = await readResponse<DrawData>(drawResponse);
        }

        const matchResult = await readResponse<MatchData[]>(
          matchResponse
        );

        const registrationResult =
          await readResponse<RegistrationData[]>(
            registrationResponse
          );

        setDraw(drawResult);
        setMatches(Array.isArray(matchResult) ? matchResult : []);

        setRegistrations(
          Array.isArray(registrationResult)
            ? registrationResult.filter(
                (item) =>
                  getClassId(item.kelas_turnamen_id) ===
                  Number(selectedClassId)
              )
            : []
        );
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Gagal mengambil data draw"
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingDraw(false);
        }
      }
    }

    fetchDraw();

    return () => controller.abort();
  }, [selectedClassId, tournamentId]);

  const sectors = useMemo(() => {
    return [...new Set(classes.map((item) => item.sektor))];
  }, [classes]);

  const availableAges = useMemo(() => {
    return [
      ...new Set(
        classes
          .filter((item) => item.sektor === selectedSector)
          .map((item) => item.kategori_usia)
      ),
    ];
  }, [classes, selectedSector]);

  const selectedClass = useMemo(() => {
    return classes.find((item) => item.id === selectedClassId);
  }, [classes, selectedClassId]);

  function handleSectorChange(sector: string) {
    const firstClass = classes.find(
      (item) => item.sektor === sector
    );

    if (!firstClass) return;

    setSelectedSector(sector);
    setSelectedAge(firstClass.kategori_usia);
    setSelectedClassId(firstClass.id);
  }

  function handleAgeChange(age: string) {
    const selected = classes.find(
      (item) =>
        item.sektor === selectedSector &&
        item.kategori_usia === age
    );

    if (!selected) return;

    setSelectedAge(age);
    setSelectedClassId(selected.id);
  }

  // Susun bracket dan tambahkan slot BYE dari data draw
  const visibleRounds = useMemo<DisplayRound[]>(() => {
    if (!draw || matches.length === 0) return [];

    const drawParticipants = Array.isArray(draw.peserta)
      ? draw.peserta
      : [];

    const participantCount = drawParticipants.length;

    let bracketSize = 2;

    while (bracketSize < participantCount) {
      bracketSize *= 2;
    }

    const byeCount = bracketSize - participantCount;
    const firstRoundMatchCount = bracketSize / 2;

    const actualRounds = ROUND_CONFIG.map((round) => ({
      ...round,
      matches: matches
        .filter(
          (match) =>
            String(match.babak).toLowerCase() ===
            round.key.toLowerCase()
        )
        .sort(
          (a, b) =>
            Number(a.nomor_pertandingan) -
            Number(b.nomor_pertandingan)
        ),
    }));

    const firstRoundIndex = actualRounds.findIndex(
      (round) => round.matches.length > 0
    );

    if (firstRoundIndex === -1) return [];

    return actualRounds
      .map((round, roundIndex) => {
        if (roundIndex !== firstRoundIndex) {
          return {
            key: round.key,
            label: round.label,
            slots: round.matches.map((match) => ({
              type: "match" as const,
              nomor: Number(match.nomor_pertandingan),
              match,
            })),
          };
        }

        const slots: DisplaySlot[] = [];

        for (
          let nomor = 1;
          nomor <= firstRoundMatchCount;
          nomor++
        ) {
          if (nomor <= byeCount) {
            const participant = drawParticipants[nomor - 1];

            const registration = registrations.find(
              (item) =>
                getRegistrationId(item) ===
                Number(participant?.pendaftaran_id)
            );

            const name = getRegistrationName(registration);

            slots.push({
              type: "bye",
              nomor,
              byeName:
                name ||
                `Peserta #${participant?.pendaftaran_id ?? "-"}`,
            });
          } else {
            const match = round.matches.find(
              (item) =>
                Number(item.nomor_pertandingan) === nomor
            );

            if (match) {
              slots.push({
                type: "match",
                nomor,
                match,
              });
            }
          }
        }

        return {
          key: round.key,
          label: round.label,
          slots,
        };
      })
      .filter((round) => round.slots.length > 0);
  }, [draw, matches, registrations]);

  const firstRoundSlots =
    visibleRounds[0]?.slots.length || 1;

  const bracketHeight = Math.max(
    320,
    50 +
      (firstRoundSlots - 1) * ROW_GAP +
      CARD_HEIGHT +
      80
  );

  return (
    <section className="w-full">
      <div className="flex flex-col gap-4 border-b border-[#D9DDE0] pb-4 md:flex-row md:items-center md:justify-between">
        <h2 className="text-base font-bold tracking-wide text-[#303B43]">
          DRAW PERTANDINGAN
        </h2>

        {draw && (
          <span
            className={`w-fit rounded-md px-3 py-1.5 text-[11px] font-semibold ${
              draw.status === "published"
                ? "bg-[#E7EEE9] text-[#496553]"
                : "bg-[#F0ECE5] text-[#806A49]"
            }`}
          >
            {draw.status === "published"
              ? "DRAW DIPUBLIKASIKAN"
              : "DRAFT"}
          </span>
        )}
      </div>

      {/* Filter sektor */}
      <div className="mt-5 flex flex-wrap gap-2">
        {sectors.map((sector) => (
          <FilterButton
            key={sector}
            label={sector}
            active={selectedSector === sector}
            onClick={() => handleSectorChange(sector)}
          />
        ))}
      </div>

      {/* Filter kategori usia */}
      {availableAges.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-medium text-[#68737B]">
            Kategori usia:
          </span>

          {availableAges.map((age) => (
            <button
              key={age}
              type="button"
              onClick={() => handleAgeChange(age)}
              className={`rounded-md border px-4 py-2 text-xs font-semibold transition ${
                selectedAge === age
                  ? "border-[#3D5261] bg-[#3D5261] text-white"
                  : "border-[#D5DADD] bg-white text-[#53616A] hover:bg-[#F2F4F5]"
              }`}
            >
              {age}
            </button>
          ))}
        </div>
      )}

      {/* Informasi kelas */}
      {selectedClass && (
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-[#E0E4E6] bg-[#F7F8F8] px-4 py-3">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wide text-[#8A949B]">
              Kelas pertandingan
            </p>
            <p className="mt-1 text-sm font-semibold text-[#303B43]">
              {selectedClass.sektor} · {selectedClass.kategori_usia}
            </p>
          </div>

          <div className="h-7 w-px bg-[#D9DEE1]" />

          <div>
            <p className="text-[10px] font-medium uppercase tracking-wide text-[#8A949B]">
              Kapasitas
            </p>
            <p className="mt-1 text-sm font-semibold text-[#303B43]">
              {selectedClass.kapasitas} peserta
            </p>
          </div>

          <div className="h-7 w-px bg-[#D9DEE1]" />

          <div>
            <p className="text-[10px] font-medium uppercase tracking-wide text-[#8A949B]">
              ID kelas
            </p>
            <p className="mt-1 text-sm font-semibold text-[#303B43]">
              #{selectedClass.id}
            </p>
          </div>
        </div>
      )}

      {/* Bracket */}
      <div className="mt-6 overflow-hidden rounded-xl border border-[#E0E4E6] bg-white">
        {loadingClasses || loadingDraw ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#D9DEE1] border-t-[#536B7B]" />
            <p className="text-sm text-[#89939A]">
              Memuat data draw...
            </p>
          </div>
        ) : error ? (
          <div className="flex min-h-[250px] flex-col items-center justify-center px-5 text-center">
            <p className="text-sm font-semibold text-[#8B4949]">
              Gagal memuat draw
            </p>
            <p className="mt-2 text-xs text-[#89939A]">
              {error}
            </p>
          </div>
        ) : classes.length === 0 ? (
          <EmptyState message="Belum ada kelas turnamen yang tersedia." />
        ) : !draw ? (
          <EmptyState message="Draw untuk kelas ini belum tersedia." />
        ) : draw.status !== "published" ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center px-5 text-center">
            <h3 className="text-sm font-semibold text-[#303B43]">
              Draw belum dipublikasikan
            </h3>
            <p className="mt-2 max-w-sm text-xs leading-6 text-[#89939A]">
              Pengundian peserta untuk kelas ini sudah tersimpan,
              tetapi belum dipublikasikan oleh admin.
            </p>
          </div>
        ) : matches.length === 0 ? (
          <EmptyState message="Belum ada pertandingan yang tersedia untuk draw ini." />
        ) : visibleRounds.length === 0 ? (
          <EmptyState message="Babak pertandingan belum tersedia." />
        ) : (
          <div className="overflow-x-auto">
            <div
              className="relative p-5"
              style={{
                width:
                  visibleRounds.length * COLUMN_WIDTH + 40,
                height: bracketHeight,
              }}
            >
              {/* Garis penghubung */}
              {visibleRounds.map((round, index) => {
                if (index === visibleRounds.length - 1) {
                  return null;
                }

                return (
                  <Lines
                    key={`lines-${round.key}`}
                    round={index}
                    matchCount={round.slots.length}
                  />
                );
              })}

              {/* Kolom babak */}
              {visibleRounds.map((round, roundIndex) => (
                <div
                  key={round.key}
                  className="absolute left-0 top-0"
                  style={{
                    width: COLUMN_WIDTH,
                    left: roundIndex * COLUMN_WIDTH,
                  }}
                >
                  <div className="absolute left-0 top-0 flex w-full justify-center">
                    <div className="w-[190px] rounded-t-md bg-[#3D5261] py-2.5 text-center text-[10px] font-semibold tracking-wide text-white">
                      {round.label}
                    </div>
                  </div>

                  {round.slots.map((slot, index) => (
                    <div
                      key={`${round.key}-${slot.nomor}`}
                      className="absolute"
                      style={{
                        left: 22,
                        top: getTop(
                          slot.nomor - 1,
                          roundIndex
                        ),
                        width: CARD_WIDTH,
                      }}
                    >
                      {roundIndex === 0 && (
                        <MatchNumber index={index} />
                      )}

                      {slot.type === "bye" ? (
                        <ByeCard name={slot.byeName || "TBD"} />
                      ) : slot.match ? (
                        <MatchCard match={slot.match} />
                      ) : null}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex min-h-[250px] items-center justify-center px-5 text-center">
      <p className="text-sm text-[#89939A]">{message}</p>
    </div>
  );
}

function MatchNumber({ index }: { index: number }) {
  return (
    <div className="absolute -left-5 top-1/2 flex -translate-y-1/2 flex-col justify-between text-[9px] font-semibold text-[#64727B]">
      <span>{index * 2 + 1}</span>
      <span>{index * 2 + 2}</span>
    </div>
  );
}

function ByeCard({ name }: { name: string }) {
  return (
    <div className="overflow-hidden rounded-md border border-[#DCE1E4] bg-white shadow-[0_2px_5px_rgba(0,0,0,0.07)]">
      <div className="flex h-8 items-center gap-2 bg-[#E8EEE9] px-2">
        <span className="min-w-0 flex-1 truncate text-[9px] font-bold text-[#425E4B]">
          {name}
        </span>

        <span className="rounded bg-[#D5E2D8] px-1.5 py-0.5 text-[8px] font-bold text-[#496553]">
          LOLOS
        </span>
      </div>

      <div className="flex h-8 items-center border-t border-[#DCE5DE] bg-white px-2">
        <span className="text-[9px] font-semibold text-[#89939A]">
          BYE
        </span>
      </div>
    </div>
  );
}

function MatchCard({ match }: { match: MatchData }) {
  const player1 = getParticipantName(match.peserta1 || []);
  const player2 = getParticipantName(match.peserta2 || []);

  const score = getGameScore(match);

  const winnerId = Number(match.pemenang_pendaftaran_id);

  const winner1 =
    winnerId !== 0 &&
    winnerId === Number(match.peserta1_pendaftaran_id);

  const winner2 =
    winnerId !== 0 &&
    winnerId === Number(match.peserta2_pendaftaran_id);

  return (
    <div className="overflow-hidden rounded-md border border-[#DCE1E4] bg-white shadow-[0_2px_5px_rgba(0,0,0,0.07)]">
      <PlayerRow
        name={player1}
        score={score.score1}
        winner={winner1}
      />

      <PlayerRow
        name={player2}
        score={score.score2}
        winner={winner2}
      />
    </div>
  );
}

function PlayerRow({
  name,
  score,
  winner,
}: {
  name: string;
  score: number;
  winner: boolean;
}) {
  return (
    <div
      className={`flex h-8 items-center gap-2 border-b border-[#E6E9EB] px-2 last:border-0 ${
        winner ? "bg-[#E8EEE9]" : "bg-white"
      }`}
    >
      <span
        className={`min-w-0 flex-1 truncate text-[9px] ${
          winner
            ? "font-bold text-[#425E4B]"
            : name
              ? "font-medium text-[#46545D]"
              : "text-[#A0A9AE]"
        }`}
      >
        {name || "TBD"}
      </span>

      <span
        className={`text-[10px] font-bold ${
          winner ? "text-[#425E4B]" : "text-[#64727B]"
        }`}
      >
        {score > 0 ? score : "-"}
      </span>
    </div>
  );
}

function Lines({
  matchCount,
  round,
}: {
  matchCount: number;
  round: number;
}) {
  const pairCount = Math.floor(matchCount / 2);

  return (
    <>
      {Array.from({ length: pairCount }).map((_, index) => {
        const first = getTop(index * 2, round);
        const second = getTop(index * 2 + 1, round);

        const firstCenter = first + CARD_HEIGHT / 2;
        const secondCenter = second + CARD_HEIGHT / 2;
        const middle = (firstCenter + secondCenter) / 2;

        const left =
          round * COLUMN_WIDTH + 22 + CARD_WIDTH;

        return (
          <div key={index}>
            <div
              className="absolute h-px bg-[#B9C1C6]"
              style={{
                left,
                top: firstCenter,
                width: 23,
              }}
            />

            <div
              className="absolute h-px bg-[#B9C1C6]"
              style={{
                left,
                top: secondCenter,
                width: 23,
              }}
            />

            <div
              className="absolute w-px bg-[#B9C1C6]"
              style={{
                left: left + 23,
                top: firstCenter,
                height: secondCenter - firstCenter,
              }}
            />

            <div
              className="absolute h-px bg-[#B9C1C6]"
              style={{
                left: left + 23,
                top: middle,
                width: COLUMN_WIDTH - 23,
              }}
            />
          </div>
        );
      })}
    </>
  );
}

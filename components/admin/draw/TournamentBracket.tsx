"use client";

import { Trophy, Check } from "lucide-react";

export type Participant = {
  id: number;
  pendaftaran_id?: number;
  nama: string;
  gambar_diri?: string | null;
  sektor: string;
  rank?: number | null;
  point?: number | null;
  kategori_usia?: string | null;
  urutan_pemain?: number;
};

export type DrawMatch = {
  id: string;
  player1: Participant | null;
  player2: Participant | null;
  winner: Participant | null;
};

export type DrawRound = {
  name: string;
  matches: DrawMatch[];
};

interface Props {
  rounds?: DrawRound[];
  readOnly?: boolean;
  onSelectWinner?: (
    roundIndex: number,
    matchIndex: number,
    player: Participant
  ) => void;
}

export default function TournamentBracket({
  rounds = [],
  readOnly = false,
  onSelectWinner,
}: Props) {
  if (!rounds.length) return null;

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <h2 className="text-base font-bold text-[#24394B]">
          Draw Bracket
        </h2>

        <p className="mt-1 text-xs text-gray-500">
          {readOnly
            ? "Hasil pertandingan diperbarui otomatis dari Live Score."
            : "Pilih pemenang pertandingan untuk simulasi bracket."}
        </p>
      </div>

      <div className="overflow-x-auto pb-5">
        <div className="flex min-w-max items-start gap-10">
          {rounds.map((round, roundIndex) => (
            <div
              key={`${round.name}-${roundIndex}`}
              className="w-[230px] shrink-0"
            >
              <div className="mb-5 rounded-lg bg-[#24394B] px-4 py-3 text-center">
                <p className="text-xs font-bold tracking-wide text-white">
                  {round.name}
                </p>
              </div>

              <div className="flex flex-col gap-6">
                {(round.matches ?? []).map((match, matchIndex) => {
                  const player1 = match.player1;
                  const player2 = match.player2;
                  const isBye = Boolean(player1 && !player2);

                  const renderPlayer = (
                    player: Participant | null,
                    index: number
                  ) => {
                    const isWinner =
                      Boolean(player && match.winner?.id === player.id);

                    const content = (
                      <>
                        <span className="truncate text-xs font-semibold">
                          {player?.nama || "Menunggu pemain"}
                        </span>

                        {isWinner && (
                          <Check
                            size={15}
                            className="shrink-0 text-[#914747]"
                          />
                        )}
                      </>
                    );

                    const className = `flex min-h-[48px] w-full items-center justify-between gap-2 px-3 py-2 text-left ${
                      isWinner
                        ? "bg-[#F8EEEE] text-[#914747]"
                        : player
                          ? "text-gray-700"
                          : "bg-gray-50 text-gray-400"
                    } ${
                      index === 0 ? "border-b border-gray-100" : ""
                    }`;

                    if (readOnly || !player || !onSelectWinner) {
                      return (
                        <div
                          key={index}
                          className={className}
                        >
                          {content}
                        </div>
                      );
                    }

                    return (
                      <button
                        key={index}
                        type="button"
                        onClick={() =>
                          onSelectWinner(
                            roundIndex,
                            matchIndex,
                            player
                          )
                        }
                        className={`${className} transition hover:bg-gray-50`}
                      >
                        {content}
                      </button>
                    );
                  };

                  return (
                    <div
                      key={match.id}
                      className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm"
                    >
                      {renderPlayer(player1, 0)}
                      {renderPlayer(player2, 1)}

                      {isBye && (
                        <div className="border-t border-gray-100 bg-gray-50 px-3 py-2">
                          <span className="text-[10px] font-bold text-[#64788A]">
                            BYE — Lolos otomatis
                          </span>
                        </div>
                      )}

                      {match.winner && player1 && player2 && (
                        <div className="flex items-center gap-1 border-t border-gray-100 bg-gray-50 px-3 py-2">
                          <Trophy
                            size={11}
                            className="text-[#914747]"
                          />
                          <span className="text-[10px] font-semibold text-[#914747]">
                            Pemenang pertandingan
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

"use client";

import { Trophy, Check } from "lucide-react";

interface Props {
  rounds: DrawRound[];
  onSelectWinner: (
    roundIndex: number,
    matchIndex: number,
    player: Participant
  ) => void;
}

export default function TournamentBracket({
  rounds,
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
          Pilih pemenang pertandingan untuk melanjutkan ke babak berikutnya.
        </p>
      </div>

      <div className="overflow-x-auto pb-5">
        <div className="flex min-w-max items-start gap-10">
          {rounds.map((round, roundIndex) => (
            <div key={roundIndex} className="w-[230px] shrink-0">
              <div className="mb-5 rounded-lg bg-[#24394B] px-4 py-3 text-center">
                <p className="text-xs font-bold tracking-wide text-white">
                  {round.name}
                </p>
              </div>

              <div className="flex flex-col gap-6">
                {round.matches.map((match, matchIndex) => (
                  <div
                    key={match.id}
                    className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm"
                  >
                    {[match.player1, match.player2].map((player, index) => {
                      const isWinner =
                        !!player && match.winner?.id === player.id;

                      return (
                        <button
                          key={index}
                          type="button"
                          disabled={!player}
                          onClick={() => {
                            if (player) {
                              onSelectWinner(roundIndex, matchIndex, player);
                            }
                          }}
                          className={`flex min-h-[48px] w-full items-center justify-between gap-2 px-3 py-2 text-left transition ${
                            isWinner
                              ? "bg-[#F8EEEE] text-[#914747]"
                              : player
                                ? "text-gray-700 hover:bg-gray-50"
                                : "bg-gray-50 text-gray-400"
                          } ${
                            index === 0 ? "border-b border-gray-100" : ""
                          }`}
                        >
                          <span className="truncate text-xs font-semibold">
                            {player?.nama || "Menunggu pemain"}
                          </span>

                          {isWinner && (
                            <Check
                              size={15}
                              className="shrink-0 text-[#914747]"
                            />
                          )}
                        </button>
                      );
                    })}

                    {match.player1 && !match.player2 && (
                      <div className="border-t border-gray-100 bg-gray-50 px-3 py-1.5 text-[10px] font-semibold text-gray-500">
                        BYE — Lolos otomatis
                      </div>
                    )}

                    {match.winner && match.player1 && match.player2 && (
                      <div className="flex items-center gap-1 border-t border-gray-100 bg-gray-50 px-3 py-1.5">
                        <Trophy size={11} className="text-[#914747]" />
                        <span className="text-[10px] font-semibold text-[#914747]">
                          Pemenang dipilih
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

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
export interface RankPlayer {
  id: string;
  name: string;
  category?: string;
  worldRank?: number;
  tournaments?: number;
  points: number;
}

interface RankingTableProps {
  players: RankPlayer[];
}

export function RankTable({ players }: RankingTableProps) {
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-[0_2px_10px_rgba(0,0,0,0.10)]">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-[#8795A1] bg-[#F5F6F7] text-left text-xs text-[#263D50]">
              <th className="px-5 py-4 font-semibold">RANK</th>
              <th className="px-5 py-4 font-semibold">NAME</th>
              <th className="px-5 py-4 text-center font-semibold">
                NATION
              </th>
              <th className="px-5 py-4 text-center font-semibold">
                TOURNAMENTS
              </th>
              <th className="px-5 py-4 text-center font-semibold">
                POINTS
              </th>
            </tr>
          </thead>

          <tbody>
            {players.length > 0 ? (
              players.map((player) => (
                <tr
                  key={player.id}
                  className="border-b border-gray-200 text-sm text-[#263D50] transition hover:bg-[#F8F9FA]"
                >
                  <td className="px-5 py-4 font-bold">
                    {player.worldRank}
                  </td>

                  <td className="max-w-100 px-5 py-4 font-semibold">
                    {player.name}
                  </td>

                  <td className="px-5 py-4 text-center font-semibold">
                    INA
                  </td>

                  <td className="px-5 py-4 text-center">
                    {player.tournaments ?? "-"}
                  </td>

                  <td className="px-5 py-4 text-center font-bold text-[#3D5261]">
                    {player.points.toLocaleString("id-ID")}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={5}
                  className="py-12 text-center text-sm text-[#9BA3AA]"
                >
                  Pemain belum memiliki data ranking.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
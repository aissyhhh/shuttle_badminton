"use client";

import { X } from "lucide-react";

type KelasTurnamen = {
  id: number;
  sektor: string;
  kategori_usia: string;
  harga: number;
  kapasitas: number;
  turnamen_id: number | { id: number,  nama: string; } | null;
};

type Tournament = {
  id: number;
  nama: string;
  kelas: KelasTurnamen[];
};

type Props = {
  tournament: Tournament | null;
  onClose: () => void;
};

const sectorLabels: Record<string, string> = {
  "Tunggal Putra": "Tunggal Putra",
  "Tunggal Putri": "Tunggal Putri",
  "Ganda Putra": "Ganda Putra",
  "Ganda Putri": "Ganda Putri",
  "Ganda Campuran": "Ganda Campuran",
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0,
  }).format(value || 0);
}

export function TournamentCategoryModal({
  tournament,
  onClose,
}: Props) {
  if (!tournament) return null;

  const classes = tournament.kelas || [];
  const tournamentName = tournament.nama;
  const categories = Array.from(
    new Set(classes.map((item) => item.kategori_usia).filter(Boolean))
  );
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]" onClick={onClose}>
      <div className="flex max-h-[90vh] w-full max-w-[1000px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()} >
        <div className="flex shrink-0 items-start justify-between border-b border-[#EAEAEA] px-6 py-5 md:px-8">
          <div>
            <h2 className="text-[20px] font-bold text-[#24394B]">
              Detail Kategori Turnamen
            </h2>

            <p className="mt-1 text-sm text-[#52677A]">
              {tournamentName}
            </p>
          </div>

          <button type="button" onClick={onClose} className="rounded-lg p-2 text-[#7A8792] transition hover:bg-[#F5F5F5] hover:text-[#8E0505]" aria-label="Tutup modal">
            <X size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-6 md:px-8">
          {categories.length > 0 ? (
            <div className="space-y-6">
              {categories.map((category) => {
                const categoryClasses = classes.filter(
                  (item) => item.kategori_usia === category
                );

                return (
                  <div key={category} className="overflow-hidden rounded-2xl border border-[#E6EAE5]">
                    <div className="flex items-center justify-between bg-[#EDF4ED] px-5 py-4">
                      <div>
                        <h3 className="text-lg font-bold text-[#355640]">
                          {category}
                        </h3>

                        <p className="mt-1 text-sm text-[#758679]">
                          {categoryClasses.length} sektor tersedia
                        </p>
                      </div>

                      <span className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-[#52745B]">
                        {category}
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[500px] text-left">
                        <thead className="bg-[#FAFBFA] text-[11px] uppercase text-[#7A8980]">
                          <tr>
                            <th className="px-5 py-4 font-semibold">Sektor</th>
                            <th className="px-5 py-4 font-semibold">Harga</th>
                            <th className="px-5 py-4 text-right font-semibold">Kapasitas</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-[#EEEEEE]">
                          {categoryClasses.map((item) => (
                            <tr key={item.id} className="text-sm text-[#354A3D] transition hover:bg-[#FAFCFA]">
                              <td className="px-5 py-4 font-medium">
                                {item.sektor}
                              </td>

                              <td className="whitespace-nowrap px-5 py-4">
                                {formatRupiah(item.harga)}
                              </td>

                              <td className="whitespace-nowrap px-5 py-4 text-right">
                                {item.kapasitas} peserta
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-16 text-center text-sm text-[#8A98A6]">
              Belum ada kategori pertandingan.
            </div>
          )}
        </div>

        <div className="flex shrink-0 justify-end border-t border-[#EAEAEA] px-6 py-5 md:px-8">
          <button type="button" onClick={onClose} className="rounded-lg bg-[#8E0505] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#773636]">
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

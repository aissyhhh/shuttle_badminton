"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiX, FiAlertTriangle, FiXCircle } from "react-icons/fi";

import { TournamentForm } from "@/components/admin/TournamentForm";
import {
  getTournamentById,
  getTournamentClasses,
  cancelTournament,
} from "@/lib/admin-tournaments";

type Props = {
  mode: "create" | "edit";
  tournamentId?: number | null;
  onClose: () => void;
};

export function TournamentModal({
  mode,
  tournamentId,
  onClose,
}: Props) {
  const router = useRouter();

  const [tournament, setTournament] = useState<any>(null);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (mode !== "edit" || !tournamentId) return;

    const id = tournamentId;

    async function fetchData() {
      try {
        setLoading(true);
        setError("");

        const [tournamentData, classData] = await Promise.all([
          getTournamentById(String(id)),
          getTournamentClasses(id),
        ]);

        setTournament(tournamentData);
        setClasses(classData);
      } catch {
        setError("Gagal mengambil data turnamen.");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [mode, tournamentId]);

  // Setelah berhasil menyimpan, tutup modal dan refresh halaman.
  const handleSuccess = () => {
    onClose();
    router.refresh();
  };

  const handleCancelTournament = async () => {
    if (!tournamentId) return;

    const confirmed = window.confirm(
      "Apakah kamu yakin ingin membatalkan turnamen ini? Status turnamen akan berubah menjadi Dibatalkan."
    );

    if (!confirmed) return;

    try {
      setCancelLoading(true);
      setError("");

      await cancelTournament(tournamentId);

      alert("Turnamen berhasil dibatalkan.");

      onClose();
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal membatalkan turnamen."
      );
    } finally {
      setCancelLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 md:pl-[316px]"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-[1100px] flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h2 className="text-xl font-bold text-[#24394B]">
              {mode === "create" ? "Buat Turnamen" : "Edit Turnamen"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {mode === "create"
                ? "Tambahkan turnamen baru."
                : "Perbarui informasi turnamen."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {mode === "edit" &&
              tournament?.status !== "dibatalkan" && (
                <button
                  type="button"
                  onClick={handleCancelTournament}
                  disabled={cancelLoading || loading}
                  className="flex items-center gap-2 rounded-lg border border-[#F0CACA] bg-[#FCE8E8] px-3 py-2 text-xs font-semibold text-[#8E0505] transition hover:bg-[#F8DADA] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FiXCircle size={15} />

                  {cancelLoading
                    ? "Membatalkan..."
                    : "Batalkan Turnamen"}
                </button>
              )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-[#8E0505]"
            >
              <FiX size={20} />
            </button>
          </div>
        </div>

        {/* CONTENT */}
        <div className="overflow-y-auto p-6">
          {loading ? (
            <p className="py-12 text-center text-sm text-gray-500">
              Memuat data turnamen...
            </p>
          ) : error ? (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <FiAlertTriangle className="mt-0.5 shrink-0" />
              {error}
            </div>
          ) : mode === "edit" && !tournament ? (
            <p className="py-12 text-center text-sm text-gray-500">
              Data turnamen tidak ditemukan.
            </p>
          ) : (
            <>
              {tournament?.status === "dibatalkan" && (
                <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-[#8E0505]">
                  <FiXCircle size={17} />
                  Turnamen ini sudah dibatalkan.
                </div>
              )}

              <TournamentForm
                mode={mode}
                initialTournament={
                  mode === "edit" ? tournament : undefined
                }
                initialClasses={
                  mode === "edit" ? classes : undefined
                }
                onSuccess={handleSuccess}
                onCancel={onClose}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
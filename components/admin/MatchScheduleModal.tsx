
"use client";

import { useEffect, useState } from "react";
import {
  FiCalendar,
  FiClock,
  FiMapPin,
  FiPlus,
  FiTrash2,
  FiUser,
  FiX,
} from "react-icons/fi";
import { apiFetch } from "@/lib/api";

type MatchData = {
  id: number;
  no_pertandingan: number;
  turnamen: string;
  sektor: string;
  kategori_usia: string;
  babak: string;
  peserta1: string;
  peserta2: string;
  tanggal: string;
  waktu: string;
  court: string;
  status: string;
  lapanganId?: number | null;
  penugasan_wasit?: {
    wasit_id: number;
    peran: string;
    nama?: string;
  }[];
};

type Props = {
  match: MatchData;
  onClose: () => void;
  onSuccess: () => void;
};

type Official = {
  wasit_id: string;
  peran: string;
};

function getData(response: any): any[] {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  return [];
}

function getDate(value: string) {
  if (!value) return "";
  return value.slice(0, 10);
}

function getTime(value: string) {
  if (!value) return "";
  return value.slice(0, 5);
}

const inputClass =
  "h-12 w-full rounded-xl border border-[#E2E6EA] bg-white px-4 text-sm text-[#243B4D] outline-none transition placeholder:text-gray-400 focus:border-[#8E0505] focus:ring-2 focus:ring-[#8E0505]/10 disabled:cursor-not-allowed disabled:bg-gray-100";

const labelClass =
  "mb-2 flex items-center gap-2 text-sm font-semibold text-[#243B4D]";

export function MatchScheduleModal({
  match,
  onClose,
  onSuccess,
}: Props) {
  const [lapangan, setLapangan] = useState<any[]>([]);
  const [wasitList, setWasitList] = useState<any[]>([]);

  const [lapanganId, setLapanganId] = useState(
    match.lapanganId ? String(match.lapanganId) : ""
  );
  const [tanggal, setTanggal] = useState(getDate(match.tanggal));
  const [waktu, setWaktu] = useState(getTime(match.waktu));

  const [officials, setOfficials] = useState<Official[]>(
    match.penugasan_wasit?.length
      ? match.penugasan_wasit.map((item) => ({
          wasit_id: String(item.wasit_id),
          peran: item.peran,
        }))
      : [{ wasit_id: "", peran: "wasit_utama" }]
  );

  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchOptions() {
      try {
        setLoadingData(true);

        const [lapanganResponse, userResponse] = await Promise.all([
          apiFetch("/lapangan"),
          apiFetch("/users"),
        ]);

        setLapangan(getData(lapanganResponse));

        setWasitList(
          getData(userResponse).filter(
            (user: any) =>
              user.role === "wasit" &&
              user.status_akun === "aktif"
          )
        );
      } catch (err: any) {
        setError(
          err.message || "Gagal mengambil data lapangan dan wasit."
        );
      } finally {
        setLoadingData(false);
      }
    }

    fetchOptions();
  }, []);

  function addOfficial() {
    setOfficials((prev) => [
      ...prev,
      { wasit_id: "", peran: "service_judge" },
    ]);
  }

  function updateOfficial(
    index: number,
    key: keyof Official,
    value: string
  ) {
    setOfficials((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, [key]: value } : item
      )
    );
  }

  function removeOfficial(index: number) {
    setOfficials((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSave() {
    setError("");

    if (!lapanganId || !tanggal || !waktu) {
      setError("Lapangan, tanggal, dan waktu wajib diisi.");
      return;
    }

    const validOfficials = officials.filter(
      (item) => item.wasit_id
    );

    if (validOfficials.length === 0) {
      setError("Tambahkan minimal satu wasit utama.");
      return;
    }

    const mainReferee = validOfficials.filter(
      (item) => item.peran === "wasit_utama"
    );

    if (mainReferee.length !== 1) {
      setError(
        "Setiap pertandingan wajib memiliki tepat satu wasit utama."
      );
      return;
    }

    const refereeIds = validOfficials.map((item) => item.wasit_id);

    if (new Set(refereeIds).size !== refereeIds.length) {
      setError(
        "Wasit yang sama tidak boleh ditugaskan lebih dari satu kali."
      );
      return;
    }

    try {
      setSaving(true);

      await apiFetch(`/pertandingan/${match.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          lapangan_id: Number(lapanganId),
          tanggal_pertandingan: tanggal,
          waktu_pertandingan: waktu,
          penugasan_wasit: validOfficials.map((item) => ({
            wasit_id: Number(item.wasit_id),
            peran: item.peran,
          })),
        }),
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || "Gagal menyimpan perubahan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-[#152536]/60 p-4 backdrop-blur-sm md:pl-[316px]">
      <div className="flex max-h-[92vh] w-full max-w-[950px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-[#F7F8FA] shadow-2xl">

        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#914747]">
              Pengaturan pertandingan
            </p>

            <h2 className="mt-1 text-xl font-bold text-[#243B4D]">
              Atur Lapangan & Wasit
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Atur jadwal dan petugas pertandingan.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-full border border-[#8E0505]/10 bg-[#8E0505]/5 px-4 py-2 text-sm font-bold text-[#8E0505]">
              Match {String(match.no_pertandingan).padStart(2, "0")}
            </span>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-[#8E0505]"
              aria-label="Tutup modal"
            >
              <FiX size={21} />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-6">

          {/* INFORMASI PERTANDINGAN */}
          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8E0505]/10 text-[#8E0505]">
                <FiCalendar size={19} />
              </div>

              <div>
                <h3 className="text-base font-bold text-[#243B4D]">
                  Informasi Pertandingan
                </h3>
                <p className="text-xs text-gray-500">
                  Detail pertandingan yang akan diatur.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-gray-400">
                  Turnamen
                </p>
                <p className="mt-2 font-semibold text-[#243B4D]">
                  {match.turnamen}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-gray-400">
                  Kelas Turnamen
                </p>
                <p className="mt-2 font-semibold text-[#243B4D]">
                  {match.sektor} {match.kategori_usia}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-gray-400">
                  Babak
                </p>
                <p className="mt-2 font-semibold text-[#243B4D]">
                  {match.babak}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-gray-400">
                  Status
                </p>
                <p className="mt-2 font-semibold capitalize text-[#243B4D]">
                  {match.status.replaceAll("_", " ")}
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-100 bg-[#F7F8FA] p-4">
                <p className="text-xs font-medium text-gray-400">
                  Peserta 1
                </p>
                <p className="mt-2 font-bold text-[#243B4D]">
                  {match.peserta1}
                </p>
              </div>

              <div className="rounded-xl border border-gray-100 bg-[#F7F8FA] p-4">
                <p className="text-xs font-medium text-gray-400">
                  Peserta 2
                </p>
                <p className="mt-2 font-bold text-[#243B4D]">
                  {match.peserta2}
                </p>
              </div>
            </div>
          </section>

          {/* JADWAL DAN LAPANGAN */}
          <section className="mt-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8E0505]/10 text-[#8E0505]">
                <FiMapPin size={19} />
              </div>

              <div>
                <h3 className="text-base font-bold text-[#243B4D]">
                  Jadwal dan Lapangan
                </h3>
                <p className="text-xs text-gray-500">
                  Tentukan lokasi dan waktu pertandingan.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div>
                <label className={labelClass}>
                  <FiMapPin size={16} />
                  Lapangan
                </label>

                <select
                  value={lapanganId}
                  onChange={(e) => setLapanganId(e.target.value)}
                  disabled={loadingData}
                  className={inputClass}
                >
                  <option value="">Pilih lapangan</option>
                  {lapangan.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nama_lapangan ||
                        item.nama ||
                        `Lapangan ${item.id}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  <FiCalendar size={16} />
                  Tanggal
                </label>

                <input
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  <FiClock size={16} />
                  Waktu
                </label>

                <input
                  type="time"
                  value={waktu}
                  onChange={(e) => setWaktu(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="my-7 border-t border-gray-100" />

            {/* WASIT */}
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-base font-bold text-[#243B4D]">
                  Penugasan Wasit
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Tentukan wasit yang bertugas dalam pertandingan.
                </p>
              </div>

              <button
                type="button"
                onClick={addOfficial}
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#8E0505]/20 bg-[#8E0505]/5 px-4 text-sm font-semibold text-[#8E0505] transition hover:bg-[#8E0505]/10"
              >
                <FiPlus size={17} />
                Tambah Wasit
              </button>
            </div>

            <div className="mt-5 space-y-3">
              {officials.map((official, index) => (
                <div
                  key={index}
                  className="grid gap-3 rounded-xl border border-gray-200 bg-[#FAFBFC] p-4 sm:grid-cols-[1fr_1fr_44px]"
                >
                  <div>
                    <label className={labelClass}>
                      <FiUser size={16} />
                      Akun Wasit
                    </label>

                    <select
                      value={official.wasit_id}
                      onChange={(e) =>
                        updateOfficial(index, "wasit_id", e.target.value)
                      }
                      disabled={loadingData}
                      className={inputClass}
                    >
                      <option value="">Pilih wasit</option>

                      {wasitList.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.name || user.nama || user.email}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Peran
                    </label>

                    <select
                      value={official.peran}
                      onChange={(e) =>
                        updateOfficial(index, "peran", e.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="wasit_utama">
                        Wasit Utama
                      </option>
                      <option value="service_judge">
                        Service Judge
                      </option>
                      <option value="hakim_garis">
                        Hakim Garis
                      </option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => removeOfficial(index)}
                      disabled={officials.length === 1}
                      title="Hapus wasit"
                      className="flex h-12 w-full items-center justify-center rounded-xl border border-red-100 bg-white text-[#914747] transition hover:border-[#8E0505] hover:bg-[#8E0505]/5 hover:text-[#8E0505] disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <FiTrash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#243B4D]/5 px-4 py-3">
              <FiUser className="mt-0.5 shrink-0 text-[#243B4D]" size={15} />
              <p className="text-xs leading-5 text-[#536A7E]">
                Setiap pertandingan wajib memiliki tepat satu wasit utama.
                Satu wasit hanya boleh memiliki satu tugas dalam pertandingan
                yang sama.
              </p>
            </div>
          </section>

          {/* ERROR */}
          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <FiX className="mt-0.5 shrink-0" size={17} />
              {error}
            </div>
          )}

          {/* LOADING */}
          {loadingData && (
            <p className="mt-4 text-center text-sm text-gray-500">
              Memuat data lapangan dan wasit...
            </p>
          )}
        </div>

        {/* FOOTER */}
        <div className="flex justify-end gap-3 border-t border-gray-200 bg-white px-6 py-5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-[#536A7E] transition hover:bg-gray-50 disabled:opacity-50"
          >
            Kembali
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loadingData}
            className="rounded-xl bg-[#8E0505] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#720404] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      </div>
    </div>
  );
}

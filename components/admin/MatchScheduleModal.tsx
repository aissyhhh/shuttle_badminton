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

const inputClass =
  "w-full min-w-0 rounded-xl border border-[#E2E6EA] bg-white px-4 py-3 text-sm text-[#243B4D] outline-none transition focus:border-[#8E0505] focus:ring-2 focus:ring-[#8E0505]/10 disabled:bg-gray-100";

const labelClass =
  "mb-2 flex items-center gap-2 text-sm font-semibold text-[#243B4D]";

const iconBox =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#8E0505]/10 text-[#8E0505]";

const sectionClass =
  "rounded-2xl border border-gray-200 bg-white p-5 sm:p-6";

function getData(response: any): any[] {
  return Array.isArray(response)
    ? response
    : Array.isArray(response?.data)
      ? response.data
      : [];
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="mt-2 break-words text-sm font-semibold text-[#243B4D]">
        {value || "-"}
      </p>
    </div>
  );
}

export function MatchScheduleModal({ match, onClose, onSuccess }: Props) {
  const [lapangan, setLapangan] = useState<any[]>([]);
  const [wasitList, setWasitList] = useState<any[]>([]);
  const [lapanganId, setLapanganId] = useState(
    match.lapanganId ? String(match.lapanganId) : "",
  );
  const [tanggal, setTanggal] = useState(match.tanggal?.slice(0, 10) || "");
  const [waktu, setWaktu] = useState(match.waktu?.slice(0, 5) || "");
  const [officials, setOfficials] = useState<Official[]>(
    match.penugasan_wasit?.length
      ? match.penugasan_wasit.map(({ wasit_id, peran }) => ({
          wasit_id: String(wasit_id),
          peran,
        }))
      : [{ wasit_id: "", peran: "wasit_utama" }],
  );

  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchOptions() {
      try {
        const [lapanganRes, userRes] = await Promise.all([
          apiFetch("/lapangan"),
          apiFetch("/users"),
        ]);

        setLapangan(getData(lapanganRes));
        setWasitList(
          getData(userRes).filter(
            (user: any) =>
              user.role === "wasit" && user.status_akun === "aktif",
          ),
        );
      } catch (err: any) {
        setError(err.message || "Gagal mengambil data lapangan dan wasit.");
      } finally {
        setLoadingData(false);
      }
    }

    fetchOptions();
  }, []);

  function updateOfficial(index: number, key: keyof Official, value: string) {
    setOfficials((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, [key]: value } : item,
      ),
    );
  }

  function handleOfficial(action: "add" | "remove", index?: number) {
    setOfficials((prev) =>
      action === "add"
        ? [...prev, { wasit_id: "", peran: "service_judge" }]
        : prev.filter((_, i) => i !== index),
    );
  }

  async function handleSave() {
    setError("");

    if (!lapanganId || !tanggal || !waktu) {
      return setError("Lapangan, tanggal, dan waktu wajib diisi.");
    }

    const validOfficials = officials.filter((item) => item.wasit_id);
    const mainReferee = validOfficials.filter(
      (item) => item.peran === "wasit_utama",
    );
    const refereeIds = validOfficials.map((item) => item.wasit_id);

    if (!validOfficials.length) {
      return setError("Tambahkan minimal satu wasit utama.");
    }

    if (mainReferee.length !== 1) {
      return setError("Setiap pertandingan wajib memiliki tepat satu wasit utama.");
    }

    if (new Set(refereeIds).size !== refereeIds.length) {
      return setError("Wasit yang sama tidak boleh ditugaskan lebih dari satu kali.");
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

  const sections = [
    { label: "Turnamen", value: match.turnamen },
    { label: "Kelas Turnamen", value: `${match.sektor} ${match.kategori_usia}` },
    { label: "Babak", value: match.babak },
    { label: "Status", value: match.status.replaceAll("_", " ") },
  ];

  const scheduleFields = [
    { label: "Lapangan", icon: <FiMapPin size={16} /> },
    { label: "Tanggal", icon: <FiCalendar size={16} /> },
    { label: "Waktu", icon: <FiClock size={16} /> },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 md:pl-[316px]"onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl"onClick={(e) => e.stopPropagation()} >
        <div className="border-b border-gray-200 px-5 py-6 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#914747]">
                Pengaturan Pertandingan
              </p>
              <h2 className="mt-3 text-xl font-bold text-[#243B4D] sm:text-2xl">
                Atur Lapangan & Wasit
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Atur jadwal dan petugas pertandingan.
              </p>
              <span className="mt-4 inline-flex rounded-full border border-[#8E0505]/10 bg-[#8E0505]/5 px-4 py-2 text-sm font-bold text-[#8E0505]">
                Match {String(match.no_pertandingan).padStart(2, "0")}
              </span>
            </div>

            <button type="button" onClick={onClose} aria-label="Tutup modal"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-[#8E0505]"
            >
              <FiX size={21} />
            </button>
          </div>
        </div>

        <div className="space-y-5 px-4 py-5 sm:px-7 sm:py-6">
          <section className={sectionClass}>
            <div className="flex items-center gap-3">
              <div className={iconBox}>
                <FiCalendar size={19} />
              </div>
              <div>
                <h3 className="font-bold text-[#243B4D]">
                  Informasi Pertandingan
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Detail pertandingan yang akan diatur.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {sections.map((item) => (
                <InfoItem key={item.label} {...item} />
              ))}
            </div>

            <div className="mt-6 space-y-3">
              {[match.peserta1, match.peserta2].map((peserta, index) => (
                <div key={index}>
                  {index === 1 && (
                    <div className="flex justify-center py-1">
                      <span className="rounded-full bg-[#EDF0F2] px-4 py-1 text-xs font-bold text-gray-400">
                        VS
                      </span>
                    </div>
                  )}
                  <div className="rounded-xl bg-[#F7F8FA] p-4">
                    <p className="text-xs text-gray-400">
                      Peserta {index + 1}
                    </p>
                    <p className="mt-2 break-words text-sm font-bold text-[#243B4D]">
                      {peserta}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className={sectionClass}>
            <div className="flex items-center gap-3">
              <div className={iconBox}>
                <FiMapPin size={19} />
              </div>
              <div>
                <h3 className="font-bold text-[#243B4D]">
                  Jadwal dan Lapangan
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Tentukan lokasi dan waktu pertandingan.
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              {scheduleFields.map((field, index) => (
                <div key={field.label}>
                  <label className={labelClass}>
                    {field.icon}
                    {field.label}
                  </label>

                  {index === 0 ? (
                    <select value={lapanganId} onChange={(e) => setLapanganId(e.target.value)}
                      disabled={loadingData}
                      className={inputClass}
                    >
                      <option value="">Pilih lapangan</option>
                      {lapangan.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.nama_lapangan || item.nama || `Lapangan ${item.id}`}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={index === 1 ? "date" : "time"}
                      value={index === 1 ? tanggal : waktu}
                      onChange={(e) =>
                        index === 1
                          ? setTanggal(e.target.value)
                          : setWaktu(e.target.value)
                      }
                      className={inputClass}
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="my-7 border-t border-gray-100" />
            <div>
              <h3 className="font-bold text-[#243B4D]">Penugasan Wasit</h3>
              <p className="mt-1 text-xs text-gray-500">
                Tentukan petugas yang bertanggung jawab dalam pertandingan.
              </p>

              <button type="button" onClick={() => handleOfficial("add")}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#8E0505]/20 bg-[#8E0505]/5 px-4 py-3 text-sm font-semibold text-[#8E0505] transition hover:bg-[#8E0505]/10 sm:w-auto"
              >
                <FiPlus size={17} />
                Tambah Wasit
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {officials.map((official, index) => (
                <div key={index} className="rounded-xl border border-gray-200 bg-[#FAFBFC] p-4" >
                  <div className="mb-4 flex items-center justify-between">
                    <p className="text-sm font-bold text-[#243B4D]">
                      Wasit {index + 1}
                    </p>
                    <button type="button" onClick={() => handleOfficial("remove", index)}
                      disabled={officials.length === 1} title="Hapus wasit"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[#914747] transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <FiTrash2 size={17} />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className={labelClass}>
                        <FiUser size={16} />
                        Akun Wasit
                      </label>
                      <select value={official.wasit_id}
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
                      <label className={labelClass}>Peran Wasit</label>
                      <select value={official.peran}
                        onChange={(e) =>
                          updateOfficial(index, "peran", e.target.value)
                        }
                        className={inputClass}
                      >
                        <option value="wasit_utama">Wasit Utama</option>
                        <option value="service_judge">Service Judge</option>
                        <option value="hakim_garis">Hakim Garis</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-xl bg-[#243B4D]/5 p-4">
              <p className="text-xs leading-relaxed text-[#536A7E]">
                Setiap pertandingan wajib memiliki tepat satu wasit utama. Wasit yang sama tidak boleh ditugaskan lebih dari satu kali dalam pertandingan yang sama.
              </p>
            </div>
          </section>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {loadingData && (
            <p className="py-4 text-center text-sm text-gray-500">
              Memuat data lapangan dan wasit...
            </p>
          )}
        </div>

        <div className="border-t border-gray-200 bg-white px-4 py-4 sm:px-7">
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={handleSave}
              disabled={saving || loadingData}
              className="w-full rounded-xl bg-[#8E0505] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#720404] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

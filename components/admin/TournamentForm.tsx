
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  API_URL,
  createTournament,
  updateTournament,
  uploadTournamentImage,
  type Tournament,
  type TournamentClass,
  type TournamentPayload,
} from "@/lib/admin-tournaments";

import { apiFetch } from "@/lib/api";

interface Props {
  mode: "create" | "edit";
  initialTournament?: Tournament;
  initialClasses?: TournamentClass[];
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface Lapangan {
  id: number;
  turnamen_id: number | { id: number };
  nama_lapangan: string;
  status: "aktif" | "nonaktif";
}

const emptyTournament = {
  slug: "",
  gambar: "",
  nama: "",
  tanggal_mulai: "",
  tanggal_berakhir: "",
  venue: "",
  alamat: "",
  tlp: "",
  email: "",
  start_regist: "",
  end_regist: "",
};

const emptyClass: TournamentClass = {
  sektor: "Tunggal Putra",
  kategori_usia: "U17",
  harga: 150000,
  kapasitas: 32,
};

const sectors = [
  "Tunggal Putra",
  "Tunggal Putri",
  "Ganda Putra",
  "Ganda Putri",
  "Ganda Campuran",
];

const ages = ["U13", "U15", "U17", "U19", "Dewasa"];

const inputClass =
  "mt-2 w-full min-w-0 rounded-xl border border-[#D8C8C5] bg-white px-4 py-3 text-sm text-[#24394B] outline-none transition placeholder:text-gray-400 focus:border-[#894949] focus:ring-2 focus:ring-[#894949]/10";

const labelClass = "block text-sm font-semibold text-[#24394B]";

function formatDateForInput(value?: string | null) {
  if (!value) return "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function generateSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function FormSection({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#EFE6E4] bg-white p-4 sm:p-6">
      <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[#EFE6E4] pb-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-[#24394B]">{title}</h2>
          <p className="mt-1 text-xs text-[#937A7A]">{description}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function FormField({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label className={labelClass}>{label}</label>
      {children}
    </div>
  );
}

function ActionButton({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg bg-[#894949] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#773636]"
    >
      {children}
    </button>
  );
}

export function TournamentForm({
  mode,
  initialTournament,
  initialClasses,
  onSuccess,
  onCancel,
}: Props) {
  const router = useRouter();

  const [form, setForm] = useState(() => ({
    ...emptyTournament,
    ...Object.fromEntries(
      Object.keys(emptyTournament).map((key) => [
        key,
        initialTournament?.[key as keyof Tournament] ?? "",
      ])
    ),
    tanggal_mulai: formatDateForInput(initialTournament?.tanggal_mulai),
    tanggal_berakhir: formatDateForInput(initialTournament?.tanggal_berakhir),
    start_regist: formatDateForInput(initialTournament?.start_regist),
    end_regist: formatDateForInput(initialTournament?.end_regist),
  }));

  const [classes, setClasses] = useState<TournamentClass[]>(
    initialClasses?.length ? initialClasses : [{ ...emptyClass }]
  );

  const [savedCourts, setSavedCourts] = useState<Lapangan[]>([]);
  const [newCourts, setNewCourts] = useState([""]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState(
    initialTournament?.gambar
      ? initialTournament.gambar.startsWith("http")
        ? initialTournament.gambar
        : `${API_URL}${initialTournament.gambar}`
      : ""
  );

  const [loading, setLoading] = useState(false);
  const [loadingCourts, setLoadingCourts] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (mode !== "edit" || !initialTournament?.id) return;

    let mounted = true;

    const fetchCourts = async () => {
      try {
        setLoadingCourts(true);

        const response = await apiFetch<any>("/lapangan");
        const data = Array.isArray(response)
          ? response
          : response?.data?.data ?? response?.data ?? [];

        const filtered = data.filter((item: Lapangan) => {
          const id =
            typeof item.turnamen_id === "object"
              ? item.turnamen_id?.id
              : item.turnamen_id;

          return Number(id) === Number(initialTournament.id);
        });

        if (mounted) setSavedCourts(filtered);
      } catch (err) {
        console.error("Gagal mengambil lapangan:", err);
      } finally {
        if (mounted) setLoadingCourts(false);
      }
    };

    fetchCourts();

    return () => {
      mounted = false;
    };
  }, [mode, initialTournament?.id]);

  useEffect(() => {
    return () => {
      if (imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleChange = (field: keyof typeof emptyTournament, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Format gambar harus JPG, PNG, atau WEBP.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran gambar maksimal 5 MB.");
      e.target.value = "";
      return;
    }

    setImagePreview(URL.createObjectURL(file));
    setImageFile(file);
    setError("");
  };

  const updateClass = (
    index: number,
    field: keyof TournamentClass,
    value: string
  ) => {
    setClasses((prev) =>
      prev.map((item, i) =>
        i !== index
          ? item
          : {
              ...item,
              [field]:
                field === "harga" || field === "kapasitas"
                  ? Number(value)
                  : value,
            }
      )
    );
  };

  const addClass = () =>
    setClasses((prev) => [...prev, { ...emptyClass }]);

  const removeClass = (index: number) => {
    if (classes.length === 1) {
      setError("Minimal harus ada satu kelas pertandingan.");
      return;
    }

    setClasses((prev) => prev.filter((_, i) => i !== index));
    setError("");
  };

  const saveCourts = async (tournamentId: number) => {
    const names = newCourts.map((name) => name.trim()).filter(Boolean);
    const existing = savedCourts.map((court) =>
      court.nama_lapangan.trim().toLowerCase()
    );

    const allNames = [...existing, ...names.map((name) => name.toLowerCase())];

    if (new Set(allNames).size !== allNames.length) {
      throw new Error("Nama lapangan tidak boleh sama.");
    }

    for (const nama_lapangan of names) {
      await apiFetch("/lapangan", {
        method: "POST",
        body: JSON.stringify({
          turnamen_id: tournamentId,
          nama_lapangan,
          status: "aktif",
        }),
      });
    }
  };

  const validateForm = () => {
    if (!form.nama.trim()) return "Nama turnamen wajib diisi.";

    if (!form.tanggal_mulai || !form.tanggal_berakhir)
      return "Tanggal turnamen wajib diisi.";

    if (form.tanggal_berakhir < form.tanggal_mulai)
      return "Tanggal berakhir tidak boleh sebelum tanggal mulai.";

    if (!form.start_regist || !form.end_regist)
      return "Jadwal pendaftaran wajib diisi.";

    if (form.end_regist < form.start_regist)
      return "Akhir pendaftaran tidak boleh sebelum mulai pendaftaran.";

    if (form.start_regist > form.tanggal_mulai)
      return "Pendaftaran harus dimulai sebelum atau pada tanggal turnamen.";

    if (form.end_regist > form.tanggal_mulai)
      return "Pendaftaran harus berakhir sebelum atau pada tanggal mulai turnamen.";

    if (
      classes.some(
        (item) =>
          !item.sektor ||
          !item.kategori_usia ||
          !Number.isFinite(item.harga) ||
          item.harga <= 0 ||
          !Number.isInteger(item.kapasitas) ||
          item.kapasitas <= 0
      )
    )
      return "Lengkapi semua data kelas pertandingan dengan benar.";

    const names = [
      ...savedCourts.map((court) => court.nama_lapangan.trim().toLowerCase()),
      ...newCourts.map((name) => name.trim().toLowerCase()).filter(Boolean),
    ];

    if (new Set(names).size !== names.length)
      return "Nama lapangan tidak boleh sama.";

    return "";
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const payload: TournamentPayload = {
        slug:
          mode === "edit" && initialTournament?.slug
            ? initialTournament.slug
            : `${generateSlug(form.nama)}-${Date.now()}`,
        gambar: initialTournament?.gambar || "",
        nama: form.nama.trim(),
        tanggal_mulai: form.tanggal_mulai,
        tanggal_berakhir: form.tanggal_berakhir,
        venue: form.venue,
        alamat: form.alamat,
        tlp: form.tlp,
        email: form.email,
        start_regist: form.start_regist,
        end_regist: form.end_regist,
      };

      let tournamentId: number;

      if (mode === "create") {
        const result = await createTournament(payload, classes);
        tournamentId = result.id;
      } else {
        if (!initialTournament) {
          throw new Error("Data turnamen tidak ditemukan.");
        }

        await updateTournament(
          initialTournament.id,
          payload,
          classes,
          initialClasses ?? []
        );

        tournamentId = initialTournament.id;
      }

      await saveCourts(tournamentId);

      if (imageFile) {
        await uploadTournamentImage(tournamentId, imageFile, "shuttler");
      }

      if (onSuccess) onSuccess();
      else {
        router.push("/admin/tournaments");
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan turnamen."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full min-w-0 space-y-5">
      {/* INFORMASI TURNAMEN */}
      <FormSection
        title="Informasi Turnamen"
        description="Masukkan informasi utama kejuaraan."
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <FormField label="Nama Turnamen *" className="md:col-span-2">
            <input
              required
              value={form.nama}
              onChange={(e) => handleChange("nama", e.target.value)}
              placeholder="Nama turnamen"
              className={inputClass}
            />
          </FormField>

          <FormField label="Gambar Turnamen" className="md:col-span-2">
            <div className="mt-2 rounded-xl border-2 border-dashed border-[#D8C8C5] bg-[#FAFAFA] p-4">
              {imagePreview ? (
                <div className="mb-4">
                  <img
                    src={imagePreview}
                    alt="Preview gambar turnamen"
                    className="h-48 w-full rounded-xl object-cover sm:h-64"
                  />
                  <p className="mt-2 truncate text-xs text-[#52677A]">
                    {imageFile?.name || "Gambar turnamen saat ini"}
                  </p>
                </div>
              ) : (
                <div className="py-8 text-center text-sm text-[#937A7A]">
                  Pilih gambar turnamen (JPG, PNG, WEBP, maksimal 5 MB).
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <label className="cursor-pointer rounded-lg bg-[#894949] px-5 py-3 text-sm font-semibold text-white hover:bg-[#773636]">
                  {imagePreview ? "Ganti Gambar" : "Pilih Gambar"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>

                {imagePreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview("");
                    }}
                    className="rounded-lg border border-[#D8C8C5] px-5 py-3 text-sm font-semibold text-[#BF6666] hover:bg-[#FCE8E8]"
                  >
                    Hapus Gambar
                  </button>
                )}
              </div>
            </div>
          </FormField>

          {(
            [
              ["Tanggal Mulai *", "tanggal_mulai", "date"],
              ["Tanggal Berakhir *", "tanggal_berakhir", "date"],
              ["Venue *", "venue", "text"],
              ["Alamat *", "alamat", "text"],
              ["Nomor Telepon *", "tlp", "tel"],
              ["Email *", "email", "email"],
            ] as const
          ).map(([label, field, type]) => (
            <FormField key={field} label={label}>
              <input
                required
                type={type}
                value={form[field]}
                onChange={(e) => handleChange(field, e.target.value)}
                className={inputClass}
              />
            </FormField>
          ))}
        </div>
      </FormSection>

      {/* PENDAFTARAN */}
      <FormSection
        title="Jadwal Pendaftaran"
        description="Atur periode pendaftaran peserta."
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <FormField label="Mulai Pendaftaran *">
            <input
              required
              type="date"
              value={form.start_regist}
              onChange={(e) => handleChange("start_regist", e.target.value)}
              className={inputClass}
            />
          </FormField>

          <FormField label="Akhir Pendaftaran *">
            <input
              required
              type="date"
              value={form.end_regist}
              onChange={(e) => handleChange("end_regist", e.target.value)}
              className={inputClass}
            />
          </FormField>
        </div>
      </FormSection>

      {/* LAPANGAN */}
      <FormSection
        title="Lapangan Turnamen"
        description="Tambahkan lapangan yang tersedia."
        action={
          <ActionButton onClick={() => setNewCourts((prev) => [...prev, ""])}>
            + Tambah Lapangan
          </ActionButton>
        }
      >
        {mode === "edit" && (
          <div className="mb-5">
            <p className="mb-3 text-sm font-semibold text-[#24394B]">
              Lapangan Terdaftar
            </p>

            {loadingCourts ? (
              <p className="text-sm text-[#937A7A]">Memuat lapangan...</p>
            ) : savedCourts.length ? (
              <div className="flex flex-wrap gap-2">
                {savedCourts.map((court) => (
                  <div
                    key={court.id}
                    className="flex items-center gap-2 rounded-lg border border-[#EFE6E4] bg-[#FAFAFA] px-3 py-2"
                  >
                    <span className="text-sm font-medium text-[#24394B]">
                      {court.nama_lapangan}
                    </span>
                    <span className="text-[10px] text-[#52745B]">
                      {court.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#937A7A]">
                Belum ada lapangan terdaftar.
              </p>
            )}
          </div>
        )}

        <div className="space-y-3">
          {newCourts.map((court, index) => (
            <div key={index} className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F1E5E5] text-sm font-bold text-[#894949]">
                {index + 1}
              </span>

              <input
                value={court}
                onChange={(e) =>
                  setNewCourts((prev) =>
                    prev.map((item, i) => (i === index ? e.target.value : item))
                  )
                }
                placeholder={`Nama lapangan ${index + 1}`}
                className={inputClass}
              />

              {newCourts.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setNewCourts((prev) =>
                      prev.filter((_, i) => i !== index)
                    )
                  }
                  className="shrink-0 text-xs font-semibold text-[#BF6666]"
                >
                  Hapus
                </button>
              )}
            </div>
          ))}
        </div>
      </FormSection>

      {/* KELAS PERTANDINGAN */}
      <FormSection
        title="Kelas Pertandingan"
        description="Atur sektor, kategori usia, harga, dan kapasitas."
        action={<ActionButton onClick={addClass}>+ Tambah Kelas</ActionButton>}
      >
        <div className="space-y-4">
          {classes.map((item, index) => (
            <div
              key={item.id ?? `new-${index}`}
              className="rounded-xl border border-[#EFE6E4] bg-[#FAFAFA] p-4"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-[#894949]">
                  Kelas {index + 1}
                </h3>

                <button
                  type="button"
                  onClick={() => removeClass(index)}
                  className="text-xs font-semibold text-[#BF6666]"
                >
                  Hapus Kelas
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <FormField label="Sektor *">
                  <select
                    value={item.sektor}
                    onChange={(e) =>
                      updateClass(index, "sektor", e.target.value)
                    }
                    className={inputClass}
                  >
                    {sectors.map((sector) => (
                      <option key={sector}>{sector}</option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Kategori Usia *">
                  <select
                    value={item.kategori_usia}
                    onChange={(e) =>
                      updateClass(index, "kategori_usia", e.target.value)
                    }
                    className={inputClass}
                  >
                    {ages.map((age) => (
                      <option key={age}>{age}</option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Harga (Rp) *">
                  <input
                    required
                    type="number"
                    min="1"
                    value={item.harga}
                    onChange={(e) =>
                      updateClass(index, "harga", e.target.value)
                    }
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Kapasitas *">
                  <input
                    required
                    type="number"
                    min="1"
                    step="1"
                    value={item.kapasitas}
                    onChange={(e) =>
                      updateClass(index, "kapasitas", e.target.value)
                    }
                    className={inputClass}
                  />
                </FormField>
              </div>
            </div>
          ))}
        </div>
      </FormSection>

      {/* ERROR */}
      {error && (
        <div className="rounded-xl border border-[#BF6666]/30 bg-[#FCE8E8] px-4 py-3 text-sm text-[#8E0505]">
          {error}
        </div>
      )}

      {/* ACTIONS */}
      <div className="flex flex-col-reverse justify-end gap-3 pb-1 sm:flex-row">
        
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[#8E0505] px-7 py-3 text-sm font-semibold text-white hover:bg-[#773636] disabled:opacity-60"
        >
          {loading
            ? "Menyimpan..."
            : mode === "create"
              ? "Simpan Turnamen"
              : "Simpan Perubahan"}
        </button>
      </div>
    </form>
  );
}

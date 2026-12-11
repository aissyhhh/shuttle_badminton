"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiFileText,
  FiCalendar,
  FiClock,
  FiX,
  FiImage,
  FiSave,
  FiRefreshCw,
  FiEye,
  FiTag,
  FiArrowLeft,
} from "react-icons/fi";

import { apiFetch } from "@/lib/api";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { StatCard, type StatItem } from "@/components/admin/StatCard";

// =====================================================
// TYPE
// =====================================================

type Artikel = {
  id: number;
  slug: string;
  judul: string;
  deskripsi: string;
  kategori: string;
  gambar: string | null;
  publish_at: string | null;
};

type FormArtikel = {
  judul: string;
  kategori: string;
  deskripsi: string;
  gambar: File | null;
  publish_at: string;
};

type CreateArtikelResponse = {
  message?: string;
  data?: {
    id: number;
  };
  id?: number;
};

type UploadArtikelResponse = {
  message?: string;
  gambar?: string;
};

// =====================================================
// KATEGORI
// =====================================================

const KATEGORI_DEFAULT = [
  { label: "Kiat dan Teknik", value: "kiat dan teknik" },
  { label: "Atlet", value: "atlet" },
  { label: "Turnamen", value: "turnamen" },
];

const FORM_KOSONG: FormArtikel = {
  judul: "",
  kategori: "kiat dan teknik",
  deskripsi: "",
  gambar: null,
  publish_at: "",
};

// =====================================================
// API IMAGE URL
// =====================================================

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

function getGambarUrl(gambar: string | null | undefined) {
  if (!gambar) return "";

  if (
    gambar.startsWith("http://") ||
    gambar.startsWith("https://") ||
    gambar.startsWith("blob:")
  ) {
    return gambar;
  }

  return `${API_BASE_URL}${gambar.startsWith("/") ? "" : "/"}${gambar}`;
}

// =====================================================
// HELPER
// =====================================================

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function formatTanggal(tanggal: string | null) {
  if (!tanggal) return "Belum dipublikasikan";

  const date = new Date(tanggal);

  if (isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTanggalLengkap(tanggal: string | null) {
  if (!tanggal) return "Belum ditentukan";

  const date = new Date(tanggal);

  if (isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toDatetimeLocal(value: string | null) {
  if (!value) return "";

  const date = new Date(value);

  if (isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60000);

  return localDate.toISOString().slice(0, 16);
}

function isPublished(tanggal: string | null) {
  return !!tanggal && new Date(tanggal).getTime() <= Date.now();
}

function getStatus(tanggal: string | null) {
  return isPublished(tanggal) ? "Publik" : "Draft";
}

function getStatusStyle(tanggal: string | null) {
  return isPublished(tanggal)
    ? "bg-[#E1F1E5] text-[#39744A]"
    : "bg-[#FFF3DF] text-[#A17835]";
}

function getLabelKategori(value: string) {
  const kategori = KATEGORI_DEFAULT.find(
    (item) => item.value === value?.toLowerCase(),
  );

  return kategori?.label || value;
}

// =====================================================
// COMPONENT
// =====================================================

export default function AdminArtikelPage() {
  const [artikel, setArtikel] = useState<Artikel[]>([]);
  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("Semua");
  const [loading, setLoading] = useState(true);

  // MODAL
  const [modalOpen, setModalOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editArtikel, setEditArtikel] = useState<Artikel | null>(null);
  const [detailArtikel, setDetailArtikel] = useState<Artikel | null>(null);

  // FORM
  const [form, setForm] = useState<FormArtikel>(FORM_KOSONG);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // PREVIEW FOTO BARU
  const [previewGambar, setPreviewGambar] = useState("");

  // =====================================================
  // PREVIEW IMAGE
  // =====================================================

  useEffect(() => {
    if (!form.gambar) {
      setPreviewGambar("");
      return;
    }

    const objectUrl = URL.createObjectURL(form.gambar);

    setPreviewGambar(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [form.gambar]);

  // =====================================================
  // FETCH ARTIKEL
  // =====================================================

  async function fetchArtikel() {
    try {
      setLoading(true);

      const response = await apiFetch("/admin/articles", {
        method: "GET",
      });

      const result = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
          ? response.data
          : [];

      setArtikel(result);
    } catch (error) {
      console.error("Gagal mengambil artikel:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchArtikel();
  }, []);

  // =====================================================
  // FILTER KATEGORI
  // =====================================================

  const daftarKategori = useMemo(
    () => [{ label: "Semua Kategori", value: "Semua" }, ...KATEGORI_DEFAULT],
    [],
  );

  const filteredArtikel = useMemo(() => {
    return artikel.filter((item) => {
      const keyword = search.toLowerCase();

      const cocokSearch =
        (item.judul || "").toLowerCase().includes(keyword) ||
        (item.deskripsi || "").toLowerCase().includes(keyword);

      const cocokKategori =
        kategori === "Semua" || item.kategori?.toLowerCase() === kategori;

      return cocokSearch && cocokKategori;
    });
  }, [artikel, search, kategori]);

  // =====================================================
  // STATISTIK
  // =====================================================

  const totalPublished = artikel.filter((item) =>
    isPublished(item.publish_at),
  ).length;

  const totalDraft = artikel.length - totalPublished;

  const stats: StatItem[] = [
    {
      label: "Total Artikel",
      value: loading ? "..." : artikel.length,
      description: "Seluruh artikel tersimpan",
      icon: <FiFileText size={22} className="text-[#243B4D]" />,
      variant: "blue",
    },
    {
      label: "Publik",
      value: loading ? "..." : totalPublished,
      description: "Artikel sudah dipublikasikan",
      icon: <FiCalendar size={22} className="text-[#39744A]" />,
      variant: "green",
    },
    {
      label: "Draft",
      value: loading ? "..." : totalDraft,
      description: "Artikel belum dipublikasikan",
      icon: <FiClock size={22} className="text-[#A18432]" />,
      variant: "yellow",
    },
  ];

  // =====================================================
  // TAMBAH ARTIKEL
  // =====================================================

  function openCreateModal() {
    setEditArtikel(null);
    setForm(FORM_KOSONG);
    setErrorMessage("");
    setModalOpen(true);
  }

  // =====================================================
  // EDIT ARTIKEL
  // =====================================================

  function openEditModal(item: Artikel) {
    setEditArtikel(item);

    const kategoriArtikel = item.kategori?.toLowerCase() ?? "";

    const kategoriValid = KATEGORI_DEFAULT.some(
      (kategoriOption) => kategoriOption.value === kategoriArtikel,
    );

    setForm({
      judul: item.judul || "",
      kategori: kategoriValid ? kategoriArtikel : "kiat dan teknik",
      deskripsi: item.deskripsi || "",
      gambar: null,
      publish_at: toDatetimeLocal(item.publish_at),
    });

    setErrorMessage("");
    setModalOpen(true);
  }

  // =====================================================
  // DETAIL ARTIKEL
  // =====================================================

  function openDetailModal(item: Artikel) {
    setDetailArtikel(item);
    setDetailOpen(true);
  }

  // =====================================================
  // CLOSE MODAL
  // =====================================================

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditArtikel(null);
    setForm(FORM_KOSONG);
    setErrorMessage("");
  }

  function closeDetailModal() {
    setDetailOpen(false);
    setDetailArtikel(null);
  }

  // =====================================================
  // FORM CHANGE
  // =====================================================

  function handleChange(field: "gambar", value: File | null): void;

  function handleChange(
    field: Exclude<keyof FormArtikel, "gambar">,
    value: string,
  ): void;

  function handleChange(field: keyof FormArtikel, value: string | File | null) {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  // =====================================================
  // PILIH FOTO
  // =====================================================

  function handleSelectGambar(file: File | undefined) {
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setErrorMessage("Format foto harus JPG, PNG, atau WEBP.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("Ukuran foto maksimal 5 MB.");
      return;
    }

    setErrorMessage("");
    handleChange("gambar", file);
  }

  // =====================================================
  // UPLOAD GAMBAR ARTIKEL
  // =====================================================

  async function uploadGambarArtikel(artikelId: number, file: File) {
    const formData = new FormData();

    formData.append("gambar", file);

    const response = await apiFetch<UploadArtikelResponse>(
      `/articles/${artikelId}/gambar/shuttler`,
      {
        method: "POST",
        body: formData,
      },
    );

    return response;
  }

  // =====================================================
  // SIMPAN ARTIKEL
  // =====================================================

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!form.judul.trim()) {
      setErrorMessage("Judul artikel wajib diisi.");
      return;
    }

    if (!form.kategori.trim()) {
      setErrorMessage("Kategori artikel wajib dipilih.");
      return;
    }

    if (!form.deskripsi.trim()) {
      setErrorMessage("Deskripsi artikel wajib diisi.");
      return;
    }

    const kategoriValid = KATEGORI_DEFAULT.some(
      (item) => item.value === form.kategori,
    );

    if (!kategoriValid) {
      setErrorMessage("Kategori artikel tidak valid.");
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const payload = {
        judul: form.judul.trim(),
        slug: slugify(form.judul),
        kategori: form.kategori,
        deskripsi: form.deskripsi.trim(),
        publish_at: form.publish_at
          ? new Date(form.publish_at).toISOString()
          : null,
      };

      let artikelId: number;

      if (editArtikel) {
        await apiFetch(`/articles/${editArtikel.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });

        artikelId = editArtikel.id;
      } else {
        const response = await apiFetch<CreateArtikelResponse>("/articles", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        artikelId = response?.data?.id ?? response?.id ?? 0;
      }

      if (!artikelId) {
        throw new Error(
          "Artikel berhasil diproses, tetapi ID artikel tidak ditemukan pada response backend.",
        );
      }

      if (form.gambar) {
        await uploadGambarArtikel(artikelId, form.gambar);
      }

      setModalOpen(false);
      setEditArtikel(null);
      setForm(FORM_KOSONG);
      setErrorMessage("");

      await fetchArtikel();
    } catch (error) {
      console.error("Gagal menyimpan artikel:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Artikel gagal disimpan. Periksa kembali data kamu.",
      );
    } finally {
      setSaving(false);
    }
  }

  // =====================================================
  // DELETE
  // =====================================================

  async function handleDelete(id: number) {
    const konfirmasi = confirm("Yakin ingin menghapus artikel ini?");

    if (!konfirmasi) return;

    try {
      await apiFetch(`/articles/${id}`, {
        method: "DELETE",
      });

      setArtikel((prev) => prev.filter((item) => item.id !== id));

      if (detailArtikel?.id === id) {
        closeDetailModal();
      }
    } catch (error) {
      console.error("Gagal menghapus artikel:", error);
      alert("Gagal menghapus artikel.");
    }
  }

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F7F8FA]">
      <AdminSidebar />

      <main
        className="
          ml-0 min-h-screen w-full min-w-0
          px-4 pb-8 pt-[76px]
          sm:px-6
          lg:ml-[260px] lg:w-[calc(100%-260px)] lg:px-8 lg:py-8
          xl:ml-[280px] xl:w-[calc(100%-280px)] xl:px-10
        "
      >
        <div className="mx-auto w-full max-w-[1500px]">
          {/* HEADER */}
          <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-[25px] font-bold tracking-tight text-[#243B4D] sm:text-[32px]">
                Kelola Artikel
              </h1>

              <p className="mt-2 max-w-xl text-xs leading-6 text-[#61768A] sm:text-sm">
                Kelola berita, informasi, dan artikel seputar dunia badminton.
              </p>
            </div>
          </header>

          {/* STATISTIK */}
          <section className="mt-6 sm:mt-8">
            <StatCard items={stats} />
          </section>

          {/* DAFTAR ARTIKEL */}
          <section className="mt-6 overflow-hidden rounded-[20px] border border-[#E6EAEE] bg-white shadow-sm sm:mt-8 sm:rounded-[22px]">
            {/* FILTER */}
<div className="flex flex-col gap-4 border-b border-[#EDF0F2] px-4 py-5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
  {/* JUDUL */}
  <div className="shrink-0">
    <h2 className="text-base font-semibold text-[#243B4D]">
      Daftar Artikel
    </h2>

    <p className="mt-1 text-xs text-[#8A98A6]">
      {filteredArtikel.length} artikel ditemukan
    </p>
  </div>

  {/* SEARCH, DROPDOWN, DAN TAMBAH */}
  <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_40px] gap-x-2 gap-y-3 sm:grid-cols-[minmax(0,1fr)_180px_40px] lg:w-auto lg:flex-1 lg:max-w-[650px] lg:justify-end">

    {/* SEARCH */}
    <div className="relative col-span-2 min-w-0 sm:col-span-1 lg:w-[240px] lg:flex-none">
      <FiSearch
        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8292A2]"
        size={16}
      />

      <input
        type="text"
        placeholder="Cari artikel..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="h-10 w-full min-w-0 rounded-lg border border-[#E1E6EA] bg-white pl-9 pr-3 text-sm text-[#354B5A] outline-none transition placeholder:text-[#A0ACB7] focus:border-[#914747]"
      />
    </div>

    {/* DROPDOWN KATEGORI */}
    <select
      value={kategori}
      onChange={(e) => setKategori(e.target.value)}
      className="col-start-1 h-10 w-full min-w-0 rounded-lg border border-[#E1E6EA] bg-white px-3 text-sm text-[#354B5A] outline-none focus:border-[#914747] sm:col-start-auto lg:w-[180px] lg:flex-none"
    >
      {daftarKategori.map((item) => (
        <option key={item.value} value={item.value}>
          {item.label}
        </option>
      ))}
    </select>

    {/* TAMBAH ARTIKEL */}
    <button
      type="button"
      onClick={openCreateModal}
      title="Tambah Artikel"
      aria-label="Tambah Artikel"
      className="col-start-2 flex h-10 w-10 shrink-0 items-center justify-center justify-self-end rounded-lg bg-[#8E0505] text-white transition hover:bg-[#740404] sm:col-start-auto"
    >
      <FiPlus size={21} />
    </button>
  </div>
</div>

            {/* TABLE */}
            <div className="px-3 pb-4 pt-4 sm:px-5 sm:pb-5 sm:pt-5">
              <div className="overflow-hidden rounded-xl border border-[#E6EAEE]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1000px] border-collapse text-left">
                    <thead>
                      <tr className="bg-[#243B4D] text-[10px] font-semibold uppercase tracking-wide text-white">
                        <th className="px-5 py-4">Artikel</th>
                        <th className="px-5 py-4">Kategori</th>
                        <th className="px-5 py-4">Tanggal Publikasi</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4 text-center">Aksi</th>
                      </tr>
                    </thead>

                    <tbody>
                      {loading ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-5 py-16 text-center text-sm text-[#8997A5]"
                          >
                            <span className="inline-flex items-center gap-2">
                              <FiRefreshCw className="animate-spin" />
                              Memuat data artikel...
                            </span>
                          </td>
                        </tr>
                      ) : filteredArtikel.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-16">
                            <div className="text-center">
                              <FiSearch className="mx-auto text-2xl text-[#B6C0C9]" />

                              <p className="mt-3 text-sm font-semibold text-[#536A7E]">
                                Artikel tidak ditemukan
                              </p>

                              <p className="mt-1 text-xs text-[#9AA7B3]">
                                Belum ada artikel sesuai pencarian.
                              </p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredArtikel.map((item) => (
                          <tr
                            key={item.id}
                            className="border-b border-[#EDF0F2] transition last:border-b-0 hover:bg-[#FAFBFC]"
                          >
                            {/* ARTIKEL */}
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                {item.gambar ? (
                                  <img
                                    src={getGambarUrl(item.gambar)}
                                    alt={item.judul}
                                    className="h-[58px] w-[85px] shrink-0 rounded-lg border border-[#EDF0F2] object-cover"
                                  />
                                ) : (
                                  <div className="flex h-[58px] w-[85px] shrink-0 items-center justify-center rounded-lg bg-[#F1F4F6] text-[#A0ACB7]">
                                    <FiFileText size={21} />
                                  </div>
                                )}

                                <div className="max-w-[300px]">
                                  <p className="line-clamp-2 text-sm font-semibold leading-5 text-[#243B4D]">
                                    {item.judul}
                                  </p>

                                  <p className="mt-1 line-clamp-2 text-xs text-[#8A98A6]">
                                    {item.deskripsi}
                                  </p>
                                </div>
                              </div>
                            </td>

                            {/* KATEGORI */}
                            <td className="px-5 py-4">
                              <span className="inline-flex whitespace-nowrap rounded-md bg-[#F3E9E9] px-2.5 py-1.5 text-[10px] font-medium text-[#914747]">
                                {getLabelKategori(item.kategori)}
                              </span>
                            </td>

                            {/* TANGGAL */}
                            <td className="whitespace-nowrap px-5 py-4 text-xs text-[#536A7E]">
                              {formatTanggal(item.publish_at)}
                            </td>

                            {/* STATUS */}
                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[10px] font-semibold ${getStatusStyle(item.publish_at)}`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    isPublished(item.publish_at)
                                      ? "bg-[#39744A]"
                                      : "bg-[#A17835]"
                                  }`}
                                />
                                {getStatus(item.publish_at)}
                              </span>
                            </td>

                            {/* AKSI */}
                            <td className="px-5 py-4">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openDetailModal(item)}
                                  title="Detail artikel"
                                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E1E6EA] text-[#243B4D] transition hover:border-[#243B4D] hover:bg-[#243B4D]/5"
                                >
                                  <FiEye size={15} />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => openEditModal(item)}
                                  title="Edit artikel"
                                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E1E6EA] text-[#84919D] transition hover:border-[#914747] hover:bg-[#914747]/5 hover:text-[#914747]"
                                >
                                  <FiEdit2 size={15} />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDelete(item.id)}
                                  title="Hapus artikel"
                                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E1E6EA] text-[#84919D] transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                >
                                  <FiTrash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* ================================================= */}
      {/* MODAL TAMBAH / EDIT */}
      {/* ================================================= */}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#152532]/60 p-3 backdrop-blur-[3px] sm:p-5 lg:pl-[260px] xl:pl-[280px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="my-auto w-full max-w-[850px] overflow-hidden rounded-2xl bg-white shadow-2xl">
            {/* HEADER */}
            <div className="flex items-center justify-between border-b border-[#E9EDF0] px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#8E0505]/[0.08] text-[#8E0505] sm:h-11 sm:w-11">
                  {editArtikel ? <FiEdit2 size={20} /> : <FiPlus size={21} />}
                </div>

                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-[#243B4D] sm:text-xl">
                    {editArtikel ? "Edit Artikel" : "Tambah Artikel"}
                  </h2>

                  <p className="mt-1 text-xs text-[#8A98A6]">
                    {editArtikel
                      ? "Perbarui informasi artikel."
                      : "Tambahkan artikel baru ke Shuttler."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#7B8995] transition hover:bg-[#F1F3F5] hover:text-[#243B4D]"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* FORM */}
            <form onSubmit={handleSubmit}>
              <div className="max-h-[calc(90dvh-145px)] overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  {/* JUDUL */}
                  <div className="lg:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-[#354B5A]">
                      Judul Artikel <span className="text-red-500">*</span>
                    </label>

                    <input
                      type="text"
                      value={form.judul}
                      onChange={(e) => handleChange("judul", e.target.value)}
                      placeholder="Masukkan judul artikel"
                      required
                      className="h-11 w-full rounded-lg border border-[#E1E6EA] px-4 text-sm text-[#354B5A] outline-none transition placeholder:text-[#A0ACB7] focus:border-[#914747]"
                    />
                  </div>

                  {/* KATEGORI */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#354B5A]">
                      Kategori <span className="text-red-500">*</span>
                    </label>

                    <select
                      value={form.kategori}
                      onChange={(e) => handleChange("kategori", e.target.value)}
                      required
                      className="h-11 w-full rounded-lg border border-[#E1E6EA] bg-white px-4 text-sm text-[#354B5A] outline-none transition focus:border-[#914747]"
                    >
                      {KATEGORI_DEFAULT.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* TANGGAL PUBLIKASI */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#354B5A]">
                      Tanggal Publikasi
                    </label>

                    <input
                      type="datetime-local"
                      value={form.publish_at}
                      onChange={(e) =>
                        handleChange("publish_at", e.target.value)
                      }
                      className="h-11 w-full rounded-lg border border-[#E1E6EA] px-4 text-sm text-[#61768A] outline-none transition focus:border-[#914747]"
                    />

                    <p className="mt-1.5 text-xs text-[#9AA6B2]">
                      Kosongkan untuk menyimpan sebagai draft.
                    </p>
                  </div>

                  {/* UPLOAD GAMBAR */}
                  <div className="lg:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-[#354B5A]">
                      Foto Artikel
                    </label>

                    <label className="flex min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#DDE3E8] bg-[#FAFBFC] px-4 py-6 transition hover:border-[#914747] hover:bg-[#F9F3F3]">
                      <FiImage size={30} className="text-[#914747]" />

                      <span className="mt-3 text-sm font-semibold text-[#354B5A]">
                        {form.gambar
                          ? "Ganti foto artikel"
                          : "Pilih foto dari komputer"}
                      </span>

                      <span className="mt-1 text-center text-xs text-[#9AA6B2]">
                        JPG, PNG, atau WEBP · Maksimal 5 MB
                      </span>

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={saving}
                        onChange={(e) => {
                          handleSelectGambar(e.target.files?.[0]);
                          e.currentTarget.value = "";
                        }}
                      />
                    </label>

                    {/* PREVIEW FOTO BARU */}
                    {form.gambar && previewGambar && (
                      <div className="mt-4 overflow-hidden rounded-xl border border-[#E8EBEF]">
                        <div className="flex items-center justify-between gap-3 px-4 py-3">
                          <p className="flex items-center gap-2 text-xs font-semibold text-[#536A7E]">
                            <FiImage size={15} />
                            Preview Foto Baru
                          </p>

                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleChange("gambar", null)}
                            className="shrink-0 text-xs font-medium text-[#9A5555] transition hover:text-[#8E0505] disabled:opacity-50"
                          >
                            Batalkan
                          </button>
                        </div>

                        <div className="flex min-h-[160px] items-center justify-center bg-[#EDF0F2] p-3 sm:min-h-[180px]">
                          <img
                            src={previewGambar}
                            alt="Preview foto artikel"
                            className="max-h-[250px] max-w-full rounded-lg object-contain sm:max-h-[280px]"
                          />
                        </div>

                        <p className="break-all border-t border-[#E8EBEF] px-4 py-2 text-xs text-[#71879A]">
                          {form.gambar.name}
                        </p>
                      </div>
                    )}

                    {/* PREVIEW FOTO LAMA SAAT EDIT */}
                    {!form.gambar && editArtikel?.gambar && (
                      <div className="mt-4 overflow-hidden rounded-xl border border-[#E8EBEF]">
                        <div className="flex items-center justify-between px-4 py-3">
                          <p className="flex items-center gap-2 text-xs font-semibold text-[#536A7E]">
                            <FiImage size={15} />
                            Foto Saat Ini
                          </p>

                          <span className="text-xs text-[#8A98A6]">
                            Foto lama
                          </span>
                        </div>

                        <div className="flex min-h-[160px] items-center justify-center bg-[#EDF0F2] p-3 sm:min-h-[180px]">
                          <img
                            src={getGambarUrl(editArtikel.gambar)}
                            alt={editArtikel.judul}
                            className="max-h-[250px] max-w-full rounded-lg object-contain sm:max-h-[280px]"
                          />
                        </div>
                      </div>
                    )}

                    <p className="mt-2 text-xs leading-5 text-[#9AA6B2]">
                      {editArtikel
                        ? "Pilih foto baru jika ingin mengganti foto yang sekarang. Jika tidak memilih, foto lama tetap digunakan."
                        : "Foto akan diunggah setelah artikel berhasil disimpan."}
                    </p>
                  </div>

                  {/* DESKRIPSI */}
                  <div className="lg:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-[#354B5A]">
                      Deskripsi Artikel <span className="text-red-500">*</span>
                    </label>

                    <textarea
                      value={form.deskripsi}
                      onChange={(e) =>
                        handleChange("deskripsi", e.target.value)
                      }
                      placeholder="Tulis isi artikel di sini..."
                      required
                      rows={8}
                      className="w-full resize-y rounded-lg border border-[#E1E6EA] px-4 py-3 text-sm leading-6 text-[#354B5A] outline-none transition placeholder:text-[#A0ACB7] focus:border-[#914747]"
                    />
                  </div>
                </div>

                {/* ERROR */}
                {errorMessage && (
                  <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-600">
                    {errorMessage}
                  </div>
                )}
              </div>

              {/* FOOTER */}
              <div className="flex flex-col gap-3 border-t border-[#E9EDF0] bg-[#FAFBFC] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p className="text-xs text-[#9AA6B2]">
                  <span className="text-red-500">*</span> Wajib diisi
                </p>

                <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:gap-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    className="h-10 rounded-lg border border-[#DDE3E8] px-4 text-sm font-medium text-[#61768A] transition hover:bg-[#F0F3F5] disabled:opacity-50"
                  >
                    Batal
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#8E0505] px-5 text-sm font-semibold text-white transition hover:bg-[#740404] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? (
                      <>
                        <FiRefreshCw className="animate-spin" size={16} />
                        Menyimpan...
                      </>
                    ) : (
                      <>
                        <FiSave size={16} />
                        {editArtikel ? "Simpan Perubahan" : "Simpan Artikel"}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================= */}
      {/* MODAL DETAIL ARTIKEL */}
      {/* ================================================= */}

      {detailOpen && detailArtikel && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-[#152532]/60 p-3 backdrop-blur-[3px] sm:p-5 lg:pl-[260px] xl:pl-[280px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDetailModal();
          }}
        >
          <div className="my-auto w-full max-w-[780px] overflow-hidden rounded-2xl bg-white shadow-2xl">
            {/* HEADER DETAIL */}
            <div className="flex items-center justify-between border-b border-[#E9EDF0] px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#243B4D]/[0.08] text-[#243B4D] sm:h-11 sm:w-11">
                  <FiFileText size={20} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-[#243B4D] sm:text-xl">
                    Detail Artikel
                  </h2>

                  <p className="mt-1 text-xs text-[#8A98A6]">
                    Informasi lengkap artikel
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeDetailModal}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#7B8995] transition hover:bg-[#F1F3F5] hover:text-[#243B4D]"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* DETAIL BODY */}
            <div className="max-h-[calc(90dvh-145px)] overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
              {/* GAMBAR */}
              {detailArtikel.gambar ? (
                <div className="mb-6 overflow-hidden rounded-xl bg-[#F1F4F6]">
                  <img
                    src={getGambarUrl(detailArtikel.gambar)}
                    alt={detailArtikel.judul}
                    className="max-h-[340px] w-full object-cover"
                  />
                </div>
              ) : (
                <div className="mb-6 flex h-[190px] items-center justify-center rounded-xl bg-[#F1F4F6] text-[#A0ACB7]">
                  <div className="text-center">
                    <FiImage className="mx-auto" size={34} />
                    <p className="mt-2 text-xs">Tidak ada gambar artikel</p>
                  </div>
                </div>
              )}

              {/* JUDUL */}
              <div>
                <span className="inline-flex items-center rounded-full bg-[#243B4D]/[0.07] px-3 py-1.5 text-xs font-semibold text-[#425A6C]">
                  <FiTag className="mr-1.5" size={13} />
                  {getLabelKategori(detailArtikel.kategori)}
                </span>

                <h3 className="mt-4 text-xl font-bold leading-snug text-[#243B4D] sm:text-2xl">
                  {detailArtikel.judul}
                </h3>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span
                    className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(detailArtikel.publish_at)}`}
                  >
                    {getStatus(detailArtikel.publish_at)}
                  </span>

                  <span className="flex items-center gap-1.5 text-xs text-[#8493A0]">
                    <FiCalendar size={14} />
                    {formatTanggalLengkap(detailArtikel.publish_at)}
                  </span>
                </div>
              </div>

              {/* DIVIDER */}
              <div className="my-6 border-t border-[#EDF0F2]" />

              {/* DESKRIPSI */}
              <div>
                <h4 className="mb-3 text-sm font-bold text-[#243B4D]">
                  Isi Artikel
                </h4>

                <div className="whitespace-pre-line break-words text-sm leading-7 text-[#61768A]">
                  {detailArtikel.deskripsi || "Belum ada deskripsi artikel."}
                </div>
              </div>
            </div>

            {/* FOOTER DETAIL */}
            <div className="flex flex-col-reverse gap-3 border-t border-[#E9EDF0] bg-[#FAFBFC] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <button
                type="button"
                onClick={closeDetailModal}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#DDE3E8] px-4 text-sm font-medium text-[#61768A] transition hover:bg-[#F0F3F5]"
              >
                <FiArrowLeft size={16} />
                Kembali
              </button>

              <button
                type="button"
                onClick={() => {
                  const item = detailArtikel;
                  closeDetailModal();
                  openEditModal(item);
                }}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#8E0505] px-5 text-sm font-semibold text-white transition hover:bg-[#740404]"
              >
                <FiEdit2 size={16} />
                Edit Artikel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  FiPlus, FiSearch, FiEdit2, FiTrash2, FiFileText,
  FiCalendar, FiClock, FiX, FiImage, FiSave,
  FiRefreshCw, FiEye, FiTag, FiArrowLeft,
} from "react-icons/fi";

import { apiFetch } from "@/lib/api";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { StatCard, type StatItem } from "@/components/admin/StatCard";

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

const KATEGORI = [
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

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

const slugify = (text: string) =>
  text.toLowerCase().trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

function getGambarUrl(gambar?: string | null) {
  if (!gambar) return "";
  if (/^(https?:\/\/|blob:)/.test(gambar)) return gambar;
  return `${API_URL}${gambar.startsWith("/") ? "" : "/"}${gambar}`;
}

function formatTanggal(tanggal: string | null, lengkap = false) {
  if (!tanggal) return lengkap ? "Belum ditentukan" : "Belum dipublikasikan";

  const date = new Date(tanggal);
  if (isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(lengkap && { hour: "2-digit", minute: "2-digit" }),
  });
}

function toDatetimeLocal(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "";

  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString().slice(0, 16);
}

const isPublished = (tanggal: string | null) =>
  !!tanggal && new Date(tanggal).getTime() <= Date.now();

const getStatus = (tanggal: string | null) =>
  isPublished(tanggal) ? "Publik" : "Draft";

const getStatusStyle = (tanggal: string | null) =>
  isPublished(tanggal)
    ? "bg-[#E1F1E5] text-[#39744A]"
    : "bg-[#FFF3DF] text-[#A17835]";

const getLabelKategori = (value: string) =>
  KATEGORI.find((item) => item.value === value?.toLowerCase())?.label || value;

export default function AdminArtikelPage() {
  const [artikel, setArtikel] = useState<Artikel[]>([]);
  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("Semua");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editArtikel, setEditArtikel] = useState<Artikel | null>(null);
  const [detailArtikel, setDetailArtikel] = useState<Artikel | null>(null);

  const [form, setForm] = useState<FormArtikel>(FORM_KOSONG);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [previewGambar, setPreviewGambar] = useState("");

  useEffect(() => {
    if (!form.gambar) {
      setPreviewGambar("");
      return;
    }

    const url = URL.createObjectURL(form.gambar);
    setPreviewGambar(url);
    return () => URL.revokeObjectURL(url);
  }, [form.gambar]);

  async function fetchArtikel() {
    try {
      setLoading(true);
      const response = await apiFetch("/admin/articles");
      setArtikel(
        Array.isArray(response)
          ? response
          : Array.isArray(response?.data)
            ? response.data
            : [],
      );
    } catch (error) {
      console.error("Gagal mengambil artikel:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchArtikel();
  }, []);

  const filteredArtikel = useMemo(() => {
    const keyword = search.toLowerCase();

    return artikel.filter((item) =>
      (item.judul || "").toLowerCase().includes(keyword) ||
      (item.deskripsi || "").toLowerCase().includes(keyword)
    ).filter((item) =>
      kategori === "Semua" || item.kategori?.toLowerCase() === kategori
    );
  }, [artikel, search, kategori]);

  const totalPublished = artikel.filter((item) =>
    isPublished(item.publish_at)
  ).length;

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
      value: loading ? "..." : artikel.length - totalPublished,
      description: "Artikel belum dipublikasikan",
      icon: <FiClock size={22} className="text-[#A18432]" />,
      variant: "yellow",
    },
  ];

  function handleChange(
    field: keyof FormArtikel,
    value: string | File | null,
  ) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function openCreateModal() {
    setEditArtikel(null);
    setForm(FORM_KOSONG);
    setErrorMessage("");
    setModalOpen(true);
  }

  function openEditModal(item: Artikel) {
    setEditArtikel(item);
    setForm({
      judul: item.judul || "",
      kategori: KATEGORI.some((k) => k.value === item.kategori?.toLowerCase())
        ? item.kategori.toLowerCase()
        : "kiat dan teknik",
      deskripsi: item.deskripsi || "",
      gambar: null,
      publish_at: toDatetimeLocal(item.publish_at),
    });
    setErrorMessage("");
    setModalOpen(true);
  }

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

  function handleSelectGambar(file?: File) {
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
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

  async function uploadGambarArtikel(id: number, file: File) {
    const data = new FormData();
    data.append("gambar", file);

    return apiFetch(`/articles/${id}/gambar/shuttler`, {
      method: "POST",
      body: data,
    });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!form.judul.trim() || !form.kategori || !form.deskripsi.trim()) {
      setErrorMessage("Judul, kategori, dan deskripsi wajib diisi.");
      return;
    }

    if (!KATEGORI.some((item) => item.value === form.kategori)) {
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

      let artikelId = editArtikel?.id;

      if (editArtikel) {
        await apiFetch(`/articles/${artikelId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        const response = await apiFetch("/articles", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        artikelId = response?.data?.id ?? response?.id;
      }

      if (!artikelId) throw new Error("ID artikel tidak ditemukan.");

      if (form.gambar) {
        await uploadGambarArtikel(artikelId, form.gambar);
      }

      setModalOpen(false);
      setEditArtikel(null);
      setForm(FORM_KOSONG);
      await fetchArtikel();
    } catch (error) {
      console.error("Gagal menyimpan artikel:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Artikel gagal disimpan."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Yakin ingin menghapus artikel ini?")) return;

    try {
      await apiFetch(`/articles/${id}`, { method: "DELETE" });
      setArtikel((prev) => prev.filter((item) => item.id !== id));

      if (detailArtikel?.id === id) closeDetailModal();
    } catch (error) {
      console.error("Gagal menghapus artikel:", error);
      alert("Gagal menghapus artikel.");
    }
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F7F8FA]">
      <AdminSidebar />

      <main className="ml-0 min-h-screen w-full min-w-0 px-4 pb-8 pt-[76px] sm:px-6 lg:ml-[260px] lg:w-[calc(100%-260px)] lg:px-8 lg:py-8 xl:ml-[280px] xl:w-[calc(100%-280px)] xl:px-10">
        <div className="mx-auto w-full max-w-[1500px]">
          <header>
            <h1 className="text-[25px] font-bold tracking-tight text-[#243B4D] sm:text-[32px]">
              Kelola Artikel
            </h1>
            <p className="mt-2 max-w-xl text-xs leading-6 text-[#61768A] sm:text-sm">
              Kelola berita, informasi, dan artikel seputar dunia badminton.
            </p>
          </header>

          <section className="mt-6 sm:mt-8">
            <StatCard items={stats} />
          </section>

          <section className="mt-6 overflow-hidden rounded-[20px] border border-[#E6EAEE] bg-white shadow-sm sm:mt-8 sm:rounded-[22px]">
            <div className="flex flex-col gap-4 border-b border-[#EDF0F2] px-4 py-5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#243B4D]">
                  Daftar Artikel
                </h2>
                <p className="mt-1 text-xs text-[#8A98A6]">
                  {filteredArtikel.length} artikel ditemukan
                </p>
              </div>

              <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_40px] gap-x-2 gap-y-3 sm:grid-cols-[minmax(0,1fr)_180px_40px] lg:w-auto lg:flex-1 lg:max-w-[650px] lg:justify-end">
                <div className="relative col-span-2 min-w-0 sm:col-span-1 lg:w-[240px]">
                  <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8292A2]" size={16} />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari artikel..."
                    className="h-10 w-full rounded-lg border border-[#E1E6EA] bg-white pl-9 pr-3 text-sm text-[#354B5A] outline-none focus:border-[#914747]"
                  />
                </div>

                <select
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value)}
                  className="col-start-1 h-10 w-full rounded-lg border border-[#E1E6EA] bg-white px-3 text-sm text-[#354B5A] outline-none focus:border-[#914747] sm:col-start-auto lg:w-[180px]"
                >
                  <option value="Semua">Semua Kategori</option>
                  {KATEGORI.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={openCreateModal}
                  title="Tambah Artikel"
                  aria-label="Tambah Artikel"
                  className="col-start-2 flex h-10 w-10 items-center justify-center justify-self-end rounded-lg bg-[#8E0505] text-white hover:bg-[#740404] sm:col-start-auto"
                >
                  <FiPlus size={21} />
                </button>
              </div>
            </div>

            <div className="px-3 pb-4 pt-4 sm:px-5 sm:pb-5 sm:pt-5">
              <div className="overflow-hidden rounded-xl border border-[#E6EAEE]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1000px] border-collapse text-left">
                    <thead>
                      <tr className="bg-[#243B4D] text-[10px] font-semibold uppercase tracking-wide text-white">
                        {["Artikel", "Kategori", "Tanggal Publikasi", "Status", "Aksi"].map((title) => (
                          <th key={title} className="px-5 py-4">{title}</th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-16 text-center text-sm text-[#8997A5]">
                            <span className="inline-flex items-center gap-2">
                              <FiRefreshCw className="animate-spin" />
                              Memuat data artikel...
                            </span>
                          </td>
                        </tr>
                      ) : filteredArtikel.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-16 text-center">
                            <FiSearch className="mx-auto text-2xl text-[#B6C0C9]" />
                            <p className="mt-3 text-sm font-semibold text-[#536A7E]">
                              Artikel tidak ditemukan
                            </p>
                            <p className="mt-1 text-xs text-[#9AA7B3]">
                              Belum ada artikel sesuai pencarian.
                            </p>
                          </td>
                        </tr>
                      ) : (
                        filteredArtikel.map((item) => (
                          <tr key={item.id} className="border-b border-[#EDF0F2] transition last:border-0 hover:bg-[#FAFBFC]">
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                {item.gambar ? (
                                  <img src={getGambarUrl(item.gambar)} alt={item.judul} className="h-[58px] w-[85px] shrink-0 rounded-lg border border-[#EDF0F2] object-cover" />
                                ) : (
                                  <div className="flex h-[58px] w-[85px] shrink-0 items-center justify-center rounded-lg bg-[#F1F4F6] text-[#A0ACB7]">
                                    <FiFileText size={21} />
                                  </div>
                                )}
                                <div className="max-w-[300px]">
                                  <p className="line-clamp-2 text-sm font-semibold leading-5 text-[#243B4D]">{item.judul}</p>
                                  <p className="mt-1 line-clamp-2 text-xs text-[#8A98A6]">{item.deskripsi}</p>
                                </div>
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              <span className="inline-flex whitespace-nowrap rounded-md bg-[#F3E9E9] px-2.5 py-1.5 text-[10px] font-medium text-[#914747]">
                                {getLabelKategori(item.kategori)}
                              </span>
                            </td>

                            <td className="whitespace-nowrap px-5 py-4 text-xs text-[#536A7E]">
                              {formatTanggal(item.publish_at)}
                            </td>

                            <td className="px-5 py-4">
                              <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[10px] font-semibold ${getStatusStyle(item.publish_at)}`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${isPublished(item.publish_at) ? "bg-[#39744A]" : "bg-[#A17835]"}`} />
                                {getStatus(item.publish_at)}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex items-center justify-center gap-2">
                                <button onClick={() => { setDetailArtikel(item); setDetailOpen(true); }} title="Detail artikel" className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E1E6EA] text-[#243B4D] hover:bg-[#243B4D]/5">
                                  <FiEye size={15} />
                                </button>
                                <button onClick={() => openEditModal(item)} title="Edit artikel" className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E1E6EA] text-[#84919D] hover:border-[#914747] hover:text-[#914747]">
                                  <FiEdit2 size={15} />
                                </button>
                                <button onClick={() => handleDelete(item.id)} title="Hapus artikel" className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E1E6EA] text-[#84919D] hover:border-red-200 hover:bg-red-50 hover:text-red-600">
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

      {/* modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#152532]/60 p-3 backdrop-blur-[3px] sm:p-5 lg:pl-[260px] xl:pl-[280px]"
          onClick={(e) => e.target === e.currentTarget && closeModal()}
        >
          <div className="my-auto w-full max-w-[850px] overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E9EDF0] px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8E0505]/[0.08] text-[#8E0505] sm:h-11 sm:w-11">
                  {editArtikel ? <FiEdit2 size={20} /> : <FiPlus size={21} />}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#243B4D] sm:text-xl">
                    {editArtikel ? "Edit Artikel" : "Tambah Artikel"}
                  </h2>
                  <p className="mt-1 text-xs text-[#8A98A6]">
                    {editArtikel ? "Perbarui informasi artikel." : "Tambahkan artikel baru ke Shuttler."}
                  </p>
                </div>
              </div>
              <button onClick={closeModal} disabled={saving} className="flex h-9 w-9 items-center justify-center rounded-lg text-[#7B8995] hover:bg-[#F1F3F5]">
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="max-h-[calc(90dvh-145px)] overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <div className="lg:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-[#354B5A]">
                      Judul Artikel <span className="text-red-500">*</span>
                    </label>
                    <input
                      value={form.judul}
                      onChange={(e) => handleChange("judul", e.target.value)}
                      placeholder="Masukkan judul artikel"
                      required
                      className="h-11 w-full rounded-lg border border-[#E1E6EA] px-4 text-sm outline-none focus:border-[#914747]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#354B5A]">
                      Kategori <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={form.kategori}
                      onChange={(e) => handleChange("kategori", e.target.value)}
                      required
                      className="h-11 w-full rounded-lg border border-[#E1E6EA] bg-white px-4 text-sm outline-none focus:border-[#914747]"
                    >
                      {KATEGORI.map((item) => (
                        <option key={item.value} value={item.value}>{item.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#354B5A]">
                      Tanggal Publikasi
                    </label>
                    <input
                      type="datetime-local"
                      value={form.publish_at}
                      onChange={(e) => handleChange("publish_at", e.target.value)}
                      className="h-11 w-full rounded-lg border border-[#E1E6EA] px-4 text-sm outline-none focus:border-[#914747]"
                    />
                    <p className="mt-1.5 text-xs text-[#9AA6B2]">Kosongkan untuk menyimpan sebagai draft.</p>
                  </div>

                  <div className="lg:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-[#354B5A]">Foto Artikel</label>
                    <label className="flex min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#DDE3E8] bg-[#FAFBFC] px-4 py-6 hover:border-[#914747] hover:bg-[#F9F3F3]">
                      <FiImage size={30} className="text-[#914747]" />
                      <span className="mt-3 text-sm font-semibold text-[#354B5A]">
                        {form.gambar ? "Ganti foto artikel" : "Pilih foto dari komputer"}
                      </span>
                      <span className="mt-1 text-xs text-[#9AA6B2]">JPG, PNG, atau WEBP · Maksimal 5 MB</span>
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

                    {form.gambar && previewGambar ? (
                      <div className="mt-4 overflow-hidden rounded-xl border border-[#E8EBEF]">
                        <div className="flex items-center justify-between px-4 py-3">
                          <p className="flex items-center gap-2 text-xs font-semibold text-[#536A7E]">
                            <FiImage size={15} /> Preview Foto Baru
                          </p>
                          <button type="button" disabled={saving} onClick={() => handleChange("gambar", null)} className="text-xs font-medium text-[#9A5555] hover:text-[#8E0505]">
                            Batalkan
                          </button>
                        </div>
                        <div className="flex min-h-[160px] items-center justify-center bg-[#EDF0F2] p-3">
                          <img src={previewGambar} alt="Preview foto artikel" className="max-h-[280px] max-w-full rounded-lg object-contain" />
                        </div>
                        <p className="break-all border-t border-[#E8EBEF] px-4 py-2 text-xs text-[#71879A]">{form.gambar.name}</p>
                      </div>
                    ) : editArtikel?.gambar ? (
                      <div className="mt-4 overflow-hidden rounded-xl border border-[#E8EBEF]">
                        <div className="flex justify-between px-4 py-3 text-xs font-semibold text-[#536A7E]">
                          <span className="flex items-center gap-2"><FiImage size={15} /> Foto Saat Ini</span>
                          <span className="font-normal text-[#8A98A6]">Foto lama</span>
                        </div>
                        <div className="flex min-h-[160px] items-center justify-center bg-[#EDF0F2] p-3">
                          <img src={getGambarUrl(editArtikel.gambar)} alt={editArtikel.judul} className="max-h-[280px] max-w-full rounded-lg object-contain" />
                        </div>
                      </div>
                    ) : null}

                    <p className="mt-2 text-xs leading-5 text-[#9AA6B2]">
                      {editArtikel
                        ? "Pilih foto baru jika ingin mengganti foto yang sekarang. Jika tidak memilih, foto lama tetap digunakan."
                        : "Foto akan diunggah setelah artikel berhasil disimpan."}
                    </p>
                  </div>

                  <div className="lg:col-span-2">
                    <label className="mb-2 block text-sm font-semibold text-[#354B5A]">
                      Deskripsi Artikel <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={form.deskripsi}
                      onChange={(e) => handleChange("deskripsi", e.target.value)}
                      placeholder="Tulis isi artikel di sini..."
                      required
                      rows={8}
                      className="w-full resize-y rounded-lg border border-[#E1E6EA] px-4 py-3 text-sm leading-6 outline-none focus:border-[#914747]"
                    />
                  </div>
                </div>

                {errorMessage && (
                  <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                    {errorMessage}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-3 border-t border-[#E9EDF0] bg-[#FAFBFC] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p className="text-xs text-[#9AA6B2]"><span className="text-red-500">*</span> Wajib diisi</p>
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <button type="button" onClick={closeModal} disabled={saving} className="h-10 rounded-lg border border-[#DDE3E8] px-4 text-sm font-medium text-[#61768A] hover:bg-[#F0F3F5]">
                    Batal
                  </button>
                  <button type="submit" disabled={saving} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#8E0505] px-5 text-sm font-semibold text-white hover:bg-[#740404] disabled:opacity-60">
                    {saving ? <><FiRefreshCw className="animate-spin" size={16} /> Menyimpan...</> : <><FiSave size={16} /> {editArtikel ? "Simpan Perubahan" : "Simpan Artikel"}</>}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {detailOpen && detailArtikel && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-[#152532]/60 p-3 backdrop-blur-[3px] sm:p-5 lg:pl-[260px] xl:pl-[280px]"
          onClick={(e) => e.target === e.currentTarget && closeDetailModal()}
        >
          <div className="my-auto w-full max-w-[780px] overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E9EDF0] px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#243B4D]/[0.08] text-[#243B4D]">
                  <FiFileText size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#243B4D]">Detail Artikel</h2>
                  <p className="mt-1 text-xs text-[#8A98A6]">Informasi lengkap artikel</p>
                </div>
              </div>
              <button onClick={closeDetailModal} className="flex h-9 w-9 items-center justify-center rounded-lg text-[#7B8995] hover:bg-[#F1F3F5]">
                <FiX size={20} />
              </button>
            </div>

            <div className="max-h-[calc(90dvh-145px)] overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
              {detailArtikel.gambar ? (
                <div className="mb-6 overflow-hidden rounded-xl bg-[#F1F4F6]">
                  <img src={getGambarUrl(detailArtikel.gambar)} alt={detailArtikel.judul} className="max-h-[340px] w-full object-cover" />
                </div>
              ) : (
                <div className="mb-6 flex h-[190px] items-center justify-center rounded-xl bg-[#F1F4F6] text-[#A0ACB7]">
                  <div className="text-center">
                    <FiImage className="mx-auto" size={34} />
                    <p className="mt-2 text-xs">Tidak ada gambar artikel</p>
                  </div>
                </div>
              )}

              <span className="inline-flex items-center rounded-full bg-[#243B4D]/[0.07] px-3 py-1.5 text-xs font-semibold text-[#425A6C]">
                <FiTag className="mr-1.5" size={13} />
                {getLabelKategori(detailArtikel.kategori)}
              </span>

              <h3 className="mt-4 text-xl font-bold leading-snug text-[#243B4D] sm:text-2xl">
                {detailArtikel.judul}
              </h3>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(detailArtikel.publish_at)}`}>
                  {getStatus(detailArtikel.publish_at)}
                </span>
                <span className="flex items-center gap-1.5 text-xs text-[#8493A0]">
                  <FiCalendar size={14} />
                  {formatTanggal(detailArtikel.publish_at, true)}
                </span>
              </div>

              <div className="my-6 border-t border-[#EDF0F2]" />
              <h4 className="mb-3 text-sm font-bold text-[#243B4D]">Isi Artikel</h4>
              <div className="whitespace-pre-line break-words text-sm leading-7 text-[#61768A]">
                {detailArtikel.deskripsi || "Belum ada deskripsi artikel."}
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-[#E9EDF0] bg-[#FAFBFC] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <button onClick={closeDetailModal} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#DDE3E8] px-4 text-sm font-medium text-[#61768A] hover:bg-[#F0F3F5]">
                <FiArrowLeft size={16} /> Kembali
              </button>
              <button
                onClick={() => {
                  const item = detailArtikel;
                  closeDetailModal();
                  openEditModal(item);
                }}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#8E0505] px-5 text-sm font-semibold text-white hover:bg-[#740404]"
              >
                <FiEdit2 size={16} /> Edit Artikel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
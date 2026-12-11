
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FiX,
  FiCalendar,
  FiMapPin,
  FiMail,
  FiPhone,
  FiClock,
  FiAward,
  FiAlertCircle,
  FiChevronRight,
} from "react-icons/fi";

import {
  getTournamentById,
  getTournamentClasses,
} from "@/lib/admin-tournaments";

type Props = {
  tournamentId: number;
  onClose: () => void;
};

type TournamentClass = {
  id?: number;
  sektor: string;
  kategori_usia: string;
  harga: number;
  kapasitas: number;
};

type Tournament = {
  id: number;
  nama: string;
  status?: string;
  tanggal_mulai?: string;
  tanggal_berakhir?: string;
  venue?: string;
  alamat?: string;
  tlp?: string;
  email?: string;
  start_regist?: string;
  end_regist?: string;
};

const formatDate = (date?: string) => {
  if (!date) return "-";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return date;

  return parsedDate.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatCurrency = (value?: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value ?? 0);

const getStatus = (status?: string) => {
  switch (status?.toLowerCase()) {
    case "berlangsung":
    case "sedang_berlangsung":
      return {
        label: "Berlangsung",
        style: "bg-green-50 text-green-700",
      };

    case "selesai":
      return {
        label: "Selesai",
        style: "bg-slate-100 text-slate-600",
      };

    case "dibatalkan":
    case "cancelled":
      return {
        label: "Dibatalkan",
        style: "bg-red-50 text-red-700",
      };

    case "pendaftaran":
      return {
        label: "Pendaftaran Dibuka",
        style: "bg-blue-50 text-blue-700",
      };

    case "pendaftaran_ditutup":
      return {
        label: "Pendaftaran Ditutup",
        style: "bg-amber-50 text-amber-700",
      };

    default:
      return {
        label: "Akan Datang",
        style: "bg-amber-50 text-amber-700",
      };
  }
};

export function TournamentDetailModal({
  tournamentId,
  onClose,
}: Props) {
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [classes, setClasses] = useState<TournamentClass[]>([]);
  const [activeCategory, setActiveCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchDetail = async () => {
      try {
        setLoading(true);
        setError("");

        const [tournamentData, classData] = await Promise.all([
          getTournamentById(String(tournamentId)),
          getTournamentClasses(tournamentId),
        ]);

        if (!isMounted) return;

        setTournament(tournamentData as Tournament);
        setClasses(Array.isArray(classData) ? classData : []);
      } catch (err) {
        console.error("Gagal mengambil detail turnamen:", err);

        if (isMounted) {
          setError("Data turnamen gagal dimuat. Silakan coba lagi.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDetail();

    return () => {
      isMounted = false;
    };
  }, [tournamentId]);

  const categories = useMemo(
    () =>
      [...new Set(classes.map((item) => item.kategori_usia))]
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b, "id", { numeric: true })),
    [classes]
  );

  useEffect(() => {
    setActiveCategory((current) =>
      categories.includes(current) ? current : categories[0] || ""
    );
  }, [categories]);

  const filteredClasses = useMemo(
    () => classes.filter((item) => item.kategori_usia === activeCategory),
    [classes, activeCategory]
  );

  const status = getStatus(tournament?.status);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#17232d]/55 p-3 backdrop-blur-[3px] sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-[850px] flex-col overflow-hidden rounded-2xl bg-[#fffdfb] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#eee8e4] px-4 py-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-2 text-xs text-[#89817d] sm:text-sm">
            <span className="truncate">Manajemen Turnamen</span>
            <FiChevronRight size={14} className="shrink-0" />
            <span className="font-semibold text-[#914747]">
              Detail Turnamen
            </span>
          </div>

          <button
            onClick={onClose}
            aria-label="Tutup modal"
            className="ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#77716d] transition hover:bg-[#f3eeeb] hover:text-[#914747]"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* CONTENT */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {loading ? (
            <div className="flex min-h-[350px] flex-col items-center justify-center gap-3">
              <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#eadada] border-t-[#914747]" />
              <p className="text-sm text-[#817873]">
                Memuat detail turnamen...
              </p>
            </div>
          ) : error ? (
            <div className="flex min-h-[350px] flex-col items-center justify-center px-5 text-center">
              <FiAlertCircle size={36} className="mb-3 text-red-400" />
              <h3 className="font-semibold text-[#39312e]">
                Terjadi Kesalahan
              </h3>
              <p className="mt-2 text-sm text-[#817873]">{error}</p>

              <button
                onClick={onClose}
                className="mt-5 rounded-lg bg-[#914747] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#783939]"
              >
                Tutup
              </button>
            </div>
          ) : !tournament ? (
            <div className="flex min-h-[350px] items-center justify-center text-sm text-[#817873]">
              Data turnamen tidak ditemukan.
            </div>
          ) : (
            <>
              {/* TOURNAMENT IDENTITY */}
              <section className="px-4 py-5 sm:px-7 sm:py-7">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#a18c84]">
                    Tournament #{tournament.id}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-[10px] font-semibold ${status.style}`}
                  >
                    {status.label}
                  </span>
                </div>

                <h2 className="text-xl font-bold leading-snug text-[#302b29] sm:text-3xl">
                  {tournament.nama}
                </h2>

                <div className="mt-3 flex items-start gap-2 text-sm text-[#766c67]">
                  <FiMapPin
                    className="mt-0.5 shrink-0 text-[#914747]"
                    size={16}
                  />
                  <span>
                    {tournament.venue || "Venue belum ditentukan"}
                  </span>
                </div>
              </section>

              {/* EVENT PERIOD */}
              <section className="mx-4 rounded-xl bg-[#24394b] p-4 text-white sm:mx-7 sm:p-6">
                <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/65">
                  <FiCalendar size={15} />
                  Periode Pelaksanaan
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="min-w-0">
                    <p className="text-[11px] text-white/55">
                      Tanggal Mulai
                    </p>
                    <p className="mt-1 text-sm font-semibold sm:text-base">
                      {formatDate(tournament.tanggal_mulai)}
                    </p>
                  </div>

                  <div className="min-w-0 border-l border-white/20 pl-4">
                    <p className="text-[11px] text-white/55">
                      Tanggal Berakhir
                    </p>
                    <p className="mt-1 text-sm font-semibold sm:text-base">
                      {formatDate(tournament.tanggal_berakhir)}
                    </p>
                  </div>
                </div>
              </section>

              {/* GENERAL INFORMATION */}
              <section className="px-4 py-6 sm:px-7 sm:py-7">
                <SectionTitle
                  title="Informasi Turnamen"
                  description="Informasi umum penyelenggaraan turnamen."
                />

                <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-x-8">
                  <InfoItem
                    icon={<FiMapPin size={17} />}
                    label="Lokasi / Venue"
                    value={tournament.venue}
                  />

                  <InfoItem
                    icon={<FiMapPin size={17} />}
                    label="Alamat Lengkap"
                    value={tournament.alamat}
                  />

                  <InfoItem
                    icon={<FiPhone size={17} />}
                    label="Nomor Telepon"
                    value={tournament.tlp}
                  />

                  <InfoItem
                    icon={<FiMail size={17} />}
                    label="Email Penyelenggara"
                    value={tournament.email}
                  />
                </div>
              </section>

              <Divider />

              {/* REGISTRATION PERIOD */}
              <section className="px-4 py-6 sm:px-7 sm:py-7">
                <SectionTitle
                  icon={<FiClock size={18} />}
                  title="Periode Pendaftaran"
                />

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <DateCard
                    label="Pendaftaran Dibuka"
                    date={tournament.start_regist}
                  />

                  <DateCard
                    label="Pendaftaran Ditutup"
                    date={tournament.end_regist}
                  />
                </div>
              </section>

              <Divider />

              {/* TOURNAMENT CLASSES */}
              <section className="px-6 py-7 sm:px-8">
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <FiAward size={18} className="text-[#914747]" />
                      <h3 className="text-base font-bold text-[#39312e]">
                        Kategori dan Sektor
                      </h3>
                    </div>
                    <p className="mt-1 text-sm text-[#948984]">
                      Daftar kategori usia dan sektor pertandingan.
                    </p>
                  </div>

                  <span className="shrink-0 rounded-full bg-[#f5eeee] px-3 py-1 text-xs font-semibold text-[#914747]">
                    {classes.length} Sektor
                  </span>
                </div>

                {categories.length > 0 ? (
                  <>
                    {/* CATEGORY TABS */}
                    <div className="mb-5 flex gap-2 overflow-x-auto border-b border-[#eee8e4]">
                      {categories.map((category) => (
                        <button
                          key={category}
                          onClick={() => setActiveCategory(category)}
                          className={`shrink-0 border-b-2 px-4 py-3 text-sm transition ${
                            activeCategory === category
                              ? "border-[#914747] font-semibold text-[#914747]"
                              : "border-transparent text-[#8e8580] hover:text-[#914747]"
                          }`}
                        >
                          {category}
                        </button>
                      ))}
                    </div>

                    {/* CLASS LIST */}
                    <div className="divide-y divide-[#eee8e4]">
                      {filteredClasses.map((item, index) => (
                        <div
                          key={item.id ?? `${item.sektor}-${index}`}
                          className="flex flex-wrap items-center justify-between gap-4 py-4"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#39312e]">
                              {item.sektor}
                            </p>
                            <p className="mt-1 text-xs text-[#948984]">
                              {item.kategori_usia}
                            </p>
                          </div>

                          <div className="flex items-center gap-7">
                            <div>
                              <p className="text-[11px] text-[#a09691]">
                                Biaya
                              </p>
                              <p className="mt-1 text-sm font-semibold text-[#39312e]">
                                {formatCurrency(item.harga)}
                              </p>
                            </div>

                            <div>
                              <p className="text-[11px] text-[#a09691]">
                                Kapasitas
                              </p>
                              <p className="mt-1 text-sm font-semibold text-[#39312e]">
                                {item.kapasitas ?? 0} Atlet
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#e5d9d4] py-10 text-center">
                    <FiAward
                      size={28}
                      className="mx-auto mb-2 text-[#c3aaa1]"
                    />
                    <p className="text-sm font-semibold text-[#5e5550]">
                      Belum ada kategori turnamen
                    </p>
                    <p className="mt-1 text-xs text-[#a09691]">
                      Kategori dan sektor belum ditambahkan.
                    </p>
                  </div>
                )}
              </section>
            </>
          )}
        </div>

      </div>
    </div>
  );
}

function SectionTitle({
  icon,
  title,
  description,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        {icon && (
          <span className="shrink-0 text-[#914747]">{icon}</span>
        )}

        <h3 className="text-sm font-bold text-[#39312e] sm:text-base">
          {title}
        </h3>
      </div>

      {description && (
        <p className="mt-1 text-xs leading-relaxed text-[#948984]">
          {description}
        </p>
      )}
    </div>
  );
}

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f6eeee] text-[#914747]">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-xs text-[#9b908a]">{label}</p>

        <p className="mt-1 break-words text-sm font-medium text-[#39312e]">
          {value || "-"}
        </p>
      </div>
    </div>
  );
}

function DateCard({
  label,
  date,
}: {
  label: string;
  date?: string;
}) {
  return (
    <div className="rounded-xl border border-[#eee8e4] p-4">
      <p className="text-xs text-[#948984]">{label}</p>

      <p className="mt-2 text-sm font-semibold text-[#39312e]">
        {formatDate(date)}
      </p>
    </div>
  );
}

function Divider() {
  return (
    <div className="mx-4 border-t border-[#eee8e4] sm:mx-7" />
  );
}

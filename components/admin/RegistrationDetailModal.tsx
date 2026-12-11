
"use client";

import { useEffect, useState } from "react";
import {
  FiX,
  FiUser,
  FiUsers,
  FiFileText,
  FiMail,
  FiCheck,
  FiCreditCard,
  FiCalendar,
  FiExternalLink,
} from "react-icons/fi";
import { apiFetch } from "@/lib/api";

export type Participant = {
  id: number;
  nama_lengkap?: string;
  nama_panggilan?: string;
  jenis_kelamin?: string;
  tempat_lahir?: string;
  tanggal_lahir?: string;
  nik?: string;
  alamat?: string;
  nomor_tlp?: string;
  email?: string;
  pendidikan_terakhir?: string;
  nama_klub?: string;
  nama_pelatih?: string;
  nama_ayah?: string;
  pekerjaan_ayah?: string;
  nomor_tlp_ayah?: string;
  nama_ibu?: string;
  pekerjaan_ibu?: string;
  nomor_tlp_ibu?: string;
  riwayat_pertandingan?: string;
  pencapaian_tertinggi?: string;
  foto_akte?: string;
  foto_kk?: string;
  foto_peserta?: string;
  player_id?: number | null;
};

export type Registration = {
  id: number;
  kode_pendaftaran?: string;
  tanggal_daftar?: string;
  total_biaya?: number | string;
  status_pendaftaran?: string;
  email_terkirim?: string;
  turnamen_id?: any;
  turnamen?: any;
  kelas_turnamen_id?: any;
  kelas_turnamen?: any;
  peserta_pendaftaran?: Participant[];
  pembayaran?: any[] | any;
};

type Props = {
  registration: Registration | null;
  mode?: "detail" | "edit";
  onClose: () => void;
  onUpdateStatus: (
    registration: Registration,
    status: string
  ) => Promise<void>;
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

function formatDate(value?: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatCurrency(value?: number | string) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function getStatusLabel(status?: string) {
  const labels: Record<string, string> = {
    pending: "Pending",
    confirmed: "Confirmed",
    cancelled: "Cancelled",
    rejected: "Rejected",
  };

  return labels[status || ""] || status || "-";
}

function getStatusColor(status?: string) {
  const styles: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700",
    confirmed: "bg-emerald-50 text-emerald-700",
    cancelled: "bg-gray-100 text-gray-600",
    rejected: "bg-red-50 text-red-700",
  };

  return styles[status || ""] || "bg-gray-100 text-gray-600";
}

function getTournamentName(registration: Registration) {
  return (
    registration.turnamen_id?.nama ||
    registration.turnamen_id?.nama_turnamen ||
    registration.turnamen?.nama ||
    registration.turnamen?.nama_turnamen ||
    "-"
  );
}

function getClassData(registration: Registration) {
  return (
    registration.kelas_turnamen_id ||
    registration.kelas_turnamen ||
    {}
  );
}

function getPaymentList(registration: Registration) {
  if (Array.isArray(registration.pembayaran)) {
    return registration.pembayaran;
  }

  if (
    registration.pembayaran &&
    typeof registration.pembayaran === "object"
  ) {
    return [registration.pembayaran];
  }

  return [];
}

function getPaymentStatus(payment: any) {
  const status =
    payment?.status_pembayaran ||
    payment?.status ||
    "";

  const normalized = String(status).toLowerCase();

  const labels: Record<string, string> = {
    pending: "Menunggu Verifikasi",
    waiting: "Menunggu Verifikasi",
    menunggu: "Menunggu Verifikasi",
    menunggu_verifikasi: "Menunggu Verifikasi",
    verified: "Confirmed",
    success: "Berhasil",
    paid: "Lunas",
    lunas: "Lunas",
    rejected: "Ditolak",
    failed: "Gagal",
    ditolak: "Ditolak",
  };

  return labels[normalized] || status || "Belum Ada Status";
}

function getPaymentAmount(payment: any) {
  return (
    payment?.total_bayar ??
    payment?.nominal ??
    payment?.jumlah ??
    payment?.jumlah_bayar ??
    payment?.total ??
    0
  );
}

function getPaymentMethod(payment: any) {
  return (
    payment?.metode_pembayaran ||
    payment?.metode ||
    payment?.jenis_pembayaran ||
    payment?.payment_method ||
    "-"
  );
}

function getPaymentProof(payment: any) {
  const proof =
    payment?.bukti_pembayaran ||
    payment?.foto_bukti ||
    payment?.file_bukti ||
    payment?.gambar_bukti ||
    payment?.bukti_transfer ||
    payment?.gambar ||
    payment?.file ||
    payment?.path ||
    payment?.url ||
    "";

  return typeof proof === "string" ? proof : "";
}

function getFileUrl(value?: string) {
  if (!value) return "";

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  return `${API_URL}/${value.replace(/^\/+/, "")}`;
}

/* =========================================
   AUTHENTICATED FILE HOOK
========================================= */

function useAuthenticatedFile(value?: string) {
  const [fileUrl, setFileUrl] = useState("");
  const [loading, setLoading] = useState(Boolean(value));
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let objectUrl = "";

    async function loadFile() {
      if (!value) {
        setLoading(false);
        setFileUrl("");
        setError("");
        return;
      }

      try {
        setLoading(true);
        setError("");
        setFileUrl("");

        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Token login tidak ditemukan.");
        }

        const response = await fetch(getFileUrl(value), {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error(
            response.status === 401 || response.status === 403
              ? "Akses file ditolak. Silakan login kembali."
              : `Gagal mengambil file (${response.status}).`
          );
        }

        const blob = await response.blob();

        if (!blob.size) {
          throw new Error("File kosong.");
        }

        objectUrl = URL.createObjectURL(blob);

        if (active) {
          setFileUrl(objectUrl);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal membuka file."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadFile();

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [value]);

  return { fileUrl, loading, error };
}

/* =========================================
   MAIN MODAL
========================================= */

export function RegistrationDetailModal({
  registration,
  mode = "detail",
  onClose,
  onUpdateStatus,
}: Props) {
  const [updating, setUpdating] = useState(false);

  const [updatingPaymentId, setUpdatingPaymentId] =
    useState<number | null>(null);

  const [refundingPaymentId, setRefundingPaymentId] =
    useState<number | null>(null);

  const [paymentStatuses, setPaymentStatuses] =
    useState<Record<number, string>>({});

  const [refundStatuses, setRefundStatuses] =
    useState<Record<number, string>>({});

  const [showParticipantDetails, setShowParticipantDetails] =
    useState<number | null>(null);

  if (!registration) return null;

  const currentRegistration = registration;

  const participants = Array.isArray(
    registration.peserta_pendaftaran
  )
    ? registration.peserta_pendaftaran
    : [];

  const kelas = getClassData(registration);
  const payments = getPaymentList(registration);
  const isEdit = mode === "edit";

  async function changeStatus(status: string) {
    try {
      setUpdating(true);
      await onUpdateStatus(currentRegistration, status);
    } catch {
      // Error ditangani oleh halaman utama.
    } finally {
      setUpdating(false);
    }
  }

  async function changePaymentStatus(
    payment: any,
    status: "verified" | "rejected"
  ) {
    try {
      const turnamenValue =
        registration?.turnamen_id ??
        registration?.turnamen?.id ??
        kelas.turnamen_id;

      const turnamenId =
        typeof turnamenValue === "object"
          ? turnamenValue?.id
          : turnamenValue;

      if (!turnamenId || !payment.id) {
        throw new Error(
          "ID turnamen atau pembayaran tidak ditemukan."
        );
      }

      setUpdatingPaymentId(Number(payment.id));

      await apiFetch(
        `/turnamen/${turnamenId}/pembayaran/${payment.id}/status`,
        {
          method: "PUT",
          body: JSON.stringify({
            status_pembayaran: status,
          }),
        }
      );

      setPaymentStatuses((prev) => ({
        ...prev,
        [payment.id]: status,
      }));

      alert(
        status === "verified"
          ? "Pembayaran berhasil dikonfirmasi!"
          : "Pembayaran berhasil ditolak."
      );
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Gagal memperbarui status pembayaran."
      );
    } finally {
      setUpdatingPaymentId(null);
    }
  }

  async function processRefund(payment: any) {
    const turnamenValue =
      registration?.turnamen_id ??
      registration?.turnamen?.id ??
      kelas.turnamen_id;

    const turnamenId =
      typeof turnamenValue === "object"
        ? turnamenValue?.id
        : turnamenValue;

    if (!turnamenId || !payment.id) {
      alert("ID turnamen atau pembayaran tidak ditemukan.");
      return;
    }

    const nominal = Number(getPaymentAmount(payment));

    const confirmed = window.confirm(
      `Pastikan kamu sudah melakukan transfer pengembalian dana sebesar ${formatCurrency(nominal)} kepada peserta.\n\nKlik OK untuk mencatat refund berhasil.`
    );

    if (!confirmed) return;

    try {
      setRefundingPaymentId(Number(payment.id));

      await apiFetch(
        `/turnamen/${turnamenId}/pembayaran/${payment.id}/refund`,
        {
          method: "PUT",
        }
      );

      setRefundStatuses((prev) => ({
        ...prev,
        [payment.id]: "refunded",
      }));

      alert("Refund berhasil dicatat.");
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Gagal mencatat refund."
      );
    } finally {
      setRefundingPaymentId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 md:pl-[316px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-[900px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-[#EDF0F2] px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-[#243B4D]">
              {isEdit ? "Edit Pendaftaran" : "Detail Pendaftaran"}
            </h2>

            <p className="mt-1 text-xs text-[#8A98A6]">
              {registration.kode_pendaftaran ||
                `REG-${registration.id}`}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#84919D] transition hover:bg-[#F2F4F6]"
          >
            <FiX size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {/* SUMMARY */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SummaryCard
              label="Kode Pendaftaran"
              value={
                registration.kode_pendaftaran ||
                `REG-${registration.id}`
              }
            />

            <SummaryCard
              label="Status Pendaftaran"
              value={getStatusLabel(
                registration.status_pendaftaran
              )}
              badge={getStatusColor(
                registration.status_pendaftaran
              )}
            />

            <SummaryCard
              label="Tanggal Pendaftaran"
              value={formatDate(registration.tanggal_daftar)}
            />

            <SummaryCard
              label="Total Biaya"
              value={formatCurrency(registration.total_biaya)}
            />
          </div>

          {/* TOURNAMENT */}
          <Section
            title="Informasi Turnamen"
            icon={<FiCalendar size={17} />}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DetailItem
                label="Nama Turnamen"
                value={getTournamentName(registration)}
              />

              <DetailItem
                label="Sektor"
                value={kelas.sektor || "-"}
              />

              <DetailItem
                label="Kategori Usia"
                value={kelas.kategori_usia || "-"}
              />

              <DetailItem
                label="Harga Kelas"
                value={formatCurrency(kelas.harga)}
              />
            </div>
          </Section>

          {/* PARTICIPANTS */}
          <Section
            title="Data Peserta"
            icon={<FiUsers size={17} />}
            subtitle={`${participants.length} peserta`}
          >
            {participants.length === 0 ? (
              <EmptyState text="Data peserta tidak tersedia." />
            ) : (
              <div className="space-y-4">
                {participants.map((participant, index) => (
                  <ParticipantCard
                    key={participant.id || index}
                    participant={participant}
                    index={index}
                    showDetails={showParticipantDetails === index}
                    onToggle={() =>
                      setShowParticipantDetails((previous) =>
                        previous === index ? null : index
                      )
                    }
                  />
                ))}
              </div>
            )}
          </Section>

          {/* PAYMENT */}
          <Section
            title="Informasi Pembayaran"
            icon={<FiCreditCard size={17} />}
            subtitle={`${payments.length} data pembayaran`}
          >
            <div className="mb-3 rounded-xl border border-[#E8EBEF] bg-[#FAFBFC] p-4">
              <p className="text-xs text-[#8A98A6]">
                Total tagihan pendaftaran
              </p>

              <p className="mt-1 text-xl font-bold text-[#243B4D]">
                {formatCurrency(registration.total_biaya)}
              </p>
            </div>

            {payments.length === 0 ? (
              <EmptyState text="Belum ada data pembayaran untuk pendaftaran ini." />
            ) : (
              <div className="space-y-3">
                {payments.map((payment: any, index: number) => {
                  const proof = getPaymentProof(payment);

                  const currentPaymentStatus =
                    paymentStatuses[payment.id] ||
                    payment.status_pembayaran ||
                    payment.status ||
                    "pending";

                  const isPaymentPending =
                    currentPaymentStatus === "pending";

                  const isUpdatingPayment =
                    updatingPaymentId === Number(payment.id);

                  const currentRefundStatus =
                    refundStatuses[payment.id] ||
                    payment.status_refund ||
                    "not_required";

                  const isRefunded =
                    currentRefundStatus === "refunded";

                  const canRefund =
                    registration.status_pendaftaran === "rejected" &&
                    currentPaymentStatus === "verified";

                  const isRefunding =
                    refundingPaymentId === Number(payment.id);

                  return (
                    <div
                      key={payment.id || index}
                      className="rounded-xl border border-[#E8EBEF] p-4"
                    >
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-[#243B4D]">
                          Pembayaran {index + 1}
                        </p>

                        <span className="rounded-md bg-[#F1F4F6] px-3 py-1 text-xs font-medium capitalize text-[#536A7E]">
                          {getPaymentStatus({
                            ...payment,
                            status_pembayaran: currentPaymentStatus,
                          })}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <DetailItem
                          label="Status Pembayaran"
                          value={getPaymentStatus({
                            ...payment,
                            status_pembayaran: currentPaymentStatus,
                          })}
                        />

                        <DetailItem
                          label="Nominal Pembayaran"
                          value={formatCurrency(
                            getPaymentAmount(payment)
                          )}
                        />

                        <DetailItem
                          label="Metode Pembayaran"
                          value={getPaymentMethod(payment)}
                        />

                        <DetailItem
                          label="ID Pembayaran"
                          value={String(payment.id || "-")}
                        />

                        <DetailItem
                          label="Tanggal Pembayaran"
                          value={formatDate(
                            payment.tanggal_pembayaran ||
                              payment.tanggal_bayar ||
                              payment.createdAt ||
                              payment.created_at
                          )}
                        />
                      </div>

                      {/* BUKTI PEMBAYARAN */}
                      <div className="mt-4">
                        <p className="mb-2 text-xs font-medium text-[#536A7E]">
                          Bukti Pembayaran
                        </p>

                        {proof ? (
                          <PaymentProofLink proof={proof} />
                        ) : (
                          <p className="text-xs text-[#A0ACB7]">
                            Bukti pembayaran belum tersedia.
                          </p>
                        )}
                      </div>

                      {/* REFUND */}
                      {canRefund && (
                        <div className="mt-5 rounded-xl border border-[#E8D5D5] bg-[#FCF7F7] p-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-[#243B4D]">
                                Pengembalian Dana
                              </p>

                              <p className="mt-1 text-sm text-[#536A7E]">
                                Nominal refund:{" "}
                                <span className="font-semibold text-[#243B4D]">
                                  {formatCurrency(
                                    getPaymentAmount(payment)
                                  )}
                                </span>
                              </p>
                            </div>

                            {isRefunded && (
                              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                                Refund Berhasil
                              </span>
                            )}
                          </div>

                          {!isRefunded ? (
                            <>
                              <p className="mt-3 text-xs leading-relaxed text-[#7A858F]">
                                Transfer pengembalian dana secara manual
                                kepada peserta terlebih dahulu. Setelah
                                transfer selesai, tandai refund sebagai
                                berhasil.
                              </p>

                              <button
                                type="button"
                                onClick={() => processRefund(payment)}
                                disabled={refundingPaymentId !== null}
                                className="mt-4 w-full rounded-lg bg-[#8E0505] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#700404] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {isRefunding
                                  ? "Memproses..."
                                  : "Tandai Refund Berhasil"}
                              </button>
                            </>
                          ) : (
                            <p className="mt-3 text-xs text-emerald-700">
                              Refund sudah dicatat berhasil.
                            </p>
                          )}
                        </div>
                      )}

                      {/* UBAH STATUS PEMBAYARAN */}
                      {isPaymentPending && (
                        <div className="mt-5 border-t border-[#EDF0F2] pt-4">
                          <p className="mb-3 text-xs font-medium text-[#536A7E]">
                            Ubah Status Pembayaran
                          </p>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={updatingPaymentId !== null}
                              onClick={() =>
                                changePaymentStatus(payment, "verified")
                              }
                              className="inline-flex items-center gap-2 rounded-lg bg-[#243B4D] px-4 py-2.5 text-xs font-medium text-white transition hover:bg-[#344F63] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <FiCheck size={14} />
                              {isUpdatingPayment
                                ? "Memproses..."
                                : "Confirmed"}
                            </button>

                            <button
                              type="button"
                              disabled={updatingPaymentId !== null}
                              onClick={() =>
                                changePaymentStatus(payment, "rejected")
                              }
                              className="rounded-lg border border-[#E5BFC0] px-4 py-2.5 text-xs font-medium text-[#A04444] transition hover:bg-[#FFF5F5] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Rejected
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Section>

          {/* EMAIL */}
          <Section
            title="Status Email"
            icon={<FiMail size={17} />}
          >
            <DetailItem
              label="Status Pengiriman"
              value={registration.email_terkirim || "Belum Terkirim"}
            />
          </Section>

          {/* EDIT STATUS */}
          {isEdit && (
            <Section
              title="Ubah Status Pendaftaran"
              icon={<FiCheck size={17} />}
            >
              <p className="mb-3 text-xs text-[#8A98A6]">
                Pilih status terbaru untuk pendaftaran ini.
              </p>

              <div className="flex flex-wrap gap-2">
                {[
                  { value: "pending", label: "Pending" },
                  { value: "confirmed", label: "Confirmed" },
                  { value: "rejected", label: "Rejected" },
                  { value: "cancelled", label: "Cancelled" },
                ].map((status) => {
                  const active =
                    registration.status_pendaftaran === status.value;

                  return (
                    <button
                      key={status.value}
                      type="button"
                      disabled={updating || active}
                      onClick={() => changeStatus(status.value)}
                      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition ${
                        active
                          ? "bg-[#243B4D] text-white"
                          : "border border-[#E1E6EA] bg-white text-[#536A7E] hover:border-[#914747] hover:text-[#914747]"
                      } disabled:cursor-not-allowed disabled:opacity-60`}
                    >
                      {active && <FiCheck size={14} />}
                      {status.label}
                    </button>
                  );
                })}
              </div>
            </Section>
          )}
        </div>

        
      </div>
    </div>
  );
}

/* =========================================
   AUTHENTICATED IMAGE
========================================= */

function AuthenticatedImage({
  value,
  alt,
}: {
  value?: string;
  alt: string;
}) {
  const { fileUrl, loading, error } = useAuthenticatedFile(value);

  if (loading) {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E8EDF1] text-xs text-[#84919D]">
        ...
      </div>
    );
  }

  if (error || !fileUrl) {
    return (
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E8EDF1] text-[#60788A]"
        title={error || "Foto tidak tersedia"}
      >
        <FiUser size={20} />
      </div>
    );
  }

  return (
    <img
      src={fileUrl}
      alt={alt}
      className="h-12 w-12 shrink-0 rounded-full border border-[#E8EBEF] object-cover"
    />
  );
}

/* =========================================
   PAYMENT PROOF
========================================= */

function PaymentProofLink({ proof }: { proof: string }) {
  const { fileUrl, loading, error } = useAuthenticatedFile(proof);

  if (loading) {
    return (
      <p className="text-xs text-[#8A98A6]">
        Memuat bukti pembayaran...
      </p>
    );
  }

  if (error) {
    return (
      <p className="text-xs text-red-600">{error}</p>
    );
  }

  return fileUrl ? (
    <a
      href={fileUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-lg border border-[#E1E6EA] px-3 py-2 text-xs font-medium text-[#914747] transition hover:bg-[#FAF3F3]"
    >
      <FiFileText size={14} />
      Lihat Bukti Pembayaran
      <FiExternalLink size={13} />
    </a>
  ) : null;
}

/* =========================================
   SUMMARY CARD
========================================= */

function SummaryCard({
  label,
  value,
  badge,
}: {
  label: string;
  value: string;
  badge?: string;
}) {
  return (
    <div className="rounded-xl border border-[#E8EBEF] p-4">
      <p className="text-xs text-[#8A98A6]">{label}</p>

      <p className="mt-2 break-words text-sm font-semibold text-[#243B4D]">
        {badge ? (
          <span className={`inline-flex rounded-md px-3 py-1 ${badge}`}>
            {value}
          </span>
        ) : (
          value
        )}
      </p>
    </div>
  );
}

/* =========================================
   SECTION
========================================= */

function Section({
  title,
  icon,
  subtitle,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-7">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-[#914747]">{icon}</span>

          <h3 className="text-sm font-semibold text-[#243B4D]">
            {title}
          </h3>
        </div>

        {subtitle && (
          <span className="text-xs text-[#8A98A6]">
            {subtitle}
          </span>
        )}
      </div>

      {children}
    </div>
  );
}

/* =========================================
   DETAIL ITEM
========================================= */

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-[#F7F8FA] p-3.5">
      <p className="text-[11px] text-[#8A98A6]">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-medium text-[#354B5A]">
        {value || "-"}
      </p>
    </div>
  );
}

/* =========================================
   EMPTY STATE
========================================= */

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-xl bg-[#F7F8FA] p-6 text-center text-sm text-[#8A98A6]">
      {text}
    </div>
  );
}

/* =========================================
   PARTICIPANT CARD
========================================= */

function ParticipantCard({
  participant,
  index,
  showDetails,
  onToggle,
}: {
  participant: Participant;
  index: number;
  showDetails: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#E8EBEF]">
      <div className="flex flex-col gap-3 bg-[#FAFBFC] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <AuthenticatedImage
            value={participant.foto_peserta}
            alt={participant.nama_lengkap || "Peserta"}
          />

          <div className="min-w-0">
            <p className="text-xs text-[#8A98A6]">
              Peserta {index + 1}
            </p>

            <p className="mt-1 truncate text-sm font-semibold text-[#243B4D]">
              {participant.nama_lengkap || "-"}
            </p>

            <p className="mt-1 text-xs text-[#8A98A6]">
              {participant.nama_klub || "Klub belum diisi"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggle}
          className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E1E6EA] px-3 text-xs font-medium text-[#536A7E] transition hover:border-[#914747] hover:text-[#914747]"
        >
          {showDetails ? "Tutup Detail" : "Lihat Detail"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
        <DetailItem
          label="Jenis Kelamin"
          value={
            participant.jenis_kelamin === "L"
              ? "Laki-laki"
              : participant.jenis_kelamin === "P"
                ? "Perempuan"
                : participant.jenis_kelamin || "-"
          }
        />

        <DetailItem
          label="Tanggal Lahir"
          value={formatDate(participant.tanggal_lahir)}
        />

        <DetailItem
          label="Klub"
          value={participant.nama_klub || "-"}
        />

        <DetailItem
          label="Pelatih"
          value={participant.nama_pelatih || "-"}
        />
      </div>

      {showDetails && (
        <div className="border-t border-[#EDF0F2] p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DetailItem
              label="Nama Panggilan"
              value={participant.nama_panggilan || "-"}
            />

            <DetailItem
              label="NIK"
              value={participant.nik || "-"}
            />

            <DetailItem
              label="Tempat Lahir"
              value={participant.tempat_lahir || "-"}
            />

            <DetailItem
              label="Pendidikan Terakhir"
              value={participant.pendidikan_terakhir || "-"}
            />

            <DetailItem
              label="Email"
              value={participant.email || "-"}
            />

            <DetailItem
              label="Nomor Telepon"
              value={participant.nomor_tlp || "-"}
            />

            <DetailItem
              label="Alamat"
              value={participant.alamat || "-"}
            />
          </div>

          {/* DATA ORANG TUA */}
          <div className="mt-5">
            <h4 className="mb-3 text-xs font-semibold text-[#243B4D]">
              Data Orang Tua
            </h4>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DetailItem
                label="Nama Ayah"
                value={participant.nama_ayah || "-"}
              />

              <DetailItem
                label="Pekerjaan Ayah"
                value={participant.pekerjaan_ayah || "-"}
              />

              <DetailItem
                label="Telepon Ayah"
                value={participant.nomor_tlp_ayah || "-"}
              />

              <DetailItem
                label="Nama Ibu"
                value={participant.nama_ibu || "-"}
              />

              <DetailItem
                label="Pekerjaan Ibu"
                value={participant.pekerjaan_ibu || "-"}
              />

              <DetailItem
                label="Telepon Ibu"
                value={participant.nomor_tlp_ibu || "-"}
              />
            </div>
          </div>

          {/* PRESTASI */}
          <div className="mt-5 grid grid-cols-1 gap-3">
            <DetailItem
              label="Riwayat Pertandingan"
              value={participant.riwayat_pertandingan || "-"}
            />

            <DetailItem
              label="Pencapaian Tertinggi"
              value={participant.pencapaian_tertinggi || "-"}
            />
          </div>

          {/* DOKUMEN */}
          <div className="mt-5">
            <h4 className="mb-3 text-xs font-semibold text-[#243B4D]">
              Dokumen Peserta
            </h4>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <DocumentCard
                label="Foto Peserta"
                value={participant.foto_peserta}
              />

              <DocumentCard
                label="Foto Akte"
                value={participant.foto_akte}
              />

              <DocumentCard
                label="Foto KK"
                value={participant.foto_kk}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================
   DOCUMENT CARD
========================================= */

function DocumentCard({
  label,
  value,
}: {
  label: string;
  value?: string;
}) {
  const { fileUrl, loading, error } = useAuthenticatedFile(value);

  return (
    <div className="rounded-xl border border-[#E8EBEF] p-3">
      <p className="text-xs font-medium text-[#536A7E]">
        {label}
      </p>

      {!value ? (
        <p className="mt-2 text-xs text-[#A0ACB7]">
          Belum tersedia
        </p>
      ) : loading ? (
        <p className="mt-2 text-xs text-[#8A98A6]">
          Memuat dokumen...
        </p>
      ) : error ? (
        <p className="mt-2 text-xs text-red-600">
          {error}
        </p>
      ) : (
        <a
          href={fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#914747] hover:underline"
        >
          <FiFileText size={14} />
          Lihat Dokumen
          <FiExternalLink size={12} />
        </a>
      )}
    </div>
  );
}

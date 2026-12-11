
const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

export type JenisKelamin = "L" | "P";

export type DokumenPeserta =
  | "foto_akte"
  | "foto_kk"
  | "foto_peserta";

export type PesertaPayload = {
  urutan_pemain: number;
  nama_lengkap: string;
  nama_panggilan: string;
  jenis_kelamin: JenisKelamin;
  tempat_lahir: string;
  tanggal_lahir: string;
  nik: string;
  alamat: string;
  nomor_tlp: string;
  email: string;
  pendidikan_terakhir: string;
  nama_klub: string;
  nama_pelatih: string;
  nama_ayah: string;
  pekerjaan_ayah: string;
  nomor_tlp_ayah: string;
  nama_ibu: string;
  pekerjaan_ibu: string;
  nomor_tlp_ibu: string;
  riwayat_pertandingan: string;
  pencapaian_tertinggi: string;
  foto_akte: string;
foto_kk: string;
foto_peserta: string;
};

export type RegistrationResponse = {
  message: string;
  data: {
    pendaftaran: {
      id: number;
      kode_pendaftaran?: string;
      total_biaya?: number;
      status_pendaftaran?: string;
    };
    peserta: Array<{
      id: number;
      urutan_pemain?: number;
    }>;
  };
};

export type PaymentResponse = {
  message?: string;
  data: {
    id: number;
    pendaftaran_id?: number;
    status_pembayaran?: string;
  };
};

async function getErrorMessage(response: Response,
): Promise<string> {
  try {
    const result = await response.json();

    if (typeof result.message === "string") {
      return result.message;
    }

    if (result.errors) {
      return JSON.stringify(result.errors);
    }

    return "Terjadi kesalahan pada server.";
  } catch {
    return `Request gagal dengan status ${response.status}.`;
  }
}

export async function createRegistration(
  turnamenId: number,
  kelasTurnamenId: number,
  peserta: PesertaPayload[],
): Promise<RegistrationResponse> {
  const response = await fetch(
    `${API_URL}/turnamen/${turnamenId}/pendaftaran`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        kelas_turnamen_id: kelasTurnamenId,
        peserta,
      }),
    },
  );

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  return response.json();
}

export async function uploadParticipantDocument(
  pendaftaranId: number,
  pesertaId: number,
  tipe: DokumenPeserta,
  file: File,
) {
  const formData = new FormData();

  formData.append("peserta_id", String(pesertaId));
  formData.append("tipe", tipe);
  formData.append("file", file);

  const response = await fetch(
    `${API_URL}/pendaftaran/${pendaftaranId}/upload-dokumen`,
    {
      method: "POST",
      headers: {
        "x-app-source": "frontend-1",
      },
      body: formData,
    },
  );

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  return response.json();
}

export async function createPayment(
  turnamenId: number,
  pendaftaranId: number,
  metodePembayaran: "transfer" | "qris",
): Promise<PaymentResponse> {
  const response = await fetch(
    `${API_URL}/turnamen/${turnamenId}/pembayaran`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        pendaftaran_id: pendaftaranId,
        metode_pembayaran: metodePembayaran,
      }),
    },
  );

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  return response.json();
}

export async function uploadPaymentProof(
  turnamenId: number,
  pembayaranId: number,
  file: File,
) {
  const formData = new FormData();

  formData.append("file", file);

  const response = await fetch(
    `${API_URL}/turnamen/${turnamenId}/pembayaran/${pembayaranId}/upload-bukti`,
    {
      method: "POST",
      headers: {
        "x-app-source": "frontend-1",
      },
      body: formData,
    },
  );

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  return response.json();
}

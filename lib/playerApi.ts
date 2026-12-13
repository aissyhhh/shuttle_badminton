import { apiFetch } from "@/lib/api";

export interface Player {
  id: number;
  nama: string;
  nik: string;
  tanggal_lahir?: string | null;
  gambar_diri: string | null;
  sektor: string;
  rank: number;
  point: number;
  pendaftaran_id: number;
  urutan_pemain: number;
  images?: string[];

  riwayat_turnamen?: {
    pendaftaran_id?: number;
    nama_turnamen?: string;
    tanggal_mulai?: string | null;
    tanggal_berakhir?: string | null;
    tanggal_daftar?: string | null;
    status_pendaftaran?: string;
    sektor?: string;
  } | null;
}

export const playerApi = {
  getAll: () =>
    apiFetch<{ success: boolean; data: Player[] }>("/players"),
};
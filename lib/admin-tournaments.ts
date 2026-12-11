
export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

export type TournamentStatus =
  | "akan_datang"
  | "pendaftaran"
  | "pendaftaran_ditutup"
  | "berlangsung"
  | "selesai"
  | "dibatalkan";

export interface Tournament {
  id: number;
  slug: string;
  gambar: string;
  nama: string;
  tanggal_mulai: string;
  tanggal_berakhir: string;
  venue: string;
  alamat: string;
  tlp: string;
  email: string;
  start_regist: string;
  end_regist: string;
  status: TournamentStatus;
}

export interface TournamentClass {
  id?: number;
  sektor: string;
  kategori_usia: string;
  harga: number;
  kapasitas: number;
  turnamen_id?: number;
}

export type TournamentPayload = Omit<
  Tournament,
  "id" | "status"
>;

// ========================================
// REQUEST API
// ========================================

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("token")
      : null;

  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message || `Request gagal (${response.status})`
    );
  }

  return result as T;
}

// ========================================
// UNWRAP RESPONSE
// ========================================

function unwrap<T>(result: any): T {
  return result?.data ?? result;
}

// ========================================
// GET SEMUA TURNAMEN
// ========================================

export async function getTournaments(): Promise<Tournament[]> {
  const result = await request<any>("/turnamen");

  const data = unwrap<Tournament[]>(result);

  return Array.isArray(data) ? data : [];
}

// ========================================
// GET DETAIL TURNAMEN
// ========================================

export async function getTournamentById(
  id: string
): Promise<Tournament> {
  const result = await request<any>(`/turnamen/${id}`);

  return unwrap<Tournament>(result);
}

// ========================================
// GET KELAS BERDASARKAN TURNAMEN
// ========================================

export async function getTournamentClasses(
  tournamentId: number
): Promise<TournamentClass[]> {
  const result = await request<any>(
    `/turnamen/${tournamentId}/kelas-turnamen`
  );

  const data = unwrap<TournamentClass[]>(result);

  return Array.isArray(data) ? data : [];
}

// ========================================
// UPLOAD GAMBAR TURNAMEN
// ========================================

export async function uploadTournamentImage(
  tournamentId: number,
  file: File,
  folderApp: "shuttler" | "shuttlehub" = "shuttler"
): Promise<string> {
  const formData = new FormData();

  formData.append("gambar", file);

  const result = await request<any>(
    `/turnamen/${tournamentId}/gambar/${folderApp}`,
    {
      method: "POST",
      body: formData,
    }
  );

  return result.gambar;
}

// ========================================
// CREATE TURNAMEN
// ========================================

export async function createTournament(
  data: TournamentPayload,
  classes: TournamentClass[]
): Promise<Tournament> {
  const result = await request<any>("/turnamen", {
    method: "POST",
    body: JSON.stringify(data),
  });

  const tournament = unwrap<Tournament>(result);

  if (!tournament?.id) {
    throw new Error(
      "Turnamen berhasil dikirim, tetapi ID turnamen tidak ditemukan."
    );
  }

  // CREATE KELAS TURNAMEN
  for (const item of classes) {
    await request(
      `/turnamen/${tournament.id}/kelas-turnamen`,
      {
        method: "POST",
        body: JSON.stringify({
          sektor: item.sektor,
          kategori_usia: item.kategori_usia,
          harga: Number(item.harga),
          kapasitas: Number(item.kapasitas),
        }),
      }
    );
  }

  return tournament;
}

// ========================================
// UPDATE TURNAMEN
// ========================================

export async function updateTournament(
  id: number,
  data: TournamentPayload,
  classes: TournamentClass[],
  oldClasses: TournamentClass[]
): Promise<void> {
  // UPDATE INFORMASI TURNAMEN
  await request(`/turnamen/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });

  const oldIds = oldClasses
    .map((item) => item.id)
    .filter((item): item is number => typeof item === "number");

  const newIds = classes
    .map((item) => item.id)
    .filter((item): item is number => typeof item === "number");

  // HAPUS KELAS YANG DIHILANGKAN
  for (const oldId of oldIds) {
    if (!newIds.includes(oldId)) {
      await request(
        `/turnamen/${id}/kelas-turnamen/${oldId}`,
        {
          method: "DELETE",
        }
      );
    }
  }

  // UPDATE ATAU CREATE KELAS
  for (const item of classes) {
    const payload = {
      sektor: item.sektor,
      kategori_usia: item.kategori_usia,
      harga: Number(item.harga),
      kapasitas: Number(item.kapasitas),
    };

    if (typeof item.id === "number") {
      await request(
        `/turnamen/${id}/kelas-turnamen/${item.id}`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        }
      );
    } else {
      await request(
        `/turnamen/${id}/kelas-turnamen`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );
    }
  }
}

// ========================================
// BATALKAN TURNAMEN
// ========================================

export async function cancelTournament(
  id: number
): Promise<void> {
  await request(`/turnamen/${id}`, {
    method: "PATCH",
    body: JSON.stringify({
      status: "dibatalkan",
    }),
  });
}

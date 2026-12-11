
const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    typeof window === "undefined"
      ? null
      : localStorage.getItem("token");

  const headers = new Headers(options.headers);

  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  if (isFormData) {
    headers.delete("Content-Type");
  } else if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  headers.set("Accept", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const url = `${API_URL}${path}`;

  let res: Response;

  try {
    res = await fetch(url, {
      ...options,
      headers,
    });
  } catch (error) {
    console.error("FETCH ERROR:", {
      url,
      method: options.method || "GET",
      error,
    });

    throw new Error(
      "Tidak dapat terhubung ke server. Pastikan backend berjalan dan konfigurasi CORS sudah benar."
    );
  }

  const responseText = await res.text();

  let data: any = {};

  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch {
    data = {
      message: responseText || "Response kosong dari server.",
    };
  }

  if (!res.ok) {
    const errorMessage =
      data?.message ||
      data?.error ||
      `Request gagal (${res.status} ${res.statusText})`;

    // Draw belum tersedia merupakan kondisi normal.
    // Tidak perlu memenuhi Console dengan error.
    if (
      res.status === 404 &&
      String(errorMessage).toLowerCase().includes("draw belum tersedia")
    ) {
      throw new Error("Draw belum tersedia");
    }

    console.error("API ERROR DETAIL:", {
      url,
      method: options.method || "GET",
      status: res.status,
      statusText: res.statusText,
      response: data,
    });

    throw new Error(errorMessage);
  }

  return data as T;
}

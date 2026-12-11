
"use client";

import { FiX } from "react-icons/fi";

type User = {
  id: number;
  name: string;
  email: string;
  role: "admin" | "wasit";
  status_akun: "aktif" | "nonaktif";
  createdAt?: string;
};

export function UserDetailModal({
  user,
  onClose,
}: {
  user: User;
  onClose: () => void;
}) {
  const formatDate = (date?: string) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-[440px] overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-5">
          <h2 className="font-bold text-[#243B4D]">Detail User</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E9EFF4] text-2xl font-bold text-[#243B4D]">
              {user.name?.charAt(0).toUpperCase()}
            </div>

            <h3 className="mt-3 font-bold text-[#243B4D]">
              {user.name}
            </h3>

            <p className="mt-1 text-sm text-gray-400">{user.email}</p>

            <div className="mt-3 flex gap-2">
              <span className="rounded-full bg-[#E8F0FA] px-3 py-1 text-xs font-semibold text-[#345C83]">
                {user.role === "admin" ? "Admin" : "Wasit"}
              </span>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  user.status_akun === "aktif"
                    ? "bg-green-50 text-green-700"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                {user.status_akun === "aktif" ? "Aktif" : "Nonaktif"}
              </span>
            </div>
          </div>

          <div className="space-y-4 border-t pt-5">
            <DetailRow label="ID User" value={`USR-${user.id}`} />
            <DetailRow label="Nama Lengkap" value={user.name} />
            <DetailRow label="Email" value={user.email} />
            <DetailRow
              label="Role"
              value={user.role === "admin" ? "Admin" : "Wasit"}
            />
            <DetailRow
              label="Status Akun"
              value={user.status_akun === "aktif" ? "Aktif" : "Nonaktif"}
            />
            <DetailRow
              label="Tanggal Bergabung"
              value={formatDate(user.createdAt)}
            />
          </div>

          <button
            onClick={onClose}
            className="mt-6 w-full rounded-lg bg-[#243B4D] py-3 text-sm font-semibold text-white hover:bg-[#192D3B]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="text-gray-400">{label}</span>
      <span className="text-right font-medium text-[#243B4D]">
        {value}
      </span>
    </div>
  );
}

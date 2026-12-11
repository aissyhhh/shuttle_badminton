
"use client";

import { FiX, FiUsers, FiMail, FiLock } from "react-icons/fi";

export type UserFormData = {
  name: string;
  email: string;
  password: string;
  role: "admin" | "wasit";
  status_akun: "aktif" | "nonaktif";
};

type Props = {
  mode: "add" | "edit";
  form: UserFormData;
  error: string;
  saving: boolean;
  onChange: (form: UserFormData) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
};

export function UserModal({
  mode,
  form,
  error,
  saving,
  onChange,
  onClose,
  onSubmit,
}: Props) {
  const update = (key: keyof UserFormData, value: string) => {
    onChange({ ...form, [key]: value });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-[480px] overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-[#243B4D]">
              {mode === "add" ? "Tambah User" : "Edit User"}
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              Lengkapi informasi akun user.
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
          >
            <FiX size={20} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 p-6">
          <Field label="Nama Lengkap" icon={<FiUsers />}>
            <input
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="Masukkan nama lengkap"
              className="user-input"
            />
          </Field>

          <Field label="Email" icon={<FiMail />}>
            <input
              type="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="nama@email.com"
              className="user-input"
            />
          </Field>

          <Field label="Password" icon={<FiLock />}>
            <input
              type="password"
              value={form.password}
              onChange={(e) => update("password", e.target.value)}
              placeholder={
                mode === "add"
                  ? "Masukkan password"
                  : "Kosongkan jika tidak diubah"
              }
              required={mode === "add"}
              className="user-input"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-600">
                Role
              </label>
              <select
                value={form.role}
                onChange={(e) => update("role", e.target.value)}
                className="user-input"
              >
                <option value="admin">Admin</option>
                <option value="wasit">Wasit</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-600">
                Status
              </label>
              <select
                value={form.status_akun}
                onChange={(e) => update("status_akun", e.target.value)}
                className="user-input"
              >
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#8E0505] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#710404] disabled:opacity-60"
            >
              {saving
                ? "Menyimpan..."
                : mode === "add"
                  ? "Tambah User"
                  : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-600">
        <span className="text-gray-400">{icon}</span>
        {label}
      </label>
      {children}
    </div>
  );
}

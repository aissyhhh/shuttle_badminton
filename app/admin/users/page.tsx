
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import {
  FiUsers,
  FiShield,
  FiUserCheck,
  FiSearch,
  FiPlus,
  FiEdit2,
  FiEye,
} from "react-icons/fi";

import { apiFetch } from "@/lib/api";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { StatCard, type StatItem } from "@/components/admin/StatCard";
import { Table, type TableColumn } from "@/components/admin/Table";

import {
  UserModal,
  type UserFormData,
} from "@/components/admin/UserModal";

import { UserDetailModal } from "@/components/admin/UserDetailModal";

type User = {
  id: number;
  name: string;
  email: string;
  role: "admin" | "wasit";
  status_akun: "aktif" | "nonaktif";
  createdAt?: string;
};

type ApiResponse<T> = {
  success?: boolean;
  data?: T;
  message?: string;
};

const initialForm: UserFormData = {
  name: "",
  email: "",
  password: "",
  role: "wasit",
  status_akun: "aktif",
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("semua");
  const [filterStatus, setFilterStatus] = useState("semua");

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"add" | "edit">("add");
  const [form, setForm] = useState<UserFormData>(initialForm);

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [detailUser, setDetailUser] = useState<User | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiFetch<ApiResponse<User[]> | User[]>("/users");

      const result = Array.isArray(response)
        ? response
        : response?.data || [];

      setUsers(result);
    } catch (err: any) {
      setError(err?.message || "Gagal mengambil data pengguna.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const keyword = search.toLowerCase().trim();

      const matchSearch =
        user.name?.toLowerCase().includes(keyword) ||
        user.email?.toLowerCase().includes(keyword) ||
        String(user.id).includes(keyword);

      const matchRole =
        filterRole === "semua" || user.role === filterRole;

      const matchStatus =
        filterStatus === "semua" ||
        user.status_akun === filterStatus;

      return matchSearch && matchRole && matchStatus;
    });
  }, [users, search, filterRole, filterStatus]);

  const stats: StatItem[] = [
    {
      label: "Total User",
      value: users.length,
      description: "Seluruh akun pengguna",
      icon: <FiUsers size={22} />,
      variant: "blue",
    },
    {
      label: "Administrator",
      value: users.filter((user) => user.role === "admin").length,
      description: "Akun administrator",
      icon: <FiShield size={22} />,
      variant: "pink",
    },
    {
      label: "Wasit",
      value: users.filter((user) => user.role === "wasit").length,
      description: "Akun wasit",
      icon: <FiUserCheck size={22} />,
      variant: "yellow",
    },
    {
      label: "User Aktif",
      value: users.filter((user) => user.status_akun === "aktif").length,
      description: "Akun yang aktif",
      icon: <FiUserCheck size={22} />,
      variant: "green",
    },
  ];

  const openAddModal = () => {
    setFormMode("add");
    setSelectedUser(null);
    setForm({ ...initialForm });
    setFormError("");
    setFormOpen(true);
  };

  const openEditModal = (user: User) => {
    setFormMode("edit");
    setSelectedUser(user);

    setForm({
      name: user.name || "",
      email: user.email || "",
      password: "",
      role: user.role,
      status_akun: user.status_akun,
    });

    setFormError("");
    setFormOpen(true);
  };

  const closeFormModal = () => {
    if (saving) return;

    setFormOpen(false);
    setSelectedUser(null);
    setFormError("");
  };

  const handleSubmit = async (e: FormEvent<Element>) => {
    e.preventDefault();

    try {
      setSaving(true);
      setFormError("");

      if (!form.name.trim() || !form.email.trim()) {
        throw new Error("Nama dan email wajib diisi.");
      }

      if (formMode === "add" && !form.password.trim()) {
        throw new Error("Password wajib diisi.");
      }

      const payload: Record<string, string> = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        status_akun: form.status_akun,
      };

      if (form.password.trim()) {
        payload.password = form.password;
      }

      if (formMode === "add") {
        await apiFetch("/users", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      } else {
        if (!selectedUser) return;

        await apiFetch(`/users/${selectedUser.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      }

      setFormOpen(false);
      setSelectedUser(null);
      setForm({ ...initialForm });

      await fetchUsers();
    } catch (err: any) {
      setFormError(err?.message || "Gagal menyimpan data pengguna.");
    } finally {
      setSaving(false);
    }
  };

  const columns: TableColumn<User>[] = [
    {
      key: "nomor",
      label: "No",
      width: "65px",
      align: "center",
      render: (_, index) => (
        <span className="font-medium text-[#8B9299]">
          {index + 1}
        </span>
      ),
    },
    {
      key: "name",
      label: "Nama Pengguna",
      width: "220px",
      render: (user) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FCEAEC] text-sm font-bold uppercase text-[#8E0505]">
            {user.name?.charAt(0) || "U"}
          </div>

          <div className="min-w-0">
            <p className="truncate font-semibold text-[#24394B]">
              {user.name}
            </p>
            <p className="text-[9px] text-[#929292]">
              ID: {user.id}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "email",
      label: "Email",
      width: "240px",
      render: (user) => (
        <span className="text-[#65717D]">
          {user.email}
        </span>
      ),
    },
    {
      key: "role",
      label: "Role",
      width: "120px",
      align: "center",
      render: (user) => (
        <span
          className={`inline-flex rounded-full px-3 py-1 text-[9px] font-semibold ${
            user.role === "admin"
              ? "bg-[#FCEAEC] text-[#8E0505]"
              : "bg-[#E3F3FC] text-[#28658A]"
          }`}
        >
          {user.role === "admin" ? "Admin" : "Wasit"}
        </span>
      ),
    },
    {
      key: "status_akun",
      label: "Status",
      width: "120px",
      align: "center",
      render: (user) => (
        <span
          className={`inline-flex rounded-full px-3 py-1 text-[9px] font-semibold ${
            user.status_akun === "aktif"
              ? "bg-[#DFF1E3] text-[#267344]"
              : "bg-[#F1F1F1] text-[#777777]"
          }`}
        >
          {user.status_akun === "aktif" ? "Aktif" : "Nonaktif"}
        </span>
      ),
    },
    {
      key: "aksi",
      label: "Aksi",
      width: "115px",
      align: "center",
      render: (user) => (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setDetailUser(user)}
            title="Detail pengguna"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E3F3FC] text-[#28658A] transition hover:bg-[#CDE8F8]"
          >
            <FiEye size={14} />
          </button>

          <button
            type="button"
            onClick={() => openEditModal(user)}
            title="Edit pengguna"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FCEAEC] text-[#8E0505] transition hover:bg-[#F5D5DA]"
          >
            <FiEdit2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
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
        <div className="mx-auto w-full max-w-[1500px] min-w-0">
          {/* HEADER */}
          <header>
            <h1 className="text-2xl font-bold text-[#24394B] sm:text-3xl">
              Manajemen Pengguna
            </h1>

            <p className="mt-2 text-sm text-[#929292]">
              Kelola akun administrator dan wasit Shuttler.
            </p>
          </header>

          {/* STATISTICS */}
          <section className="mt-6 sm:mt-8">
            <StatCard items={stats} />
          </section>

          {/* TABLE SECTION */}
          <section className="mt-6 min-w-0 rounded-2xl border border-[#E7EBEF] bg-white p-4 shadow-sm sm:mt-8 sm:p-5">
            {/* TABLE HEADER + FILTER */}
            <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="shrink-0">
                <h2 className="text-base font-bold text-[#24394B]">
                  Daftar Pengguna
                </h2>

                <p className="mt-1 text-xs text-[#929292]">
                  Total {filteredUsers.length} pengguna ditemukan
                </p>
              </div>

              {/* FILTER CONTROLS */}
              <div className="grid w-full min-w-0 grid-cols-2 gap-2 sm:w-auto sm:grid-cols-[220px_140px_140px_40px] lg:flex-none">
                {/* SEARCH */}
                <div className="relative col-span-2 min-w-0 sm:col-span-1">
                  <FiSearch
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#929292]"
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama, email, ID..."
                    className="h-10 w-full rounded-lg border border-[#E8E8E8] bg-white pl-9 pr-3 text-xs outline-none transition focus:border-[#8E0505]"
                  />
                </div>

                {/* ROLE FILTER */}
                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="h-10 w-full min-w-0 rounded-lg border border-[#E8E8E8] bg-white px-2 text-xs text-[#52677A] outline-none transition focus:border-[#8E0505]"
                >
                  <option value="semua">Semua Role</option>
                  <option value="admin">Admin</option>
                  <option value="wasit">Wasit</option>
                </select>

                {/* STATUS FILTER */}
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="h-10 w-full min-w-0 rounded-lg border border-[#E8E8E8] bg-white px-2 text-xs text-[#52677A] outline-none transition focus:border-[#8E0505]"
                >
                  <option value="semua">Semua Status</option>
                  <option value="aktif">Aktif</option>
                  <option value="nonaktif">Nonaktif</option>
                </select>

                {/* ADD BUTTON */}
                <button
                  type="button"
                  onClick={openAddModal}
                  title="Tambah Pengguna"
                  aria-label="Tambah Pengguna"
                  className="col-span-2 flex h-10 w-10 items-center justify-center justify-self-end rounded-lg bg-[#8E0505] text-white transition hover:bg-[#700404] sm:col-span-1 sm:justify-self-start"
                >
                  <FiPlus size={21} />
                </button>
              </div>
            </div>

            {/* TABLE */}
            <div className="min-w-0 overflow-x-auto">
              <Table
                columns={columns}
                data={filteredUsers}
                rowKey={(user) => user.id}
                loading={loading}
                error={error}
                emptyMessage="Belum ada pengguna yang sesuai."
                minWidth="850px"
              />
            </div>
          </section>
        </div>
      </main>

      {/* ADD / EDIT MODAL */}
      {formOpen && (
        <UserModal
          mode={formMode}
          form={form}
          error={formError}
          saving={saving}
          onChange={setForm}
          onClose={closeFormModal}
          onSubmit={handleSubmit}
        />
      )}

      {/* DETAIL MODAL */}
      {detailUser && (
        <UserDetailModal
          user={detailUser}
          onClose={() => setDetailUser(null)}
        />
      )}
    </div>
  );
}

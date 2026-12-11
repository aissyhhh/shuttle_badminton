"use client";

import React from "react";

export type TableColumn<T> = {
  key: string;
  label: string;
  width?: string;
  align?: "left" | "center" | "right";
  render?: (row: T, index: number) => React.ReactNode;
  className?: string;
};

type TableProps<T> = {
  columns: TableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  error?: string;
  emptyMessage?: string;
  minWidth?: string;
};

export function Table<T>({
  columns,
  data,
  rowKey,
  loading = false,
  error = "",
  emptyMessage = "Data tidak ditemukan.",
  minWidth = "900px",
}: TableProps<T>) {
  return (
<div className="overflow-hidden rounded-2xl border border-[#E6EAEE] bg-white">      <div className="w-full overflow-x-auto">
        <table
          className="w-full border-collapse text-left"
          style={{ minWidth }}
        >
          <thead className="bg-[#243B4D] text-[10px] uppercase tracking-wide text-white">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  style={{ width: column.width }}
                  className={`px-5 py-4 font-semibold ${
                    column.align === "center"
                      ? "text-center"
                      : column.align === "right"
                        ? "text-right"
                        : "text-left"
                  }`}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#EDF0F2]">
            {loading ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-6 py-16 text-center text-[12px] text-[#937A7A]"
                >
                  Memuat data...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-6 py-16 text-center text-[12px] text-[#8E0505]"
                >
                  {error}
                </td>
              </tr>
            ) : data.length > 0 ? (
              data.map((row, index) => (
                <tr
                  key={rowKey(row)}
                  className="text-[10px] text-[#24394B] transition-colors hover:bg-[#FAFBFC]"
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`px-5 py-4 align-middle ${
                        column.align === "center"
                          ? "text-center"
                          : column.align === "right"
                            ? "text-right"
                            : "text-left"
                      } ${column.className || ""}`}
                    >
                      {column.render
                        ? column.render(row, index)
                        : (row as any)[column.key] ?? "-"}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-6 py-16 text-center text-[12px] text-[#937A7A]"
                >
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
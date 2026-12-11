
"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

type AdminTablePaginationProps = {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  currentItems?: number;
  label?: string;
};

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  currentItems,
  label = "data",
}: AdminTablePaginationProps) {
  if (totalPages <= 1 && totalItems === undefined) return null;

  return (
    <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {/* INFO */}
      {totalItems !== undefined && (
        <p className="text-[11px] text-[#8A98A6]">
          Menampilkan {currentItems ?? 0} dari {totalItems} {label}
        </p>
      )}

      {/* BUTTON */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE2E8] text-[#24394B] transition hover:bg-[#F5F7F8] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={15} />
        </button>

        {Array.from({ length: totalPages }, (_, index) => index + 1).map(
          (number) => (
            <button
              key={number}
              type="button"
              onClick={() => onPageChange(number)}
              className={`h-8 min-w-8 rounded-lg px-2 text-[11px] transition ${
                currentPage === number
                  ? "bg-[#8E0505] text-white"
                  : "border border-[#DCE2E8] text-[#24394B] hover:bg-[#F5F7F8]"
              }`}
            >
              {number}
            </button>
          )
        )}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE2E8] text-[#24394B] transition hover:bg-[#F5F7F8] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

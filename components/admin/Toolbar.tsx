
import { Search, Plus } from "lucide-react";

type DropdownOption = {
  label: string;
  value: string;
};

type Props = {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;

  dropdownValue?: string;
  dropdownOptions?: DropdownOption[];
  onDropdownChange?: (value: string) => void;
  dropdownPlaceholder?: string;

  actionLabel?: string;
  onActionClick?: () => void;
};

export function Toolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Cari...",
  dropdownValue,
  dropdownOptions = [],
  onDropdownChange,
  dropdownPlaceholder = "Semua",
  actionLabel,
  onActionClick,
}: Props) {
  return (
    <div className="flex w-full flex-col gap-3 xl:w-auto xl:flex-row xl:items-center xl:justify-end">
      {/* SEARCH */}
      <div className="relative w-full xl:w-[360px]">
        <Search
          size={19}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-[#70859A]"
        />

        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="h-[54px] w-full rounded-xl border border-[#E1E7EC] bg-[#F8FAFC] pl-12 pr-4 text-[13px] text-[#243B4D] outline-none transition placeholder:text-[#9BAAB8] focus:border-[#8E0505]"
        />
      </div>

      {/* FILTER & ACTION */}
      <div className="flex w-full flex-wrap items-center gap-3 xl:w-auto">
        {/* DROPDOWN */}
        {dropdownOptions.length > 0 && onDropdownChange && (
          <select
            value={dropdownValue ?? ""}
            onChange={(e) => onDropdownChange(e.target.value)}
            className="h-[54px] min-w-[175px] flex-1 cursor-pointer rounded-xl border border-[#E1E7EC] bg-white px-4 text-[13px] text-[#455464] outline-none transition focus:border-[#8E0505] xl:flex-none"
          >
            {dropdownPlaceholder && (
              <option value="">
                {dropdownPlaceholder}
              </option>
            )}

            {dropdownOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        )}

        {/* ACTION BUTTON */}
        {actionLabel && (
          <button
            type="button"
            onClick={onActionClick}
            className="inline-flex h-[54px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#8E0505] px-6 text-[13px] font-semibold text-white transition hover:bg-[#740404]"
          >
            <Plus size={18} />
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

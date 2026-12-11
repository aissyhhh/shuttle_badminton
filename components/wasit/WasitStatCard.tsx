import type { ReactNode } from "react";

type Props = {
  label: string;
  value: number;
  icon: ReactNode;
  theme: "blue" | "green" | "pink" | "yellow";
};

const themes = {
  blue: {
    icon: "bg-[#EAF0F4] text-[#557487]",
    accent: "bg-[#7898AC]",
    value: "text-[#293F4E]",
  },
  green: {
    icon: "bg-[#EAF1EB] text-[#5E8065]",
    accent: "bg-[#78977D]",
    value: "text-[#405D47]",
  },
  pink: {
    icon: "bg-[#F4ECEB] text-[#A17476]",
    accent: "bg-[#B58A99]",
    value: "text-[#795052]",
  },
  yellow: {
    icon: "bg-[#F3F0E7] text-[#9A8555]",
    accent: "bg-[#B49C69]",
    value: "text-[#75623D]",
  },
};

export default function WasitStatCard({
  label,
  value,
  icon,
  theme,
}: Props) {
  const color = themes[theme];

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-[#E7ECF0] bg-white p-4 shadow-[0_3px_14px_rgba(35,59,77,0.035)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_8px_24px_rgba(35,59,77,0.07)] sm:p-5">
      <div
        className={`absolute left-0 top-5 h-9 w-[3px] rounded-r-full ${color.accent}`}
      />

      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium leading-5 text-[#8997A1] sm:text-[13px]">
            {label}
          </p>

          <p
            className={`mt-2 text-[27px] font-bold leading-none tabular-nums sm:mt-3 sm:text-[32px] ${color.value}`}
          >
            {value}
          </p>
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12 ${color.icon}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
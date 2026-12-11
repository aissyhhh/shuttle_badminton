import { ReactNode } from "react";

type StatVariant = "blue" | "yellow" | "pink" | "green";

export type StatItem = {
  label: string;
  value: number | string;
  description: string;
  icon: ReactNode;
  variant?: StatVariant;
};

type Props = {
  items: StatItem[];
};

const variantStyles: Record<StatVariant, string> = {
  blue: "bg-[#E3F3FC]",
  yellow: "bg-[#FFFCEB]",
  pink: "bg-[#FCEAEC]",
  green: "bg-[#DFF1E3]",
};

export function StatCard({ items }: Props) {
  return (
    <div className="grid w-full grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {items.map((item, index) => (
        <div
          key={`${item.label}-${index}`}
          className={`${variantStyles[item.variant || "blue"]} relative flex min-h-[125px] min-w-0 flex-col rounded-2xl px-3 py-3 sm:px-4 sm:py-4`}
        >
          <div className="absolute right-3 top-3 flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg bg-white [&>svg]:h-[19px] [&>svg]:w-[19px]">
            {item.icon}
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            <p className="max-w-[calc(100%-48px)] text-[12px] font-medium leading-snug text-[#52677A] sm:text-[13px]">
              {item.label}
            </p>

            <h2 className="mt-2 text-[28px] font-bold leading-none text-[#454545] sm:text-[30px]">
              {item.value}
            </h2>

            <p className="mt-2 text-[10px] leading-relaxed text-[#52677A] sm:text-[11px]">
              {item.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
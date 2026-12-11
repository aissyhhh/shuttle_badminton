
type TabItem = {
  label: string;
  value: string;
};

type Props = {
  tabs: TabItem[];
  activeTab: string;
  onChange: (value: string) => void;
};

export function EventStatusTabs({
  tabs,
  activeTab,
  onChange,
}: Props) {
  return (
    <div className="flex items-center gap-3 overflow-x-auto pb-1">
      {tabs.map((tab) => {
        const active = activeTab === tab.value;

        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            className={`shrink-0 rounded-xl border px-5 py-3 text-[14px] font-medium transition-all ${
              active
                ? "border-[#8E0505] bg-[#8E0505] text-white"
                : "border-[#E7E7E7] bg-white text-[#60758A] hover:border-[#8E0505]/30 hover:bg-[#8E0505]/[0.03]"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

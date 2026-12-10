export interface TabOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface TabsProps<T extends string> {
  tabs: Array<TabOption<T>>;
  activeTab: T;
  onChange: (id: T) => void;
  className?: string;
}

export function Tabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  className = '',
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      className={`flex flex-wrap gap-1.5 border-b border-[#E4E9ED] pb-3 ${className}`}
    >
      {tabs.map((t) => {
        const active = t.id === activeTab;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              active
                ? 'bg-[#17263D] text-white shadow-2xs'
                : 'bg-white text-slate-700 border border-[#E4E9ED] hover:bg-[#F5F7F8]'
            }`}
          >
            <span>{t.label}</span>
            {typeof t.count === 'number' && (
              <span
                className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

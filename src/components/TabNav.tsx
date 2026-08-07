import { useI18n } from "@/i18n";

export const TABS = [
  "dashboard",
  "orders",
  "results",
  "patients",
  "settlements",
  "inventory",
  "reports",
] as const;

export type TabKey = (typeof TABS)[number];

export function TabNav({
  active,
  onChange,
}: {
  active: TabKey;
  onChange: (tab: TabKey) => void;
}) {
  const { t } = useI18n();

  return (
    <nav className="border-line relative z-20 border-b" aria-label="Sections">
      <div className="mx-auto w-full max-w-[1400px] px-5 md:px-10">
        <ul className="-mx-1 flex items-stretch gap-1 overflow-x-auto md:justify-between md:gap-0 [&::-webkit-scrollbar]:hidden">
          {TABS.map((tab) => {
            const isActive = tab === active;
            return (
              <li key={tab} className="shrink-0 md:flex-1 md:text-center">
                <button
                  type="button"
                  onClick={() => onChange(tab)}
                  aria-current={isActive ? "page" : undefined}
                  className={[
                    "label-caps relative w-full px-4 py-5 text-[11px] whitespace-nowrap transition-colors duration-150",
                    isActive ? "text-ink" : "text-ink-soft hover:text-ink",
                  ].join(" ")}
                >
                  {t.nav[tab]}
                  <span
                    aria-hidden="true"
                    className={[
                      "bg-clay absolute inset-x-2 bottom-0 h-[3px] origin-center transition-transform duration-200",
                      isActive ? "scale-x-100" : "scale-x-0",
                    ].join(" ")}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

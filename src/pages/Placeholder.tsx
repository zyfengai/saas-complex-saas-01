import { useI18n, type TKey } from "@/lib/i18n"
import type { ComponentType, SVGProps } from "react"

interface PlaceholderProps {
  titleKey: TKey
  icon: ComponentType<SVGProps<SVGSVGElement>>
}

export function Placeholder({ titleKey, icon: Icon }: PlaceholderProps) {
  const { t } = useI18n()
  return (
    <div className="flex flex-col items-center gap-4 rounded-sm border border-dashed border-hairline-strong bg-card px-6 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-registrar/25 bg-registrar/5 text-registrar">
        <Icon width={22} height={22} />
      </span>
      <h2 className="font-display text-2xl text-ink">{t(titleKey)}</h2>
      <p className="smallcaps text-ink-faint">{t("upcoming")}</p>
    </div>
  )
}

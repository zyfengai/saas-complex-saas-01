/**
 * Label module: configurable print templates for specimen labels (tubes,
 * containers, slides, or any future size) plus a small list of remembered
 * printer names. Everything here is stored in localStorage and editable from
 * Settings, so new label sizes or field layouts never require a code change.
 */
export interface LabelFieldFlags {
  name: boolean
  dob: boolean
  collectionDate: boolean
  pmpId: boolean
  barcode: boolean
  slideNo: boolean
}

export interface LabelTemplate {
  id: string
  nameEn: string
  nameAr: string
  widthMm: number
  heightMm: number
  fields: LabelFieldFlags
  /** Built-in templates (tube/container/slide) can be edited but not removed. */
  builtin?: boolean
}

const TEMPLATES_KEY = "alshifa.labelTemplates.v1"
const PRINTERS_KEY = "alshifa.labelPrinters.v1"

const ALL_FIELDS_ON: LabelFieldFlags = {
  name: true,
  dob: true,
  collectionDate: true,
  pmpId: true,
  barcode: true,
  slideNo: false,
}

export const DEFAULT_LABEL_TEMPLATES: LabelTemplate[] = [
  {
    id: "tube",
    nameEn: "Tube",
    nameAr: "أنبوب",
    widthMm: 50,
    heightMm: 20,
    fields: { ...ALL_FIELDS_ON },
    builtin: true,
  },
  {
    id: "container",
    nameEn: "Container",
    nameAr: "حاوية العينة",
    widthMm: 60,
    heightMm: 40,
    fields: { ...ALL_FIELDS_ON },
    builtin: true,
  },
  {
    id: "slide",
    nameEn: "Slide (5×7 cm)",
    nameAr: "شريحة (٥×٧ سم)",
    widthMm: 50,
    heightMm: 70,
    fields: { ...ALL_FIELDS_ON, slideNo: true },
    builtin: true,
  },
]

export function loadLabelTemplates(): LabelTemplate[] {
  try {
    const raw = localStorage.getItem(TEMPLATES_KEY)
    if (raw) return JSON.parse(raw) as LabelTemplate[]
  } catch {
    /* fall through */
  }
  saveLabelTemplates(DEFAULT_LABEL_TEMPLATES)
  return DEFAULT_LABEL_TEMPLATES
}

export function saveLabelTemplates(templates: LabelTemplate[]) {
  try {
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates))
  } catch {
    /* storage full or unavailable */
  }
}

export function loadPrinters(): string[] {
  try {
    const raw = localStorage.getItem(PRINTERS_KEY)
    if (raw) return JSON.parse(raw) as string[]
  } catch {
    /* fall through */
  }
  return []
}

export function savePrinters(printers: string[]) {
  try {
    localStorage.setItem(PRINTERS_KEY, JSON.stringify(printers))
  } catch {
    /* storage full or unavailable */
  }
}

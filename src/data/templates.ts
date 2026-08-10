export interface ResultTemplate {
  id: string
  name: string
  fileName: string
  fileDataUrl: string
  uploadedBy: string
  uploadedAt: string
}

const KEY = "alshifa.resultTemplates.v1"

export function loadTemplates(): ResultTemplate[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as ResultTemplate[]
  } catch {
    /* fall through */
  }
  return []
}

export function saveTemplates(templates: ResultTemplate[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(templates))
  } catch {
    /* storage full or unavailable */
  }
}

/** Convert a stored data URL to a Blob object URL for viewing/downloading. */
export function dataUrlToObjectUrl(dataUrl: string): string {
  const [header, base64] = dataUrl.split(",")
  const mime = header.match(/data:(.*?);/)?.[1] ?? "application/octet-stream"
  const bin = atob(base64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return URL.createObjectURL(new Blob([bytes], { type: mime }))
}

export function openStoredFile(dataUrl: string) {
  window.open(dataUrlToObjectUrl(dataUrl), "_blank", "noopener")
}

export function downloadStoredFile(dataUrl: string, fileName: string) {
  const a = document.createElement("a")
  a.href = dataUrlToObjectUrl(dataUrl)
  a.download = fileName
  a.click()
}

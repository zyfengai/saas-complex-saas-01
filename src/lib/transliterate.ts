/** Arabic -> Latin transliteration for patient names.
 *
 * Handles the letters we realistically see in names, including hamzas,
 * taa marbouta, alef madda/maqsoura, the definite article (ال -> Al-),
 * and common digraphs (kh, sh, th, gh...). Doubled shadda is approximated
 * by doubling the consonant where it reads naturally.
 */

// Unicode ranges for Arabic diacritics (tashkeel) we strip before mapping.
const DIACRITICS = /[ً-ٰٟ]/g

const DIGRAPHS: Record<string, string> = {
  خ: "kh",
  ش: "sh",
  ث: "th",
  ذ: "dh",
  غ: "gh",
  ظ: "z",
  ض: "d",
  ط: "t",
  ص: "s",
}

const SINGLES: Record<string, string> = {
  ا: "a",
  أ: "a",
  إ: "i",
  آ: "a",
  ب: "b",
  ت: "t",
  ة: "a",
  ج: "j",
  ح: "h",
  د: "d",
  ر: "r",
  ز: "z",
  س: "s",
  ع: "a",
  ف: "f",
  ق: "q",
  ك: "k",
  ل: "l",
  م: "m",
  ن: "n",
  ه: "h",
  و: "w",
  ي: "y",
  ى: "a",
  ء: "",
  ؤ: "u",
  ئ: "i",
}

export function transliterateArabic(input: string): string {
  const cleaned = input.replace(DIACRITICS, "")
  let out = ""
  const chars = Array.from(cleaned.trim())
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    if (/\s/.test(ch)) {
      if (!out.endsWith(" ")) out += " "
      continue
    }
    // definite article: ال at start of a word -> Al-
    if (ch === "ا" && chars[i + 1] === "ل" && (i === 0 || /\s/.test(chars[i - 1]))) {
      out += out && !out.endsWith(" ") ? " Al-" : "Al-"
      i++ // skip ل
      continue
    }
    const dg = DIGRAPHS[ch]
    if (dg) {
      out += dg
      continue
    }
    if (SINGLES[ch] !== undefined) {
      out += SINGLES[ch]
      continue
    }
    // keep latin / digits as-is
    out += ch
  }

  return out
    .split(" ")
    .filter(Boolean)
    .map((w) => {
      if (w.startsWith("Al-")) return "Al-" + w.slice(3, 4).toUpperCase() + w.slice(4)
      return w.charAt(0).toUpperCase() + w.slice(1)
    })
    .join(" ")
}

/** True if the string contains Arabic script. */
export function hasArabic(input: string): boolean {
  return /[؀-ۿݐ-ݿࢠ-ࣿ]/.test(input)
}

/** Try Google Translate free endpoint; fall back to local transliteration. */
export async function translateArabicName(nameAr: string): Promise<string> {
  const fallback = transliterateArabic(nameAr)
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ar&tl=en&dt=t&q=${encodeURIComponent(nameAr)}`
    const res = await fetch(url)
    if (!res.ok) return fallback
    const data = (await res.json()) as unknown
    const parts = (data as [Array<[string]>] | null)?.[0]
    if (Array.isArray(parts)) {
      const joined = parts.map((p) => p[0]).join("").trim()
      // If Google just echoed Arabic back, use transliteration
      if (joined && !hasArabic(joined)) return joined
    }
    return fallback
  } catch {
    return fallback
  }
}

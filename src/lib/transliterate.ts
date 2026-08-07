/**
 * Arabic to Latin transliteration for patient names.
 *
 * Runs entirely offline: a lookup table of common Arabic given names and family
 * names handles the cases staff type every day, and a rule-based fallback covers
 * anything the table misses. The result is always editable by the front desk.
 */

const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/** Strips diacritics and unifies alef, ya and ta-marbuta forms for comparison. */
export function normalizeArabic(input: string): string {
  return input
    .replace(TASHKEEL, "")
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
    .replace(/\u0649/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(/\u0624/g, "\u0648")
    .replace(/\u0626/g, "\u064A")
    .trim();
}

const NAME_TABLE: Record<string, string> = {
  // Male given names
  محمد: "Mohammed",
  احمد: "Ahmad",
  علي: "Ali",
  حسن: "Hassan",
  حسين: "Hussein",
  عمر: "Omar",
  عثمان: "Othman",
  خالد: "Khaled",
  سعيد: "Saeed",
  سعد: "Saad",
  ابراهيم: "Ibrahim",
  اسماعيل: "Ismail",
  يوسف: "Youssef",
  يعقوب: "Yaqoub",
  موسي: "Musa",
  عيسي: "Issa",
  داود: "Dawood",
  سليمان: "Suleiman",
  زكريا: "Zakaria",
  يحيي: "Yahya",
  ادريس: "Idris",
  هارون: "Haroun",
  صالح: "Saleh",
  طارق: "Tariq",
  ياسر: "Yasser",
  زياد: "Ziad",
  وليد: "Walid",
  بلال: "Bilal",
  انس: "Anas",
  معاذ: "Muath",
  حمزه: "Hamza",
  اسامه: "Osama",
  رامي: "Rami",
  سامي: "Sami",
  نبيل: "Nabil",
  جمال: "Jamal",
  كمال: "Kamal",
  عادل: "Adel",
  فادي: "Fadi",
  ماهر: "Maher",
  باسم: "Basem",
  كريم: "Karim",
  رائد: "Raed",
  مروان: "Marwan",
  نادر: "Nader",
  هاني: "Hani",
  وسيم: "Wassim",
  ايمن: "Ayman",
  اياد: "Iyad",
  فراس: "Firas",
  غسان: "Ghassan",
  لؤي: "Louay",
  مازن: "Mazen",
  نزار: "Nizar",
  سمير: "Samir",
  منير: "Munir",
  بشار: "Bashar",
  تامر: "Tamer",
  رشيد: "Rashid",
  شادي: "Shadi",
  صابر: "Saber",
  عصام: "Issam",
  فؤاد: "Fouad",
  قاسم: "Qasem",
  ناصر: "Nasser",
  هشام: "Hisham",
  وائل: "Wael",
  مصطفي: "Mustafa",
  صفوان: "Safwan",
  تيسير: "Taysir",
  مهند: "Muhannad",
  عماد: "Imad",
  جواد: "Jawad",
  رضا: "Rida",
  سيف: "Saif",
  فيصل: "Faisal",
  نايف: "Nayef",
  ثامر: "Thamer",
  بدر: "Badr",
  راكان: "Rakan",
  عبدالله: "Abdullah",
  عبدالرحمن: "Abdulrahman",
  عبدالعزيز: "Abdulaziz",
  عبدالكريم: "Abdulkarim",

  // Female given names
  فاطمه: "Fatima",
  عائشه: "Aisha",
  خديجه: "Khadija",
  مريم: "Mariam",
  زينب: "Zainab",
  ساره: "Sara",
  نور: "Nour",
  هدي: "Huda",
  ليلي: "Layla",
  لينا: "Lina",
  رنا: "Rana",
  دانا: "Dana",
  ريم: "Reem",
  سلمي: "Salma",
  امل: "Amal",
  ايمان: "Iman",
  هناء: "Hanaa",
  سناء: "Sanaa",
  رانيا: "Rania",
  ياسمين: "Yasmin",
  نادية: "Nadia",
  ناديه: "Nadia",
  سميره: "Samira",
  مني: "Mona",
  هاله: "Hala",
  وفاء: "Wafaa",
  اسماء: "Asmaa",
  جميله: "Jamila",
  حنان: "Hanan",
  دعاء: "Duaa",
  رغد: "Raghad",
  زهراء: "Zahraa",
  سحر: "Sahar",
  شيماء: "Shaimaa",
  صفاء: "Safaa",
  عبير: "Abeer",
  غاده: "Ghada",
  فرح: "Farah",
  لمي: "Lama",
  مها: "Maha",
  نسرين: "Nisreen",
  هبه: "Heba",
  بشري: "Bushra",
  ميساء: "Maysa",
  رهف: "Rahaf",
  جنا: "Jana",
  ملك: "Malak",
  رتاج: "Rataj",
  الين: "Aline",
  تالا: "Tala",
  سديم: "Sudeem",
  شذي: "Shatha",
  وعد: "Waad",
  اروي: "Arwa",
  بيان: "Bayan",

  // Family names
  الحسن: "Al-Hassan",
  الحسيني: "Al-Husseini",
  الخطيب: "Al-Khatib",
  العلي: "Al-Ali",
  الاحمد: "Al-Ahmad",
  الرشيد: "Al-Rashid",
  السيد: "Al-Sayed",
  الشامي: "Al-Shami",
  الصالح: "Al-Saleh",
  العمري: "Al-Omari",
  الغامدي: "Al-Ghamdi",
  الفارسي: "Al-Farsi",
  القاسم: "Al-Qasem",
  الكردي: "Al-Kurdi",
  المصري: "Al-Masri",
  الناصر: "Al-Nasser",
  الهاشمي: "Al-Hashemi",
  حداد: "Haddad",
  خوري: "Khoury",
  درويش: "Darwish",
  زيدان: "Zeidan",
  سلامه: "Salameh",
  شاهين: "Shaheen",
  صباغ: "Sabbagh",
  طه: "Taha",
  عزيز: "Aziz",
  فارس: "Fares",
  كنعان: "Kanaan",
  مراد: "Murad",
  نجار: "Najjar",
  هلال: "Hilal",
  ياسين: "Yassin",
  بركات: "Barakat",
  جابر: "Jaber",
  حمدان: "Hamdan",
  خليل: "Khalil",
  رمضان: "Ramadan",
  زيتون: "Zeitoun",
  سليم: "Salim",
  شحاده: "Shehadeh",
  صليبا: "Saliba",
  غانم: "Ghanem",
  فرحات: "Farhat",
};

const CONSONANTS: Record<string, string> = {
  ب: "b",
  ت: "t",
  ث: "th",
  ج: "j",
  ح: "h",
  خ: "kh",
  د: "d",
  ذ: "dh",
  ر: "r",
  ز: "z",
  س: "s",
  ش: "sh",
  ص: "s",
  ض: "d",
  ط: "t",
  ظ: "z",
  ع: "a",
  غ: "gh",
  ف: "f",
  ق: "q",
  ك: "k",
  ل: "l",
  م: "m",
  ن: "n",
  ه: "h",
  ة: "a",
  ا: "a",
  آ: "a",
  أ: "a",
  إ: "i",
  ء: "",
  ؤ: "u",
  ئ: "i",
  ى: "a",
  و: "w",
  ي: "y",
};

const VOWELS = new Set(["a", "e", "i", "o", "u"]);
const VOWEL_LETTERS = new Set(["ا", "آ", "أ", "إ", "ى", "ة"]);

function transliterateToken(token: string): string {
  const clean = token.replace(TASHKEEL, "");
  if (!clean) return "";

  const normalized = normalizeArabic(token);
  const known = NAME_TABLE[normalized];
  if (known) return known;

  let body = clean;
  let prefix = "";

  // The definite article is conventionally kept as a hyphenated "Al-" in names.
  if (body.length > 2 && body.startsWith("ال")) {
    prefix = "Al-";
    body = body.slice(2);
  }

  let out = "";
  const chars = [...body];

  const appendConsonant = (sound: string) => {
    // Arabic omits short vowels. A word that would otherwise open with a
    // consonant cluster gets the conventional helping "a" (bshra -> bashra).
    const hasVowel = [...out].some((c) => VOWELS.has(c));
    if (out && !hasVowel) out += "a";
    out += sound;
  };

  for (let i = 0; i < chars.length; i += 1) {
    const char = chars[i];

    if (char === "و" || char === "ي") {
      const isOpening = i === 0 && !prefix;
      const next = chars[i + 1];
      // Acts as a consonant when it opens the word or leads into a long vowel,
      // and as a long vowel otherwise.
      if (isOpening || (next && VOWEL_LETTERS.has(next))) {
        appendConsonant(char === "و" ? "w" : "y");
      } else {
        out += char === "و" ? "u" : "i";
      }
      continue;
    }

    const mapped = CONSONANTS[char];
    if (mapped === undefined) {
      // Latin characters or digits typed into an Arabic field pass through.
      out += /[\p{L}\p{N}]/u.test(char) ? char : "";
      continue;
    }
    if (VOWELS.has(mapped) || mapped === "") out += mapped;
    else appendConsonant(mapped);
  }

  // Collapse the repeated vowels that the letter-by-letter pass can produce.
  out = out.replace(/([aeiou])\1+/g, "$1");

  // A trailing "a" from alef or ta-marbuta is enough; drop a dangling "i"/"u".
  out = out.replace(/[iu]$/, (match, offset: number) =>
    offset > 1 && VOWELS.has(out[offset - 1]) ? "" : match,
  );

  const word = prefix + out;
  return word
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
    .join("-");
}

/** Transliterates a full Arabic name, preserving word order and spacing. */
export function transliterateArabic(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(transliterateToken)
    .filter(Boolean)
    .join(" ");
}

/** True when the text contains Arabic letters. */
export function hasArabic(input: string): boolean {
  return /[\u0600-\u06FF]/.test(input);
}

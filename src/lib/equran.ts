export type QariId = "01" | "02" | "03" | "04" | "05";

export const QARI_LIST: Array<{ id: QariId; name: string }> = [
  { id: "05", name: "Misyari Rasyid Al-Afasi" },
  { id: "03", name: "Abdurrahman as-Sudais" },
  { id: "01", name: "Abdullah Al-Juhany" },
  { id: "02", name: "Abdul Muhsin Al-Qasim" },
  { id: "04", name: "Ibrahim Al-Dossari" },
];

export interface SurahSummary {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  tempatTurun: "Mekah" | "Madinah" | string;
  arti: string;
  deskripsi: string;
  audioFull: Record<string, string>;
}

export interface AyatItem {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audio: Record<string, string>;
}

export interface SurahDetail extends SurahSummary {
  ayat: AyatItem[];
}

export interface JuzStart {
  juz: number;
  surahNomor: number;
  surahName: string;
  ayatNomor: number;
}

export const JUZ_STARTS: JuzStart[] = [
  { juz: 1, surahNomor: 1, surahName: "Al-Fatihah", ayatNomor: 1 },
  { juz: 2, surahNomor: 2, surahName: "Al-Baqarah", ayatNomor: 142 },
  { juz: 3, surahNomor: 2, surahName: "Al-Baqarah", ayatNomor: 253 },
  { juz: 4, surahNomor: 3, surahName: "Ali 'Imran", ayatNomor: 93 },
  { juz: 5, surahNomor: 4, surahName: "An-Nisa'", ayatNomor: 24 },
  { juz: 6, surahNomor: 4, surahName: "An-Nisa'", ayatNomor: 148 },
  { juz: 7, surahNomor: 5, surahName: "Al-Ma'idah", ayatNomor: 82 },
  { juz: 8, surahNomor: 6, surahName: "Al-An'am", ayatNomor: 111 },
  { juz: 9, surahNomor: 7, surahName: "Al-A'raf", ayatNomor: 88 },
  { juz: 10, surahNomor: 8, surahName: "Al-Anfal", ayatNomor: 41 },
  { juz: 11, surahNomor: 9, surahName: "At-Taubah", ayatNomor: 93 },
  { juz: 12, surahNomor: 11, surahName: "Hud", ayatNomor: 6 },
  { juz: 13, surahNomor: 12, surahName: "Yusuf", ayatNomor: 53 },
  { juz: 14, surahNomor: 15, surahName: "Al-Hijr", ayatNomor: 1 },
  { juz: 15, surahNomor: 17, surahName: "Al-Isra'", ayatNomor: 1 },
  { juz: 16, surahNomor: 18, surahName: "Al-Kahf", ayatNomor: 75 },
  { juz: 17, surahNomor: 21, surahName: "Al-Anbiya'", ayatNomor: 1 },
  { juz: 18, surahNomor: 23, surahName: "Al-Mu'minun", ayatNomor: 1 },
  { juz: 19, surahNomor: 25, surahName: "Al-Furqan", ayatNomor: 21 },
  { juz: 20, surahNomor: 27, surahName: "An-Naml", ayatNomor: 56 },
  { juz: 21, surahNomor: 29, surahName: "Al-'Ankabut", ayatNomor: 46 },
  { juz: 22, surahNomor: 33, surahName: "Al-Ahzab", ayatNomor: 31 },
  { juz: 23, surahNomor: 36, surahName: "Yasin", ayatNomor: 28 },
  { juz: 24, surahNomor: 39, surahName: "Az-Zumar", ayatNomor: 32 },
  { juz: 25, surahNomor: 41, surahName: "Fussilat", ayatNomor: 47 },
  { juz: 26, surahNomor: 46, surahName: "Al-Ahqaf", ayatNomor: 1 },
  { juz: 27, surahNomor: 51, surahName: "Az-Zariyat", ayatNomor: 31 },
  { juz: 28, surahNomor: 58, surahName: "Al-Mujadalah", ayatNomor: 1 },
  { juz: 29, surahNomor: 67, surahName: "Al-Mulk", ayatNomor: 1 },
  { juz: 30, surahNomor: 78, surahName: "An-Naba'", ayatNomor: 1 },
];

const BASE_URL = "https://equran.id/api/v2";
const LIST_CACHE_KEY = "tadabbur_surah_list_v1";
const DETAIL_CACHE_PREFIX = "tadabbur_surah_v1_";
const TAFSIR_CACHE_PREFIX = "tadabbur_tafsir_v1_";

let listCache: SurahSummary[] | null = null;
const detailCache = new Map<number, SurahDetail>();
const tafsirCache = new Map<number, Record<number, string>>();

const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

export function toArabicDigits(num: number): string {
  return String(Math.max(0, Math.floor(num)))
    .split("")
    .map((ch) => ARABIC_DIGITS[Number(ch)] ?? ch)
    .join("");
}

export function formatAyatShareText(surahName: string, ayat: AyatItem): string {
  return [
    ayat.teksArab,
    "",
    `"${ayat.teksIndonesia}"`,
    `— QS. ${surahName}: ${ayat.nomorAyat}`,
  ].join("\n");
}

export async function fetchSurahList(): Promise<SurahSummary[]> {
  if (listCache) return listCache;

  try {
    const raw = sessionStorage.getItem(LIST_CACHE_KEY);
    if (raw) {
      listCache = JSON.parse(raw) as SurahSummary[];
      return listCache;
    }
  } catch {
    // Ignore storage access errors
  }

  const res = await fetch(`${BASE_URL}/surat`);
  if (!res.ok) throw new Error("Gagal memuat daftar 114 Surah dari EQuran.id");

  const json = (await res.json()) as { data?: SurahSummary[] };
  const list = json.data ?? [];
  listCache = list;

  try {
    sessionStorage.setItem(LIST_CACHE_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota
  }
  return list;
}

export async function fetchSurahDetail(nomor: number): Promise<SurahDetail> {
  const cached = detailCache.get(nomor);
  if (cached) return cached;

  try {
    const raw = sessionStorage.getItem(DETAIL_CACHE_PREFIX + nomor);
    if (raw) {
      const parsed = JSON.parse(raw) as SurahDetail;
      detailCache.set(nomor, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage access errors
  }

  const res = await fetch(`${BASE_URL}/surat/${nomor}`);
  if (!res.ok) throw new Error(`Gagal memuat Surah ke-${nomor}`);

  const json = (await res.json()) as { data?: SurahDetail };
  if (!json.data) throw new Error("Data surah tidak tersedia");

  detailCache.set(nomor, json.data);
  try {
    sessionStorage.setItem(DETAIL_CACHE_PREFIX + nomor, JSON.stringify(json.data));
  } catch {
    // Ignore quota
  }
  return json.data;
}

export async function fetchSurahTafsir(nomor: number): Promise<Record<number, string>> {
  const cached = tafsirCache.get(nomor);
  if (cached) return cached;

  try {
    const raw = sessionStorage.getItem(TAFSIR_CACHE_PREFIX + nomor);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<number, string>;
      tafsirCache.set(nomor, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }

  const res = await fetch(`${BASE_URL}/tafsir/${nomor}`);
  if (!res.ok) throw new Error(`Gagal memuat tafsir Surah ke-${nomor}`);

  const json = (await res.json()) as {
    data?: { tafsir?: Array<{ ayat: number; teks: string }> };
  };

  const map: Record<number, string> = {};
  for (const entry of json.data?.tafsir ?? []) {
    map[entry.ayat] = entry.teks;
  }

  tafsirCache.set(nomor, map);
  try {
    sessionStorage.setItem(TAFSIR_CACHE_PREFIX + nomor, JSON.stringify(map));
  } catch {
    // Ignore quota
  }
  return map;
}

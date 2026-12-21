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

const BASE_URL = "https://equran.id/api/v2";
const LIST_CACHE_KEY = "tadabbur_surah_list_v1";
const DETAIL_CACHE_PREFIX = "tadabbur_surah_v1_";

let listCache: SurahSummary[] | null = null;
const detailCache = new Map<number, SurahDetail>();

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

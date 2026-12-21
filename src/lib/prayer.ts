export interface PrayerTimings {
  Imsak: string;
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

export interface PrayerSchedule {
  city: string;
  readableDate: string;
  hijriDate: string;
  timings: PrayerTimings;
}

export interface NextPrayerInfo {
  key: keyof PrayerTimings;
  label: string;
  timeStr: string;
  remainingSeconds: number;
}

export const INDONESIAN_CITIES = [
  "Jakarta",
  "Bandung",
  "Surabaya",
  "Yogyakarta",
  "Semarang",
  "Medan",
  "Makassar",
  "Palembang",
  "Malang",
  "Denpasar",
  "Depok",
  "Bekasi",
  "Tangerang",
  "Bogor",
  "Solo",
  "Padang",
  "Pekanbaru",
  "Banjarmasin",
  "Balikpapan",
  "Banda Aceh",
] as const;

export const FIVE_PRAYERS: Array<{ key: keyof PrayerTimings; label: string }> = [
  { key: "Fajr", label: "Subuh" },
  { key: "Dhuhr", label: "Dzuhur" },
  { key: "Asr", label: "Ashar" },
  { key: "Maghrib", label: "Maghrib" },
  { key: "Isha", label: "Isya" },
];

const PRAYER_CACHE_PREFIX = "tadabbur_prayer_v1_";

function cleanTime(raw: string): string {
  // AlAdhan may append "(WIB)" on some responses; keep HH:MM only
  const match = raw.match(/(\d{1,2}:\d{2})/);
  return match ? match[1] : raw;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

export function getNextPrayer(timings: PrayerTimings, now: Date = new Date()): NextPrayerInfo {
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  for (const p of FIVE_PRAYERS) {
    const timeStr = cleanTime(timings[p.key]);
    const [hh, mm] = timeStr.split(":").map(Number);
    const targetSec = hh * 3600 + mm * 60;
    if (targetSec > nowSec) {
      return {
        key: p.key,
        label: p.label,
        timeStr,
        remainingSeconds: targetSec - nowSec,
      };
    }
  }

  // Wrap around to tomorrow's Subuh
  const subuhStr = cleanTime(timings.Fajr);
  const [hh, mm] = subuhStr.split(":").map(Number);
  const tomorrowSubuhSec = 24 * 3600 + hh * 3600 + mm * 60;
  return {
    key: "Fajr",
    label: "Subuh",
    timeStr: subuhStr,
    remainingSeconds: tomorrowSubuhSec - nowSec,
  };
}

export async function fetchPrayerSchedule(city: string): Promise<PrayerSchedule> {
  const today = new Date();
  const dd = String(today.getDate()).padStart(2, "0");
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const yyyy = today.getFullYear();
  const dateParam = `${dd}-${mm}-${yyyy}`;
  const cacheKey = `${PRAYER_CACHE_PREFIX}${city.toLowerCase()}_${dateParam}`;

  try {
    const raw = sessionStorage.getItem(cacheKey);
    if (raw) return JSON.parse(raw) as PrayerSchedule;
  } catch {
    // Ignore storage error
  }

  const url = `https://api.aladhan.com/v1/timingsByCity/${dateParam}?city=${encodeURIComponent(
    city
  )}&country=Indonesia&method=20`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gagal memuat jadwal sholat untuk ${city}`);

  const json = (await res.json()) as {
    data: {
      timings: PrayerTimings;
      date: {
        readable: string;
        hijri: { day: string; month: { en: string }; year: string };
      };
    };
  };

  const t = json.data.timings;
  const h = json.data.date.hijri;
  const schedule: PrayerSchedule = {
    city,
    readableDate: json.data.date.readable,
    hijriDate: `${h.day} ${h.month.en} ${h.year} H`,
    timings: {
      Imsak: cleanTime(t.Imsak),
      Fajr: cleanTime(t.Fajr),
      Sunrise: cleanTime(t.Sunrise),
      Dhuhr: cleanTime(t.Dhuhr),
      Asr: cleanTime(t.Asr),
      Maghrib: cleanTime(t.Maghrib),
      Isha: cleanTime(t.Isha),
    },
  };

  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(schedule));
  } catch {
    // Ignore quota
  }
  return schedule;
}

export async function fetchPrayerScheduleByCoords(
  latitude: number,
  longitude: number
): Promise<PrayerSchedule> {
  const today = new Date();
  const dd = String(today.getDate()).padStart(2, "0");
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const yyyy = today.getFullYear();
  const dateParam = `${dd}-${mm}-${yyyy}`;
  const latFixed = latitude.toFixed(2);
  const lngFixed = longitude.toFixed(2);
  const cacheKey = `${PRAYER_CACHE_PREFIX}gps_${latFixed}_${lngFixed}_${dateParam}`;

  try {
    const raw = sessionStorage.getItem(cacheKey);
    if (raw) return JSON.parse(raw) as PrayerSchedule;
  } catch {
    // Ignore storage error
  }

  const url = `https://api.aladhan.com/v1/timings/${dateParam}?latitude=${encodeURIComponent(
    String(latitude)
  )}&longitude=${encodeURIComponent(String(longitude))}&method=20`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("Gagal memuat jadwal sholat berdasarkan lokasi GPS");

  const json = (await res.json()) as {
    data: {
      timings: PrayerTimings;
      date: {
        readable: string;
        hijri: { day: string; month: { en: string }; year: string };
      };
    };
  };

  const t = json.data.timings;
  const h = json.data.date.hijri;
  const schedule: PrayerSchedule = {
    city: `Lokasi GPS (${latFixed}, ${lngFixed})`,
    readableDate: json.data.date.readable,
    hijriDate: `${h.day} ${h.month.en} ${h.year} H`,
    timings: {
      Imsak: cleanTime(t.Imsak),
      Fajr: cleanTime(t.Fajr),
      Sunrise: cleanTime(t.Sunrise),
      Dhuhr: cleanTime(t.Dhuhr),
      Asr: cleanTime(t.Asr),
      Maghrib: cleanTime(t.Maghrib),
      Isha: cleanTime(t.Isha),
    },
  };

  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(schedule));
  } catch {
    // Ignore quota
  }
  return schedule;
}

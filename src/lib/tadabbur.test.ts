import { describe, expect, it } from "vitest";
import { JUZ_STARTS, formatAyatShareText, toArabicDigits } from "./equran";
import { formatCountdown, getNextPrayer, type PrayerTimings } from "./prayer";

const SAMPLE_TIMINGS: PrayerTimings = {
  Imsak: "04:05",
  Fajr: "04:15",
  Sunrise: "05:35",
  Dhuhr: "11:50",
  Asr: "15:15",
  Maghrib: "18:05",
  Isha: "19:20",
};

describe("Tadabbur EQuran helpers", () => {
  it("converts verse numbers to Arabic-Indic digits", () => {
    expect(toArabicDigits(1)).toBe("١");
    expect(toArabicDigits(255)).toBe("٢٥٥");
    expect(toArabicDigits(114)).toBe("١١٤");
  });

  it("formats a clean shareable ayat text", () => {
    const out = formatAyatShareText("Al-Fatihah", {
      nomorAyat: 1,
      teksArab: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
      teksLatin: "Bismillah",
      teksIndonesia: "Dengan nama Allah Yang Maha Pengasih, Maha Penyayang.",
      audio: {},
    });
    expect(out).toContain("QS. Al-Fatihah: 1");
    expect(out).toContain("Dengan nama Allah");
  });

  it("contains all 30 Juz markers in valid sequential order", () => {
    expect(JUZ_STARTS).toHaveLength(30);
    expect(JUZ_STARTS[0]).toMatchObject({ juz: 1, surahNomor: 1, ayatNomor: 1 });
    expect(JUZ_STARTS[29]).toMatchObject({ juz: 30, surahNomor: 78, ayatNomor: 1 });
  });
});

describe("Tadabbur Kemenag prayer schedule helpers", () => {
  it("picks the correct upcoming prayer during the day", () => {
    const morning = new Date(2026, 11, 21, 10, 0, 0);
    const next = getNextPrayer(SAMPLE_TIMINGS, morning);
    expect(next.label).toBe("Dzuhur");
    expect(next.timeStr).toBe("11:50");
    expect(formatCountdown(next.remainingSeconds)).toBe("01:50:00");
  });

  it("wraps around cleanly to tomorrow Subuh after Isya", () => {
    const night = new Date(2026, 11, 21, 22, 15, 0);
    const next = getNextPrayer(SAMPLE_TIMINGS, night);
    expect(next.label).toBe("Subuh");
    expect(next.timeStr).toBe("04:15");
    expect(formatCountdown(next.remainingSeconds)).toBe("06:00:00");
  });
});

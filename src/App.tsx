import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sun,
  Volume2,
  X,
} from "lucide-react";
import {
  QARI_LIST,
  fetchSurahDetail,
  fetchSurahList,
  formatAyatShareText,
  toArabicDigits,
  type AyatItem,
  type QariId,
  type SurahDetail,
  type SurahSummary,
} from "./lib/equran";
import { fetchPrayerSchedule, type PrayerSchedule } from "./lib/prayer";
import { PrayerBar } from "./components/PrayerBar";

const CITY_KEY = "tadabbur_city_v1";
const THEME_KEY = "tadabbur_theme_v1";
const BOOKMARK_KEY = "tadabbur_last_read_v1";

interface LastReadBookmark {
  surahNomor: number;
  surahName: string;
  ayatNomor: number;
}

type ArabicSizeKey = "sm" | "md" | "lg" | "xl";

const ARABIC_SIZE_CLASSES: Record<ArabicSizeKey, string> = {
  sm: "text-2xl",
  md: "text-3xl",
  lg: "text-4xl",
  xl: "text-[42px]",
};

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === "dark";
    } catch {
      return false;
    }
  });

  const [city, setCity] = useState<string>(() => {
    try {
      return localStorage.getItem(CITY_KEY) || "Jakarta";
    } catch {
      return "Jakarta";
    }
  });
  const [prayerSchedule, setPrayerSchedule] = useState<PrayerSchedule | null>(null);
  const [loadingPrayer, setLoadingPrayer] = useState(true);

  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [query, setQuery] = useState("");
  const [revelationFilter, setRevelationFilter] = useState<"all" | "Mekah" | "Madinah">("all");

  const [activeSurah, setActiveSurah] = useState<SurahDetail | null>(null);
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [mobileReading, setMobileReading] = useState(false);

  const [qari, setQari] = useState<QariId>("05");
  const [arabicSize, setArabicSize] = useState<ArabicSizeKey>("md");
  const [showLatin, setShowLatin] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);

  const [lastRead, setLastRead] = useState<LastReadBookmark | null>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARK_KEY);
      return raw ? (JSON.parse(raw) as LastReadBookmark) : null;
    } catch {
      return null;
    }
  });

  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Sync night reading theme
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    try {
      localStorage.setItem(THEME_KEY, darkMode ? "dark" : "light");
    } catch {
      // Ignore storage error
    }
  }, [darkMode]);

  // Persist selected city & fetch Kemenag RI prayer times
  useEffect(() => {
    try {
      localStorage.setItem(CITY_KEY, city);
    } catch {
      // Ignore
    }
    let active = true;
    setLoadingPrayer(true);
    fetchPrayerSchedule(city)
      .then((sched) => {
        if (active) setPrayerSchedule(sched);
      })
      .catch(() => {
        // Keep previous schedule if offline
      })
      .finally(() => {
        if (active) setLoadingPrayer(false);
      });
    return () => {
      active = false;
    };
  }, [city]);

  // Fetch all 114 surahs
  useEffect(() => {
    let active = true;
    setLoadingList(true);
    setListError(null);
    fetchSurahList()
      .then((list) => {
        if (active) setSurahs(list);
      })
      .catch((err) => {
        if (active) setListError(err instanceof Error ? err.message : "Gagal memuat daftar Surah");
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTick]);

  // Preload Al-Fatihah (or last read surah) into the Desktop Mushaf Reader
  useEffect(() => {
    const initialNomor = lastRead?.surahNomor ?? 1;
    let active = true;
    fetchSurahDetail(initialNomor)
      .then((detail) => {
        if (active) setActiveSurah((prev) => prev ?? detail);
      })
      .catch(() => {
        // Ignore silent preload error
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Toast auto-dismiss
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  // Keyboard shortcut '/' focuses surah search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/") {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
          e.preventDefault();
          searchRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return surahs.filter((s) => {
      if (revelationFilter !== "all" && s.tempatTurun !== revelationFilter) return false;
      if (
        q &&
        !s.namaLatin.toLowerCase().includes(q) &&
        !s.arti.toLowerCase().includes(q) &&
        !String(s.nomor).includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [surahs, query, revelationFilter]);

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingKey(null);
  }

  async function openSurah(nomor: number, scrollToAyat?: number) {
    stopAudio();
    setLoadingSurah(true);
    setMobileReading(true);
    try {
      const detail = await fetchSurahDetail(nomor);
      setActiveSurah(detail);
      if (scrollToAyat) {
        setTimeout(() => {
          document.getElementById(`ayat-${scrollToAyat}`)?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }, 120);
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setToast(`Gagal memuat Surah ke-${nomor}.`);
    } finally {
      setLoadingSurah(false);
    }
  }

  function togglePlayAudio(key: string, url: string | undefined) {
    if (!url) {
      setToast("Audio untuk qari ini tidak tersedia.");
      return;
    }
    if (playingKey === key) {
      stopAudio();
      return;
    }
    stopAudio();
    const audio = new Audio(url);
    audioRef.current = audio;
    setPlayingKey(key);
    audio.onended = () => setPlayingKey(null);
    audio.onerror = () => {
      setPlayingKey(null);
      setToast("Gagal memutar audio murottal.");
    };
    audio.play().catch(() => {
      setPlayingKey(null);
      setToast("Browser memblokir audio otomatis.");
    });
  }

  function saveLastRead(surah: SurahDetail, ayatNomor: number) {
    const bm: LastReadBookmark = {
      surahNomor: surah.nomor,
      surahName: surah.namaLatin,
      ayatNomor,
    };
    setLastRead(bm);
    try {
      localStorage.setItem(BOOKMARK_KEY, JSON.stringify(bm));
    } catch {
      // Ignore quota
    }
    setToast(`Ditandai: QS. ${surah.namaLatin} ayat ${ayatNomor}.`);
  }

  async function copyAyat(surahName: string, ayat: AyatItem) {
    try {
      await navigator.clipboard.writeText(formatAyatShareText(surahName, ayat));
      setToast(`QS. ${surahName}:${ayat.nomorAyat} disalin.`);
    } catch {
      setToast("Gagal menyalin ayat.");
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
      {/* Calm Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--surface)]">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <button
            type="button"
            onClick={() => {
              setMobileReading(false);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <img src="/favicon.svg" alt="" className="h-8 w-8 rounded-xl" />
            <div>
              <span className="block text-base font-extrabold tracking-tight leading-none text-[var(--ink)] sm:text-lg">
                Tadabbur
              </span>
              <span className="hidden text-[11px] font-medium text-[var(--muted)] sm:block">
                Al-Qur&apos;an Digital &amp; Jadwal Sholat Kemenag RI
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {lastRead && (
              <button
                type="button"
                onClick={() => openSurah(lastRead.surahNomor, lastRead.ayatNomor)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--gold)]/40 bg-[var(--surface-2)] px-3 text-xs font-bold text-[var(--ink)] transition-colors hover:border-[var(--gold)]"
              >
                <BookMarked className="h-3.5 w-3.5 text-[var(--gold)]" />
                <span className="hidden sm:inline">Lanjut:</span>
                <span>
                  {lastRead.surahName} : {lastRead.ayatNomor}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink)]"
              aria-label={darkMode ? "Mode Terang" : "Mode Baca Malam"}
              title={darkMode ? "Mode Terang" : "Mode Baca Malam"}
            >
              {darkMode ? <Sun className="h-4 w-4 text-[var(--gold)]" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#142620] px-4 py-2.5 text-xs font-semibold text-[#FAF8F4] shadow-lg">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 space-y-5">
        {/* Kemenag RI Prayer Schedule & Live Countdown */}
        <PrayerBar
          city={city}
          onCityChange={setCity}
          schedule={prayerSchedule}
          loading={loadingPrayer}
        />

        {/* Responsive Split-View: 114 Surah List (Left) + Mushaf Reader (Right) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_1fr] lg:items-start">
          {/* LEFT: Surah Index (Hidden on mobile while reading a surah) */}
          <aside
            className={`${
              mobileReading ? "hidden lg:block" : "block"
            } rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3 lg:sticky lg:top-20`}
          >
            <h1 className="sr-only">Tadabbur — Daftar 114 Surah Al-Qur&apos;an</h1>
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--muted)]" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari surah atau arti (Yasin, Kahfi)..."
                className="min-h-10 w-full rounded-xl border border-[var(--line)] bg-[var(--surface-2)] py-2 pr-8 pl-9 text-xs font-medium text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute top-2.5 right-2.5 text-[var(--muted)]"
                  aria-label="Hapus pencarian"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-xs font-bold">
              {(["all", "Mekah", "Madinah"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setRevelationFilter(f)}
                  className={`min-h-8 rounded-lg border transition-colors ${
                    revelationFilter === f
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {f === "all" ? "Semua" : f === "Mekah" ? "Makkiyah" : "Madaniyah"}
                </button>
              ))}
            </div>

            {listError && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-800">
                <span>{listError}</span>
                <button
                  type="button"
                  onClick={() => setReloadTick((t) => t + 1)}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  Ulangi
                </button>
              </div>
            )}

            {loadingList ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-[var(--muted)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                Memuat 114 Surah...
              </div>
            ) : (
              <div className="space-y-1.5 lg:max-h-[calc(100vh-17rem)] lg:overflow-y-auto no-scrollbar">
                {filteredSurahs.map((s) => {
                  const isActive = activeSurah?.nomor === s.nomor;
                  return (
                    <button
                      key={s.nomor}
                      type="button"
                      onClick={() => openSurah(s.nomor)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                        isActive
                          ? "border-[var(--accent)] bg-[var(--surface-2)]"
                          : "border-transparent hover:border-[var(--line)] hover:bg-[var(--surface-2)]/60"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`font-mono-tech flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                            isActive
                              ? "bg-[var(--accent)] text-white"
                              : "bg-[var(--surface-2)] text-[var(--muted)]"
                          }`}
                        >
                          {s.nomor}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[var(--ink)]">
                            {s.namaLatin}
                          </p>
                          <p className="truncate text-[11px] text-[var(--muted)]">
                            {s.arti} · {s.jumlahAyat} ayat
                          </p>
                        </div>
                      </div>
                      <span className="font-arabic shrink-0 text-xl text-[var(--ink)]">
                        {s.nama}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* RIGHT: Mushaf Reader */}
          <section className={`${mobileReading ? "block" : "hidden lg:block"} min-w-0 space-y-4`}>
            {mobileReading && (
              <button
                type="button"
                onClick={() => setMobileReading(false)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-bold text-[var(--ink)] lg:hidden"
              >
                <ArrowLeft className="h-4 w-4" />
                Daftar 114 Surah
              </button>
            )}

            {loadingSurah ? (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-[var(--line)] bg-[var(--surface)] py-24 text-xs text-[var(--muted)]">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
                Memuat ayat-ayat Al-Qur&apos;an...
              </div>
            ) : !activeSurah ? (
              <div className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] p-16 text-center text-sm text-[var(--muted)]">
                <BookOpen className="mx-auto mb-3 h-7 w-7 opacity-40" />
                Pilih salah satu surah untuk mulai membaca.
              </div>
            ) : (
              <>
                {/* Surah Manuscript Header */}
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="font-mono-tech text-xs font-bold uppercase tracking-wider text-[var(--gold)]">
                        Surah ke-{activeSurah.nomor} · {activeSurah.tempatTurun} · {activeSurah.jumlahAyat} Ayat
                      </span>
                      <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--ink)]">
                        {activeSurah.namaLatin}
                      </h2>
                      <p className="text-xs font-medium text-[var(--muted)]">
                        &ldquo;{activeSurah.arti}&rdquo;
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-arabic text-3xl text-[var(--ink)] sm:text-4xl">
                        {activeSurah.nama}
                      </p>
                    </div>
                  </div>

                  {/* Reading & Audio Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--line)] pt-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          togglePlayAudio(
                            `full-${activeSurah.nomor}`,
                            activeSurah.audioFull[qari]
                          )
                        }
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-bold text-white transition-opacity active:scale-95 hover:opacity-90"
                      >
                        {playingKey === `full-${activeSurah.nomor}` ? (
                          <>
                            <Pause className="h-3.5 w-3.5" /> Jeda Murottal
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" /> Putar Full Surah
                          </>
                        )}
                      </button>

                      <select
                        value={qari}
                        onChange={(e) => {
                          stopAudio();
                          setQari(e.target.value as QariId);
                        }}
                        aria-label="Pilih Qari"
                        className="min-h-9 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-2.5 text-xs font-semibold text-[var(--ink)] focus:outline-none"
                      >
                        {QARI_LIST.map((q) => (
                          <option key={q.id} value={q.id} className="bg-[var(--surface)] text-[var(--ink)]">
                            {q.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      {/* Arabic Size */}
                      <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-0.5 font-mono-tech font-bold">
                        {(["sm", "md", "lg", "xl"] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setArabicSize(sz)}
                            className={`min-h-8 rounded-lg px-2 uppercase ${
                              arabicSize === sz
                                ? "bg-[var(--accent)] text-white"
                                : "text-[var(--muted)]"
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowLatin((v) => !v)}
                        className={`min-h-9 rounded-xl border px-2.5 font-semibold ${
                          showLatin
                            ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--ink)]"
                            : "border-[var(--line)] text-[var(--muted)]"
                        }`}
                      >
                        Latin
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowTranslation((v) => !v)}
                        className={`min-h-9 rounded-xl border px-2.5 font-semibold ${
                          showTranslation
                            ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--ink)]"
                            : "border-[var(--line)] text-[var(--muted)]"
                        }`}
                      >
                        Terjemah
                      </button>
                    </div>
                  </div>
                </div>

                {/* Basmalah Divider (except Al-Fatihah #1 and At-Taubah #9) */}
                {activeSurah.nomor !== 1 && activeSurah.nomor !== 9 && (
                  <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] py-4 text-center">
                    <p className="font-arabic text-3xl text-[var(--ink)]" dir="rtl">
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </p>
                  </div>
                )}

                {/* Ayat List */}
                <div className="space-y-3">
                  {activeSurah.ayat.map((ayat) => {
                    const ayatKey = `ayat-${activeSurah.nomor}-${ayat.nomorAyat}`;
                    const isPlaying = playingKey === ayatKey;
                    const isBookmarked =
                      lastRead?.surahNomor === activeSurah.nomor &&
                      lastRead?.ayatNomor === ayat.nomorAyat;

                    return (
                      <article
                        key={ayat.nomorAyat}
                        id={`ayat-${ayat.nomorAyat}`}
                        className={`rounded-2xl border p-5 transition-colors ${
                          isPlaying
                            ? "border-[var(--gold)] bg-[var(--surface-2)]"
                            : "border-[var(--line)] bg-[var(--surface)]"
                        }`}
                      >
                        {/* Ayat Top Action Strip */}
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-2)] px-2.5 py-1 text-xs font-bold text-[var(--ink)]">
                            {activeSurah.nomor}:{ayat.nomorAyat}
                          </span>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => togglePlayAudio(ayatKey, ayat.audio[qari])}
                              className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl transition-colors ${
                                isPlaying
                                  ? "bg-[var(--accent)] text-white"
                                  : "bg-[var(--surface-2)] text-[var(--ink)] hover:opacity-80"
                              }`}
                              aria-label={`Putar ayat ${ayat.nomorAyat}`}
                              title="Putar audio ayat"
                            >
                              {isPlaying ? (
                                <Pause className="h-4 w-4" />
                              ) : (
                                <Volume2 className="h-4 w-4" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => saveLastRead(activeSurah, ayat.nomorAyat)}
                              className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl transition-colors ${
                                isBookmarked
                                  ? "bg-[var(--gold)] text-white"
                                  : "bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--ink)]"
                              }`}
                              aria-label={`Tandai terakhir dibaca ayat ${ayat.nomorAyat}`}
                              title="Tandai terakhir dibaca"
                            >
                              <BookMarked className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => copyAyat(activeSurah.namaLatin, ayat)}
                              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--ink)]"
                              aria-label={`Salin ayat ${ayat.nomorAyat}`}
                              title="Salin Arab & Terjemahan"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {/* Arabic Verse */}
                        <p
                          dir="rtl"
                          className={`font-arabic text-right text-[var(--ink)] ${ARABIC_SIZE_CLASSES[arabicSize]}`}
                        >
                          {ayat.teksArab}{" "}
                          <span className="inline-block text-[var(--gold)]">
                            ۝{toArabicDigits(ayat.nomorAyat)}
                          </span>
                        </p>

                        {/* Latin Transliteration */}
                        {showLatin && (
                          <p className="mt-3 text-xs leading-relaxed font-medium text-[var(--accent)]">
                            {ayat.teksLatin}
                          </p>
                        )}

                        {/* Indonesian Translation (Kemenag RI) */}
                        {showTranslation && (
                          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                            {ayat.teksIndonesia}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>

                {/* Prev / Next Surah Footer */}
                <div className="flex items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    disabled={activeSurah.nomor <= 1}
                    onClick={() => openSurah(activeSurah.nomor - 1)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--ink)] disabled:opacity-35"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Surah Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={activeSurah.nomor >= 114}
                    onClick={() => openSurah(activeSurah.nomor + 1)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--ink)] disabled:opacity-35"
                  >
                    Surah Berikutnya
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

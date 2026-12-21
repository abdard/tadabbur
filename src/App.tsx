import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Heart,
  Loader2,
  Moon,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Search,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import {
  JUZ_STARTS,
  QARI_LIST,
  fetchSurahDetail,
  fetchSurahList,
  fetchSurahTafsir,
  formatAyatShareText,
  type AyatItem,
  type QariId,
  type SurahDetail,
  type SurahSummary,
} from "./lib/equran";
import {
  fetchPrayerSchedule,
  fetchPrayerScheduleByCoords,
  type PrayerSchedule,
} from "./lib/prayer";
import { downloadAyatShareCard } from "./lib/shareCard";
import { PrayerBar } from "./components/PrayerBar";
import { AyatCard } from "./components/AyatCard";
import { TasbihModal } from "./components/TasbihModal";

const CITY_KEY = "tadabbur_city_v1";
const THEME_KEY = "tadabbur_theme_v1";
const BOOKMARK_KEY = "tadabbur_last_read_v1";
const FAVORITES_KEY = "tadabbur_favorites_v1";

interface LastReadBookmark {
  surahNomor: number;
  surahName: string;
  ayatNomor: number;
}

interface FavoriteVerse {
  id: string; // `${surahNomor}:${ayatNomor}`
  surahNomor: number;
  surahName: string;
  ayatNomor: number;
  teksArab: string;
  teksIndonesia: string;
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
  const [detectingGps, setDetectingGps] = useState(false);

  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [sidebarMode, setSidebarMode] = useState<"surah" | "juz">("surah");
  const [query, setQuery] = useState("");
  const [revelationFilter, setRevelationFilter] = useState<"all" | "Mekah" | "Madinah">("all");

  const [activeSurah, setActiveSurah] = useState<SurahDetail | null>(null);
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [mobileReading, setMobileReading] = useState(false);

  const [qari, setQari] = useState<QariId>("05");
  const [autoNext, setAutoNext] = useState(true);
  const [arabicSize, setArabicSize] = useState<ArabicSizeKey>("md");
  const [showLatin, setShowLatin] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);

  const [openTafsirAyat, setOpenTafsirAyat] = useState<number | null>(null);
  const [tafsirMap, setTafsirMap] = useState<Record<number, string>>({});
  const [loadingTafsir, setLoadingTafsir] = useState(false);

  const [lastRead, setLastRead] = useState<LastReadBookmark | null>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARK_KEY);
      return raw ? (JSON.parse(raw) as LastReadBookmark) : null;
    } catch {
      return null;
    }
  });

  const [favorites, setFavorites] = useState<FavoriteVerse[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      return raw ? (JSON.parse(raw) as FavoriteVerse[]) : [];
    } catch {
      return [];
    }
  });
  const [showFavoritesModal, setShowFavoritesModal] = useState(false);
  const [showTasbihModal, setShowTasbihModal] = useState(false);

  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeSurahRef = useRef<SurahDetail | null>(null);
  activeSurahRef.current = activeSurah;
  const qariRef = useRef<QariId>(qari);
  qariRef.current = qari;
  const autoNextRef = useRef<boolean>(autoNext);
  autoNextRef.current = autoNext;
  const darkModeRef = useRef<boolean>(darkMode);
  darkModeRef.current = darkMode;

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

  // Persist favorites
  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore quota
    }
  }, [favorites]);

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
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Lock background scroll & Esc close on modals
  useEffect(() => {
    const anyModal = showFavoritesModal || showTasbihModal;
    if (!anyModal) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowFavoritesModal(false);
        setShowTasbihModal(false);
      }
    };
    window.addEventListener("keydown", onEsc);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onEsc);
    };
  }, [showFavoritesModal, showTasbihModal]);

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

  const favoriteIdSet = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingKey(null);
  }, []);

  function handleDetectGps() {
    if (!("geolocation" in navigator)) {
      setToast("Browser tidak mendukung deteksi lokasi GPS.");
      return;
    }
    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const sched = await fetchPrayerScheduleByCoords(
            pos.coords.latitude,
            pos.coords.longitude
          );
          setPrayerSchedule(sched);
          setToast("Jadwal sholat disesuaikan dengan lokasi GPS kamu.");
        } catch {
          setToast("Gagal mengambil jadwal sholat dari koordinat GPS.");
        } finally {
          setDetectingGps(false);
        }
      },
      () => {
        setDetectingGps(false);
        setToast("Izin lokasi GPS ditolak. Pilih kota secara manual.");
      },
      { timeout: 8000 }
    );
  }

  async function openSurah(nomor: number, scrollToAyat?: number) {
    stopAudio();
    setOpenTafsirAyat(null);
    setTafsirMap({});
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

  const playAyatByNumber = useCallback(
    (ayatNomor: number) => {
      const surah = activeSurahRef.current;
      if (!surah) return;
      const key = `ayat-${surah.nomor}-${ayatNomor}`;

      if (audioRef.current && playingKey === key) {
        stopAudio();
        return;
      }

      const targetAyat = surah.ayat.find((a) => a.nomorAyat === ayatNomor);
      const url = targetAyat?.audio[qariRef.current];
      if (!url) {
        setToast("Audio untuk qari ini tidak tersedia.");
        return;
      }

      stopAudio();
      const audio = new Audio(url);
      audioRef.current = audio;
      setPlayingKey(key);

      document.getElementById(`ayat-${ayatNomor}`)?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });

      audio.onended = () => {
        if (autoNextRef.current && ayatNomor < surah.jumlahAyat) {
          playAyatByNumber(ayatNomor + 1);
        } else {
          setPlayingKey(null);
        }
      };
      audio.onerror = () => {
        setPlayingKey(null);
        setToast("Gagal memutar audio murottal.");
      };
      audio.play().catch(() => {
        setPlayingKey(null);
        setToast("Browser memblokir audio otomatis.");
      });
    },
    [playingKey, stopAudio]
  );

  function togglePlayFullSurah() {
    if (!activeSurah) return;
    const key = `full-${activeSurah.nomor}`;
    if (playingKey === key) {
      stopAudio();
      return;
    }
    const url = activeSurah.audioFull[qari];
    if (!url) {
      setToast("Audio full surah tidak tersedia.");
      return;
    }
    stopAudio();
    const audio = new Audio(url);
    audioRef.current = audio;
    setPlayingKey(key);
    audio.onended = () => setPlayingKey(null);
    audio.onerror = () => {
      setPlayingKey(null);
      setToast("Gagal memutar murottal full surah.");
    };
    audio.play().catch(() => {
      setPlayingKey(null);
      setToast("Browser memblokir audio otomatis.");
    });
  }

  const handleToggleTafsir = useCallback(async (ayatNomor: number) => {
    const surah = activeSurahRef.current;
    if (!surah) return;
    setOpenTafsirAyat((prev) => (prev === ayatNomor ? null : ayatNomor));

    // Lazy-load tafsir once per surah
    setTafsirMap((prev) => {
      if (Object.keys(prev).length > 0) return prev;
      setLoadingTafsir(true);
      fetchSurahTafsir(surah.nomor)
        .then((map) => setTafsirMap(map))
        .catch(() => setToast("Gagal memuat Tafsir Kemenag RI."))
        .finally(() => setLoadingTafsir(false));
      return prev;
    });
  }, []);

  const handleBookmark = useCallback((ayatNomor: number) => {
    const surah = activeSurahRef.current;
    if (!surah) return;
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
    setToast(`Ditandai terakhir dibaca: QS. ${surah.namaLatin}:${ayatNomor}`);
  }, []);

  const handleToggleFavorite = useCallback((ayat: AyatItem) => {
    const surah = activeSurahRef.current;
    if (!surah) return;
    const id = `${surah.nomor}:${ayat.nomorAyat}`;
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === id);
      if (exists) {
        setToast(`QS. ${surah.namaLatin}:${ayat.nomorAyat} dihapus dari Favorit.`);
        return prev.filter((f) => f.id !== id);
      }
      setToast(`QS. ${surah.namaLatin}:${ayat.nomorAyat} disimpan ke Favorit.`);
      return [
        {
          id,
          surahNomor: surah.nomor,
          surahName: surah.namaLatin,
          ayatNomor: ayat.nomorAyat,
          teksArab: ayat.teksArab,
          teksIndonesia: ayat.teksIndonesia,
        },
        ...prev,
      ];
    });
  }, []);

  const handleCopyAyat = useCallback(async (ayat: AyatItem) => {
    const surah = activeSurahRef.current;
    if (!surah) return;
    try {
      await navigator.clipboard.writeText(formatAyatShareText(surah.namaLatin, ayat));
      setToast(`QS. ${surah.namaLatin}:${ayat.nomorAyat} disalin.`);
    } catch {
      setToast("Gagal menyalin ayat.");
    }
  }, []);

  const handleShareCard = useCallback(async (ayat: AyatItem) => {
    const surah = activeSurahRef.current;
    if (!surah) return;
    try {
      await downloadAyatShareCard(surah.namaLatin, ayat, darkModeRef.current);
      setToast(`Kartu PNG QS. ${surah.namaLatin}:${ayat.nomorAyat} diunduh!`);
    } catch {
      setToast("Gagal membuat kartu gambar ayat.");
    }
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
      {/* Calm Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--surface)]">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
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

          <div className="flex items-center gap-1.5 sm:gap-2">
            {lastRead && (
              <button
                type="button"
                onClick={() => openSurah(lastRead.surahNomor, lastRead.ayatNomor)}
                className="hidden min-h-9 items-center gap-1.5 rounded-xl border border-[var(--gold)]/40 bg-[var(--surface-2)] px-3 text-xs font-bold text-[var(--ink)] transition-colors hover:border-[var(--gold)] md:inline-flex"
              >
                <BookMarked className="h-3.5 w-3.5 text-[var(--gold)]" />
                <span>
                  Lanjut: {lastRead.surahName}:{lastRead.ayatNomor}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowTasbihModal(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-2.5 text-xs font-bold text-[var(--ink)] hover:border-[var(--accent)]"
              title="Buka Tasbih Digital"
            >
              <CircleDot className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="hidden sm:inline">Tasbih</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFavoritesModal(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-2.5 text-xs font-bold text-[var(--ink)] hover:border-rose-500"
              title="Ayat Favorit"
            >
              <Heart className="h-3.5 w-3.5 text-rose-500" />
              <span className="font-mono-tech">{favorites.length}</span>
            </button>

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
        {/* Kemenag RI Prayer Schedule + GPS + Live Countdown */}
        <PrayerBar
          city={city}
          onCityChange={setCity}
          onDetectGps={handleDetectGps}
          detectingGps={detectingGps}
          schedule={prayerSchedule}
          loading={loadingPrayer}
        />

        {/* Responsive Split-View: 114 Surah / 30 Juz (Left) + Mushaf Reader (Right) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_1fr] lg:items-start">
          {/* LEFT: Surah & 30 Juz Sidebar */}
          <aside
            className={`${
              mobileReading ? "hidden lg:block" : "block"
            } rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3 lg:sticky lg:top-20`}
          >
            <h1 className="sr-only">Tadabbur — Daftar 114 Surah &amp; 30 Juz Al-Qur&apos;an</h1>

            {/* Surah vs 30 Juz Mode Tabs */}
            <div className="grid grid-cols-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setSidebarMode("surah")}
                className={`min-h-8 rounded-lg transition-colors ${
                  sidebarMode === "surah"
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                114 Surah
              </button>
              <button
                type="button"
                onClick={() => setSidebarMode("juz")}
                className={`min-h-8 rounded-lg transition-colors ${
                  sidebarMode === "juz"
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                30 Juz (ODOJ)
              </button>
            </div>

            {sidebarMode === "juz" ? (
              <div className="grid grid-cols-2 gap-1.5 lg:max-h-[calc(100vh-15rem)] lg:overflow-y-auto no-scrollbar">
                {JUZ_STARTS.map((j) => (
                  <button
                    key={j.juz}
                    type="button"
                    onClick={() => openSurah(j.surahNomor, j.ayatNomor)}
                    className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/60 p-2.5 text-left transition-colors hover:border-[var(--accent)]"
                  >
                    <span className="font-mono-tech block text-xs font-bold text-[var(--gold)]">
                      Juz {j.juz}
                    </span>
                    <span className="block truncate text-xs font-bold text-[var(--ink)]">
                      {j.surahName}
                    </span>
                    <span className="font-mono-tech text-[10px] text-[var(--muted)]">
                      Mulai ayat {j.ayatNomor}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <>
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
                  <div className="space-y-1.5 lg:max-h-[calc(100vh-20rem)] lg:overflow-y-auto no-scrollbar">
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
              </>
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
                Daftar Surah &amp; Juz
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
                Pilih salah satu surah atau juz untuk mulai membaca.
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
                        onClick={togglePlayFullSurah}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-bold text-white transition-opacity active:scale-95 hover:opacity-90"
                      >
                        {playingKey === `full-${activeSurah.nomor}` ? (
                          <>
                            <Pause className="h-3.5 w-3.5" /> Jeda
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" /> Full Surah
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setAutoNext((v) => !v)}
                        className={`inline-flex min-h-9 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold ${
                          autoNext
                            ? "border-[var(--gold)] bg-[var(--surface-2)] text-[var(--ink)]"
                            : "border-[var(--line)] text-[var(--muted)]"
                        }`}
                        title="Otomatis lanjut ke ayat berikutnya saat murottal selesai"
                      >
                        <Repeat className="h-3.5 w-3.5 text-[var(--gold)]" />
                        Auto-Lanjut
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

                {/* Basmalah Divider */}
                {activeSurah.nomor !== 1 && activeSurah.nomor !== 9 && (
                  <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] py-4 text-center">
                    <p className="font-arabic text-3xl text-[var(--ink)]" dir="rtl">
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </p>
                  </div>
                )}

                {/* Memoized Ayat Cards (60fps even on 286-ayat Al-Baqarah) */}
                <div className="space-y-3">
                  {activeSurah.ayat.map((ayat) => {
                    const ayatKey = `ayat-${activeSurah.nomor}-${ayat.nomorAyat}`;
                    const favId = `${activeSurah.nomor}:${ayat.nomorAyat}`;
                    return (
                      <AyatCard
                        key={ayat.nomorAyat}
                        surahNomor={activeSurah.nomor}
                        surahName={activeSurah.namaLatin}
                        ayat={ayat}
                        arabicSizeClass={ARABIC_SIZE_CLASSES[arabicSize]}
                        showLatin={showLatin}
                        showTranslation={showTranslation}
                        isPlaying={playingKey === ayatKey}
                        isBookmarked={
                          lastRead?.surahNomor === activeSurah.nomor &&
                          lastRead?.ayatNomor === ayat.nomorAyat
                        }
                        isFavorite={favoriteIdSet.has(favId)}
                        tafsirOpen={openTafsirAyat === ayat.nomorAyat}
                        tafsirText={tafsirMap[ayat.nomorAyat]}
                        loadingTafsir={loadingTafsir && openTafsirAyat === ayat.nomorAyat}
                        onPlayToggle={playAyatByNumber}
                        onBookmark={handleBookmark}
                        onToggleFavorite={handleToggleFavorite}
                        onToggleTafsir={handleToggleTafsir}
                        onCopy={handleCopyAyat}
                        onShareImage={handleShareCard}
                      />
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

      {/* Favorite Verses Modal */}
      {showFavoritesModal && (
        <div
          onClick={() => setShowFavoritesModal(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] shadow-2xl space-y-4 sm:rounded-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold">Ayat Favorit ({favorites.length})</h2>
              <button
                type="button"
                onClick={() => setShowFavoritesModal(false)}
                className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--ink)]"
                aria-label="Tutup Favorit"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {favorites.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--line)] p-8 text-center text-xs text-[var(--muted)]">
                Belum ada ayat favorit. Tekan ikon hati pada ayat mana saja untuk menyimpannya di sini.
              </p>
            ) : (
              <div className="space-y-3">
                {favorites.map((fav) => (
                  <div
                    key={fav.id}
                    className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowFavoritesModal(false);
                          openSurah(fav.surahNomor, fav.ayatNomor);
                        }}
                        className="text-xs font-bold text-[var(--gold)] hover:underline"
                      >
                        QS. {fav.surahName} : {fav.ayatNomor}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFavorites((prev) => prev.filter((item) => item.id !== fav.id))
                        }
                        className="text-[var(--muted)] hover:text-rose-500"
                        aria-label={`Hapus favorit ${fav.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p dir="rtl" className="font-arabic text-right text-2xl text-[var(--ink)]">
                      {fav.teksArab}
                    </p>
                    <p className="text-xs leading-relaxed text-[var(--muted)]">
                      &ldquo;{fav.teksIndonesia}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Digital Tasbih Modal */}
      {showTasbihModal && <TasbihModal onClose={() => setShowTasbihModal(false)} />}
    </div>
  );
}

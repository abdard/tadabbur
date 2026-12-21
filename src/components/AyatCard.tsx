import { memo } from "react";
import {
  BookMarked,
  BookText,
  Copy,
  Heart,
  ImageDown,
  Loader2,
  Pause,
  Volume2,
} from "lucide-react";
import { toArabicDigits, type AyatItem } from "../lib/equran";

interface AyatCardProps {
  surahNomor: number;
  surahName: string;
  ayat: AyatItem;
  arabicSizeClass: string;
  showLatin: boolean;
  showTranslation: boolean;
  isPlaying: boolean;
  isBookmarked: boolean;
  isFavorite: boolean;
  tafsirOpen: boolean;
  tafsirText: string | undefined;
  loadingTafsir: boolean;
  onPlayToggle: (ayatNomor: number) => void;
  onBookmark: (ayatNomor: number) => void;
  onToggleFavorite: (ayat: AyatItem) => void;
  onToggleTafsir: (ayatNomor: number) => void;
  onCopy: (ayat: AyatItem) => void;
  onShareImage: (ayat: AyatItem) => void;
}

export const AyatCard = memo(function AyatCard({
  surahNomor,
  ayat,
  arabicSizeClass,
  showLatin,
  showTranslation,
  isPlaying,
  isBookmarked,
  isFavorite,
  tafsirOpen,
  tafsirText,
  loadingTafsir,
  onPlayToggle,
  onBookmark,
  onToggleFavorite,
  onToggleTafsir,
  onCopy,
  onShareImage,
}: AyatCardProps) {
  return (
    <article
      id={`ayat-${ayat.nomorAyat}`}
      style={{ contentVisibility: "auto", containIntrinsicSize: "220px" }}
      className={`rounded-2xl border p-5 transition-colors ${
        isPlaying
          ? "border-[var(--gold)] bg-[var(--surface-2)]"
          : "border-[var(--line)] bg-[var(--surface)]"
      }`}
    >
      {/* Ayat Top Action Strip */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-2)] px-2.5 py-1 text-xs font-bold text-[var(--ink)]">
          {surahNomor}:{ayat.nomorAyat}
        </span>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => onPlayToggle(ayat.nomorAyat)}
            className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl transition-colors ${
              isPlaying
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--surface-2)] text-[var(--ink)] hover:opacity-80"
            }`}
            aria-label={`Putar ayat ${ayat.nomorAyat}`}
            title="Putar audio ayat"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => onToggleTafsir(ayat.nomorAyat)}
            className={`inline-flex min-h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold transition-colors ${
              tafsirOpen
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
            title="Baca Tafsir Kemenag RI"
          >
            <BookText className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Tafsir</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(ayat)}
            className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl transition-colors ${
              isFavorite
                ? "bg-rose-600 text-white"
                : "bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
            aria-label={`Favoritkan ayat ${ayat.nomorAyat}`}
            title="Simpan ke Ayat Favorit"
          >
            <Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
          </button>

          <button
            type="button"
            onClick={() => onBookmark(ayat.nomorAyat)}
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
            onClick={() => onCopy(ayat)}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--ink)]"
            aria-label={`Salin ayat ${ayat.nomorAyat}`}
            title="Salin Arab & Terjemahan"
          >
            <Copy className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onShareImage(ayat)}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--ink)]"
            aria-label={`Unduh kartu gambar ayat ${ayat.nomorAyat}`}
            title="Unduh Kartu Ayat (PNG untuk WA/IG)"
          >
            <ImageDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Arabic Verse */}
      <p dir="rtl" className={`font-arabic text-right text-[var(--ink)] ${arabicSizeClass}`}>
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

      {/* On-Demand Kemenag RI Tafsir Panel */}
      {tafsirOpen && (
        <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-4 text-xs leading-relaxed text-[var(--ink)]">
          <p className="mb-1.5 font-bold uppercase tracking-wider text-[var(--gold)]">
            Tafsir Resmi Kemenag RI
          </p>
          {loadingTafsir ? (
            <div className="flex items-center gap-2 py-2 text-[var(--muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Memuat tafsir...
            </div>
          ) : tafsirText ? (
            <p className="whitespace-pre-line text-[var(--muted)]">{tafsirText}</p>
          ) : (
            <p className="text-[var(--muted)]">Tafsir untuk ayat ini belum tersedia.</p>
          )}
        </div>
      )}
    </article>
  );
});

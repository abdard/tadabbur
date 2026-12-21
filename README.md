# Tadabbur

Tadabbur is an ad-free digital Al-Qur'an reader and Indonesian Kemenag RI prayer time companion built with React, TypeScript, and Tailwind CSS, powered by [EQuran.id API v2](https://equran.id/apidev/v2) and [AlAdhan API](https://aladhan.com/prayer-times-api).

## Features

- **114 Complete Surahs**: Search by surah name, Indonesian meaning, or surah number (`/` shortcut), and filter by Makkiyah or Madaniyah.
- **Calm Mushaf Reading Experience**: Classical `Amiri` Arabic typography with adjustable font sizes (`S` / `M` / `L` / `XL`), optional Latin transliteration and Kemenag RI translation toggles (for pure mushaf/memorization mode), and a gentle Night Reading Mode.
- **Audio Murottal (5 Qaris)**: Play individual verses or a full surah from 5 renowned Qaris (*Misyari Rasyid Al-Afasi, Abdurrahman as-Sudais, Abdullah Al-Juhany, Abdul Muhsin Al-Qasim, Ibrahim Al-Dossari*).
- **Last-Read Bookmark & Shareable Verses**: Save your last read verse in `localStorage` to jump back immediately, and copy any verse (Arabic + Indonesian translation + reference) in one click.
- **Kemenag RI Prayer Schedule (`method=20`)**: Live countdown to the next prayer time, Hijri date display, and 20 major Indonesian cities saved locally.

## Tech stack

- React 19, Vite 6, TypeScript, Tailwind CSS v4, Lucide Icons, Vitest.

## Local setup

```bash
pnpm install
pnpm dev
```

## Verification

```bash
pnpm test
pnpm build
```

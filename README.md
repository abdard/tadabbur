# Tadabbur

Tadabbur is an ad-free digital Al-Qur'an reader and Indonesian Kemenag RI prayer time companion built with React, TypeScript, and Tailwind CSS, powered by [EQuran.id API v2](https://equran.id/apidev/v2) and [AlAdhan API](https://aladhan.com/prayer-times-api).

## Features

- **114 Complete Surahs & 30 Juz (ODOJ)**: Search by surah name, Indonesian meaning, or number (`/` shortcut), filter Makkiyah/Madaniyah, or jump straight to any of the 30 Juz.
- **Calm Mushaf Reading Experience**: Classical `Amiri` Arabic typography (`S / M / L / XL`), optional Latin & Kemenag RI translation toggles, on-demand **Tafsir Resmi Kemenag RI** per verse, memoized `AyatCard` with `content-visibility: auto`, and a gentle Night Reading Mode.
- **Auto-Next Audio Murottal (5 Qaris)**: Play individual verses with automatic progression & smooth auto-scroll (`Auto-Lanjut`) or full surah audio from 5 renowned Qaris.
- **Favorites, Last-Read Bookmark, PNG Share Cards & Digital Tasbih**: Save favorite verses, jump back to your last-read verse, export any verse as a clean `1080×1350` PNG card via pure HTML5 Canvas (ready for WhatsApp Status / IG Story), and use the built-in Digital Tasbih (`33 / 99 / Free`).
- **Kemenag RI Prayer Schedule (`method=20`) + GPS**: Live countdown to the next prayer time, Hijri date display, 20 major Indonesian cities, and one-tap browser GPS location support.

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

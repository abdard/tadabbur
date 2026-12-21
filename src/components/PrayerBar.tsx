import { useEffect, useState } from "react";
import { Clock, MapPin } from "lucide-react";
import {
  FIVE_PRAYERS,
  INDONESIAN_CITIES,
  formatCountdown,
  getNextPrayer,
  type PrayerSchedule,
} from "../lib/prayer";

interface PrayerBarProps {
  city: string;
  onCityChange: (city: string) => void;
  schedule: PrayerSchedule | null;
  loading: boolean;
}

export function PrayerBar({
  city,
  onCityChange,
  schedule,
  loading,
}: PrayerBarProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const nextPrayer = schedule ? getNextPrayer(schedule.timings, now) : null;

  return (
    <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-1.5">
            <MapPin className="h-3.5 w-3.5 text-[var(--gold)]" />
            <select
              value={city}
              onChange={(e) => onCityChange(e.target.value)}
              aria-label="Pilih kota jadwal sholat"
              className="bg-transparent text-xs font-bold text-[var(--ink)] focus:outline-none"
            >
              {INDONESIAN_CITIES.map((c) => (
                <option key={c} value={c} className="bg-[var(--surface)] text-[var(--ink)]">
                  {c}
                </option>
              ))}
            </select>
          </div>

          {schedule && (
            <span className="text-xs font-medium text-[var(--muted)]">
              {schedule.hijriDate} · {schedule.readableDate}
            </span>
          )}
        </div>

        {/* Live Countdown to Next Prayer */}
        {nextPrayer ? (
          <div className="inline-flex items-center gap-2 self-start rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs text-white sm:self-auto">
            <Clock className="h-3.5 w-3.5 text-[#D4A955]" />
            <span>
              Menuju <strong>{nextPrayer.label}</strong> ({nextPrayer.timeStr})
            </span>
            <span className="font-mono-tech rounded-md bg-black/25 px-2 py-0.5 font-bold text-[#FAF8F4]">
              -{formatCountdown(nextPrayer.remainingSeconds)}
            </span>
          </div>
        ) : loading ? (
          <span className="text-xs text-[var(--muted)]">Memuat jadwal sholat Kemenag RI...</span>
        ) : null}
      </div>

      {/* 5 Prayer Times Strip */}
      {schedule && (
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
          {FIVE_PRAYERS.map((p) => {
            const isNext = nextPrayer?.key === p.key;
            return (
              <div
                key={p.key}
                className={`rounded-xl border px-2 py-2 text-center transition-colors ${
                  isNext
                    ? "border-[var(--gold)] bg-[var(--surface-2)]"
                    : "border-[var(--line)] bg-transparent"
                }`}
              >
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider sm:text-[11px] ${
                    isNext ? "text-[var(--gold)]" : "text-[var(--muted)]"
                  }`}
                >
                  {p.label}
                </p>
                <p className="font-mono-tech mt-0.5 text-xs font-bold text-[var(--ink)] sm:text-sm">
                  {schedule.timings[p.key]}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

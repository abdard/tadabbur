import { useState } from "react";
import { RotateCcw, X } from "lucide-react";

interface TasbihModalProps {
  onClose: () => void;
}

const DZIKIR_PRESETS = [
  { label: "Subhanallah", arabic: "سُبْحَانَ اللَّهِ" },
  { label: "Alhamdulillah", arabic: "الْحَمْدُ لِلَّهِ" },
  { label: "Allahu Akbar", arabic: "اللَّهُ أَكْبَرُ" },
  { label: "Astaghfirullah", arabic: "أَسْتَغْفِرُ اللَّهَ" },
];

export function TasbihModal({ onClose }: TasbihModalProps) {
  const [count, setCount] = useState(0);
  const [target, setTarget] = useState<33 | 99 | 0>(33);
  const [dzikirIdx, setDzikirIdx] = useState(0);

  const currentDzikir = DZIKIR_PRESETS[dzikirIdx];
  const reachedTarget = target > 0 && count >= target;

  function handleTap() {
    setCount((c) => c + 1);
    if ("vibrate" in navigator) {
      navigator.vibrate(15);
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-t-3xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] shadow-2xl space-y-5 sm:rounded-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold">Tasbih Digital</h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--ink)]"
            aria-label="Tutup Tasbih"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Dzikir Selector */}
        <div className="grid grid-cols-2 gap-1.5 text-xs font-semibold">
          {DZIKIR_PRESETS.map((d, idx) => (
            <button
              key={d.label}
              type="button"
              onClick={() => {
                setDzikirIdx(idx);
                setCount(0);
              }}
              className={`min-h-9 rounded-xl border px-2.5 transition-colors ${
                dzikirIdx === idx
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink)]"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        {/* Target Switcher */}
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--muted)]">Target Hitungan:</span>
          <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-0.5 font-mono-tech font-bold">
            {([33, 99, 0] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTarget(t)}
                className={`min-h-8 rounded-lg px-2.5 ${
                  target === t ? "bg-[var(--accent)] text-white" : "text-[var(--muted)]"
                }`}
              >
                {t === 0 ? "Bebas" : t}
              </button>
            ))}
          </div>
        </div>

        {/* Big Ergonomic Thumb Tap Area */}
        <button
          type="button"
          onClick={handleTap}
          className={`flex w-full flex-col items-center justify-center rounded-2xl border-2 py-8 transition-transform active:scale-[0.98] ${
            reachedTarget
              ? "border-[var(--gold)] bg-[var(--surface-2)]"
              : "border-[var(--line)] bg-[var(--surface-2)]/70 hover:border-[var(--accent)]"
          }`}
        >
          <span className="font-arabic text-3xl text-[var(--ink)]">{currentDzikir.arabic}</span>
          <span className="font-mono-tech mt-3 text-5xl font-bold text-[var(--accent)]">
            {count}
          </span>
          <span className="mt-2 text-xs font-semibold text-[var(--muted)]">
            {reachedTarget
              ? `Alhamdulillah, target ${target} tercapai!`
              : target > 0
              ? `Ketuk di sini (${count}/${target})`
              : "Ketuk di sini untuk menghitung"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setCount(0)}
          className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] text-xs font-bold text-[var(--ink)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Hitungan
        </button>
      </div>
    </div>
  );
}

import type { MouseColor } from "@/game/storage";

const OPTIONS: Array<{ id: MouseColor; label: string; fur: string; muzzle: string; ear: string; test: string }> = [
  { id: "cream", label: "Crema", fur: "#f4dfc2", muzzle: "#fdf4e7", ear: "#eda395", test: "skin-cream" },
  { id: "gray", label: "Gris", fur: "#9ca2a8", muzzle: "#ded4c8", ear: "#bf8583", test: "skin-gray" },
  { id: "cocoa", label: "Cacao", fur: "#8d6042", muzzle: "#d7b995", ear: "#c5816d", test: "skin-cocoa" },
];

function Preview({ option }: { option: (typeof OPTIONS)[number] }) {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
      <circle cx="14" cy="13" r="8" fill={option.fur} stroke="#241a12" strokeWidth="1.8" />
      <circle cx="34" cy="13" r="8" fill={option.fur} stroke="#241a12" strokeWidth="1.8" />
      <circle cx="14" cy="13" r="4.4" fill={option.ear} />
      <circle cx="34" cy="13" r="4.4" fill={option.ear} />
      <path d="M10 21a16 16 0 0 1 28 0v5H10z" fill="#f4bd41" stroke="#241a12" strokeWidth="1.8" />
      <rect x="9" y="24" width="30" height="4.5" rx="2.2" fill="#df9e2c" stroke="#241a12" strokeWidth="1.4" />
      <ellipse cx="24" cy="33" rx="15" ry="10" fill={option.fur} stroke="#241a12" strokeWidth="1.8" />
      <ellipse cx="24" cy="36.5" rx="7.5" ry="5" fill={option.muzzle} />
      <circle cx="18" cy="32" r="2" fill="#1f1712" />
      <circle cx="30" cy="32" r="2" fill="#1f1712" />
      <ellipse cx="24" cy="35" rx="2.8" ry="2.2" fill="#db7775" />
      <path d="M18 37q-7 1-11-1M30 37q7 1 11-1M18 40q-7 3-11 1M30 40q7 3 11 1" stroke="#241a12" strokeWidth="1.1" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function MousePicker({
  value,
  onChange,
  portraits,
}: {
  value: MouseColor;
  onChange: (value: MouseColor) => void;
  portraits?: Partial<Record<MouseColor, string>> | null;
}) {
  return (
    <div role="group" aria-label="Bombero Momo" className="space-y-1.5">
      <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-soft/70">Bombero Momo</p>
      <div className="grid grid-cols-3 gap-2">
        {OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            data-testid={option.test}
            aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
            className={`group rounded-xl border-2 p-2 text-center transition-all ${value === option.id ? "border-fire bg-fire/12 shadow-[3px_3px_0_#972c19]" : "border-ink/15 bg-white/45 hover:border-ink/35"}`}
          >
            <span className="mx-auto block aspect-square w-14 overflow-hidden rounded-lg bg-gradient-to-b from-[#fbe7c8] to-[#e9cfa6] transition-transform group-active:scale-90">
              {portraits?.[option.id] ? (
                <img src={portraits[option.id]} alt={`Momo ${option.label.toLowerCase()}`} className="h-full w-full object-contain" draggable={false} />
              ) : (
                <Preview option={option} />
              )}
            </span>
            <span className="mt-1 block text-[10px] font-bold tracking-wide">{option.label}</span>
            {value === option.id && <span className="sr-only">Seleccionado</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

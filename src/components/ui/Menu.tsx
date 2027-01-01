import { usePeel } from "./peel";
import { useEffect, useLayoutEffect, useRef, type ComponentType, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import { CloseIcon } from "./Icons";

/**
 * Punteros pulsados ahora mismo. Los botones del juego actúan al tocar, así que
 * un menú puede abrirse con el dedo aún apoyado; al soltarlo, el navegador manda
 * ese clic al menú nuevo y elegiría lo que hubiera debajo.
 */
const pressed = new Set<number>();
if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", (event) => pressed.add(event.pointerId), true);
  // El clic llega justo después de pointerup: se olvida el dedo un poco más tarde.
  const release = (event: PointerEvent) => window.setTimeout(() => pressed.delete(event.pointerId), 60);
  window.addEventListener("pointerup", release, true);
  window.addEventListener("pointercancel", release, true);
}

type IconComponent = ComponentType<{ className?: string }>;

/** Escape cierra solo la ventana de encima, no la que la abrió. */
export function useEscape(active: boolean, close: () => void) {
  const run = useRef(close);
  run.current = close;
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      run.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [active]);
}

export function Modal({
  children,
  wide = false,
  label,
}: {
  children: ReactNode;
  wide?: boolean;
  label?: string;
}) {
  // Ignora el toque que ya estaba en curso al abrirse; el siguiente ya vale.
  const sheet = usePeel<HTMLDivElement>();
  const strayTouch = useRef<boolean | null>(null);
  if (strayTouch.current === null) strayTouch.current = pressed.size > 0;
  const blockStrayClick = (event: MouseEvent) => {
    if (!strayTouch.current || event.detail === 0) return;
    strayTouch.current = false;
    event.preventDefault();
    event.stopPropagation();
  };
  return (
    <div
      ref={sheet}
      className="modal-screen overlay-in"
      onPointerDownCapture={() => { strayTouch.current = false; }}
      onClickCapture={blockStrayClick}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cn(
          "modal-card card-rise paper scroll-thin", wide && "is-wide"
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function MenuHeader({ eyebrow, title, subtitle, icon: Icon, tone = "bg-ember", onClose, className }: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  icon?: IconComponent;
  tone?: string;
  onClose?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("menu-head", className)}>
      {Icon && <span className={cn("menu-head-icon", tone)}><Icon className="h-6 w-6" /></span>}
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="menu-eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {subtitle && <p className="menu-sub">{subtitle}</p>}
      </div>
      {onClose && <button type="button" onClick={onClose} className="menu-close" aria-label="Cerrar"><CloseIcon className="h-5 w-5" /></button>}
    </div>
  );
}

export function Tabs<T extends string>({ label, value, onChange, items }: {
  label: string; value: T; onChange: (value: T) => void; items: Array<{ id: T; label: string; icon?: IconComponent }>;
}) {
  const bar = useRef<HTMLDivElement>(null), shown = useRef(value);
  // La hoja nueva entra con suavidad; la barra de pestañas no se mueve.
  useLayoutEffect(() => {
    if (shown.current === value) return;
    shown.current = value;
    let from: Element | null = bar.current;
    while (from && !from.nextElementSibling && !from.matches(".modal-card")) from = from.parentElement;
    if (!from || from.matches(".modal-card") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (let leaf = from.nextElementSibling; leaf; leaf = leaf.nextElementSibling) leaf.animate([{ opacity: 0, translate: "0 8px" }, { opacity: 1, translate: "0 0" }], { duration: 200, easing: "ease-out" });
  }, [value]);
  return (
    <div ref={bar} className="tabs" role="tablist" aria-label={label}>
      {items.map((item) => (
        <button key={item.id} type="button" role="tab" aria-selected={value === item.id} onClick={() => onChange(item.id)}>{item.icon && <item.icon className="h-4 w-4" />}{item.label}</button>
      ))}
    </div>
  );
}

/** Elegir una opción entre pocas: igual en todas las ventanas. */
export function Choices<T extends string | number>({ label, value, options, onChange, columns }: {
  label: string; value: T | null; onChange: (value: T) => void; columns?: number;
  options: ReadonlyArray<{ id: T; label: string; hint?: string; /** Nombre completo, si el corto no basta. */ name?: string; disabled?: boolean }>;
}) {
  return (
    <div className="choices" role="group" aria-label={label} style={columns ? { display: "grid", gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}>
      {options.map((option) => (
        <button key={option.id} type="button" aria-pressed={value === option.id} aria-label={option.name} disabled={option.disabled} onClick={() => onChange(option.id)}>
          {option.label}{option.hint && <small>{option.hint}</small>}
        </button>
      ))}
    </div>
  );
}

export function MenuSection({
  title,
  icon: Icon,
  action,
  children,
  className,
  label = title,
}: {
  title: string;
  /** Nombre para lectores de pantalla, si no basta el título. */
  label?: string;
  icon?: IconComponent;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("set-group", className)} aria-label={label}>
      <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
        <h3 className="flex items-center gap-1.5 font-display text-[15px] font-extrabold">
          {Icon && <Icon className="h-3.5 w-3.5" />}
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function MenuAction({
  title,
  subtitle,
  icon: Icon,
  right,
  variant = "secondary",
  onClick,
  disabled,
  className,
  ariaPressed,
}: {
  title: string;
  subtitle?: string;
  icon?: IconComponent;
  right?: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  ariaPressed?: boolean;
}) {
  const styles =
    variant === "primary"
      ? "bg-fire text-cream"
      : variant === "danger"
        ? "bg-cream text-fire-deep"
        : "bg-cream text-ink";
  if (variant === "ghost") {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-pressed={ariaPressed}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left text-[13px] font-bold text-ink-soft/70 transition-colors hover:bg-ink/5 hover:text-fire-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fire/50 disabled:opacity-55",
          className
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
          <span className="min-w-0">
            <span className="block">{title}</span>
            {subtitle && <span className="block text-[12px] font-medium opacity-75">{subtitle}</span>}
          </span>
        </span>
        {right}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={ariaPressed}
      className={cn(
        "menu-action",
        styles,
        className
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        {Icon && <Icon className="h-4 w-4 shrink-0" />}
        <span className="min-w-0">
          <span className="block font-display font-bold leading-tight">{title}</span>
          {subtitle && <span className="mt-0.5 block text-[12px] font-medium leading-snug opacity-75">{subtitle}</span>}
        </span>
      </span>
      {right}
    </button>
  );
}

export function ToggleRow({
  title,
  subtitle,
  icon: Icon,
  checked,
  onChange,
  disabled,
  extra,
}: {
  title: string;
  subtitle?: string;
  icon?: IconComponent;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  extra?: ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-pressed={checked}
      onClick={onChange}
      disabled={disabled}
      className={cn(
        "flex w-full items-center justify-between gap-3 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-ink/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fire/50 disabled:cursor-not-allowed disabled:opacity-50",
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        {Icon && <Icon className="h-4 w-4 shrink-0 text-ink-soft" />}
        <span className="min-w-0">
          <span className="block font-display text-[14px] font-bold leading-tight">{title}</span>
          {subtitle && <span className="mt-0.5 block text-[12px] leading-snug text-ink-soft/65">{subtitle}</span>}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {extra}
        <span className={cn("toggle scale-[0.8]", checked && "on")} aria-hidden="true" />
      </span>
    </button>
  );
}

export function SliderRow({
  label,
  value,
  onChange,
  disabled,
  min = 0,
  max = 1,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  min?: number;
  max?: number;
}) {
  const percent = Math.round(value * 100);
  return (
    <label
      className={cn(
        "flex items-center gap-2.5 px-1.5 py-1.5 text-[12px]",
        disabled && "opacity-50"
      )}
    >
      <span className="w-16 shrink-0 font-semibold text-ink-soft/80">{label}</span>
      <input
        type="range"
        min={Math.round(min * 100)}
        max={Math.round(max * 100)}
        step="5"
        value={percent}
        disabled={disabled}
        aria-label={label}
        onChange={(event) => onChange(Number(event.target.value) / 100)}
        className="min-w-0 flex-1 cursor-pointer accent-[#4f6554] disabled:cursor-not-allowed"
      />
      <span className="tabular w-9 text-right font-semibold">{percent}%</span>
    </label>
  );
}

/** Tarjeta para ir a otra ventana: dibujo grande, nombre y una pista corta. */
export function NavCard({ title, note, icon: Icon, tone, onClick }: { title: string; note?: string; icon: IconComponent; tone: string; onClick: () => void }) {
  return (
    <button type="button" className="nav-card" onClick={onClick}>
      <span style={{ background: tone }}><Icon className="h-6 w-6" /></span>
      <b>{title}</b>{note && <small>{note}</small>}
    </button>
  );
}

export function StatGrid({
  items,
}: {
  items: Array<{ label: string; value: string; tone?: string }>;
}) {
  return (
    <div
      className="grid gap-1.5 rounded-2xl border border-ink/15 bg-white/45 p-1.5"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item) => (
        <div key={item.label} className="rounded-xl bg-cream/55 px-2 py-2 text-center">
          <p className="eyebrow !text-[11px] !opacity-55">{item.label}</p>
          <p
            className={cn(
              "tabular mt-1 font-display text-base font-extrabold leading-none md:text-lg",
              item.tone
            )}
          >
            {item.value}
          </p>
        </div>
      ))}
    </div>
  );
}

export function KeyHint({ keys, children }: { keys: string[]; children: ReactNode }) {
  return (
    <span className="flex items-center justify-end gap-1.5 text-[12px] font-medium text-ink-soft/55">
      {keys.map((key) => (
        <kbd key={key} className="rounded border border-ink/20 bg-cream px-1 py-0.5 font-mono text-[11px]">
          {key}
        </kbd>
      ))}
      {children}
    </span>
  );
}

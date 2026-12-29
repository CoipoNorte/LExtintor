import type { WeatherId } from "@/game/world/climate";

const CLOUD = "M7 17.500a3.700 3.700 0 0 1-.4-7.380 5.200 5.200 0 0 1 10-.92A3.900 3.900 0 0 1 17 17.500Z";
/** El cielo de ahora, en un dibujo: sol o luna, y encima lo que traiga. */
export function SkyIcon({ id, dark, className }: { id: WeatherId; dark: boolean; className?: string }) {
  const cloudy = !["despejado", "seco", "calor", "viento"].includes(id);
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8">
      {dark ? <path d="M15.500 3.500a7 7 0 1 0 5 9.500 6 6 0 0 1-5-9.500Z" fill="#f6e7a8" stroke="#b99a3a" /> : (
        <g transform={cloudy ? "translate(5 -3) scale(.8)" : undefined}>
          <circle cx="12" cy="12" r="4.400" fill={id === "calor" ? "#ff8a3c" : "#ffd24a"} stroke="#d08a1c" />
          <path d="M12 3.400v1.800M12 18.800v1.800M3.400 12h1.800M18.800 12h1.800M5.900 5.900l1.300 1.300M16.800 16.800l1.300 1.300M18.100 5.900l-1.300 1.300M7.200 16.800l-1.300 1.300" stroke="#d08a1c" />
        </g>
      )}
      {cloudy && id !== "neblina" && <path d={CLOUD} fill={id === "tormenta" ? "#8d94a6" : "#eef3f6"} stroke="#6f7c88" />}
      {(id === "lluvia" || id === "llovizna" || id === "húmedo") && <path d={id === "lluvia" ? "M8 19.500l-.8 2M12 19.500l-.8 2M16 19.500l-.8 2" : "M10 19.800l-.5 1.200M14.500 19.800l-.5 1.200"} stroke="#4b9cc4" />}
      {id === "tormenta" && <path d="M12.500 12.500 10 17h3l-1.500 4.500" stroke="#f2b52a" strokeWidth="2" />}
      {id === "neblina" && <path d="M4 13h13M7 16.500h13M4 20h11" stroke="#7d8d99" />}
      {id === "viento" && <path d="M3 17h11a2.400 2.400 0 1 1-2.200 3.400M3 13.500h15" stroke="#6f9cb4" />}
      {id === "seco" && <path d="M5 21l3-2.500 3 2.500 3-2.500 3 2.500" stroke="#b5793a" />}
    </svg>
  );
}

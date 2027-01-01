import { BUS_LINES, lineTo, type BusLine } from "@/game/sites/wayfinding";
import { useState } from "react";
import { unveiled } from "@/game/rules/journey";
import { has } from "@/game/rules/unlocks";
import { STATIONS } from "@/game/arcade/metro";
import type { ScenarioId } from "@/game/world/scenarios";
import { cn } from "@/utils/cn";
import { CloseIcon } from "../ui/Icons";
import { useEscape } from "../ui/Menu";

/** Plano general: el mar arriba, al oeste; la cordillera abajo, al este. Mismo orden que mapa-ciudad.png. */
interface Place { id: ScenarioId; name: string; x: number; y: number; color: string; about: string }
const PLACES: readonly Place[] = [
  { id: "playa", name: "Playa", x: 83, y: 20, color: "#2f8fae", about: "Sierra que llega al mar: caleta, faro y roqueríos. Se cuida la marea y a quien vive en ella." },
  { id: "represa", name: "Represa", x: 83, y: 40, color: "#5f8a3f", about: "Cajón del Puelche: lago, molinos y un prado que renace." },
  { id: "basural", name: "Basural", x: 17, y: 20, color: "#6b6a4f", about: "Río abajo de todos. Torres de basura, agua negra y gente que limpia igual." },
  { id: "gasolinera", name: "Gasolinera", x: 17, y: 40, color: "#d0342f", about: "Sierra de espinos y estero flaco. Surtidores, taller y minimarket. Ni una chispa cerca de la manguera." },
  { id: "centro", name: "Centro", x: 50, y: 40, color: "#5d5a78", about: "El Edificio X, la Compañía 19, la 33 y casi todas las tiendas." },
  { id: "servidores", name: "Centro de datos", x: 17, y: 66, color: "#4f7fae", about: "Sierra seca: los equipos se beben el agua. Pasillos fríos y cables calientes. Se ventila y se ordena." },
  { id: "laboratorio", name: "Laboratorio", x: 50, y: 64, color: "#6a55b8", about: "Prado abierto. Química, conejos libres y los errores de Nube Oscura en vitrina." },
  { id: "cocina", name: "Restaurante", x: 83, y: 61, color: "#c9473a", about: "Prado de pasto y buena agua. Aceite, hornos y buena mesa. Para el sartén, extintor K." },
  { id: "fundidora", name: "Fundidora", x: 83, y: 82, color: "#c25a3c", about: "Casi un desierto. Metal líquido: nunca agua. Traje completo y extintor D." },
  { id: "forest", name: "Forestal", x: 50, y: 92, color: "#4f8a45", about: "Campamento, senderos y práctica para incendios grandes." },
  { id: "reserva", name: "Reserva", x: 83, y: 104, color: "#2f7f5f", about: "Araucarias milenarias. Aquí se planta para dentro de mil años." },
];
const spot = (id: string) => PLACES.find((p) => p.id === id)!;
const RING = [...STATIONS, STATIONS[0]].map(({ id }) => { const { x, y } = spot(id); return `${x},${y}`; }).join(" ");
/** La Roja une la ciudad y el Laboratorio; la Azul sale del Centro a la costa, al cajón y a la Reserva. */
const BUSES: ReadonlyArray<{ line: BusLine; path: ReadonlyArray<readonly [number, number]> }> = [
  { line: "roja", path: [[17, 40], [48.6, 40], [48.6, 52], [17, 66]] }, { line: "roja", path: [[48.6, 52], [50, 64], [83, 82]] },
  { line: "azul", path: [[17, 20], [66, 20], [83, 20]] }, { line: "azul", path: [[50, 40], [66, 32], [66, 20]] }, { line: "azul", path: [[66, 32], [83, 40]] },
  { line: "azul", path: [[66, 32], [66, 104], [83, 104]] },
];

/** Cómo se llega de una zona a otra. */
export function wayTo(from: string | null, to: string): string {
  if (from === to) return "Estás aquí.";
  const line = from && lineTo(from as ScenarioId, to as ScenarioId);
  const a = STATIONS.findIndex((s) => s.id === from), b = STATIONS.findIndex((s) => s.id === to);
  if (a < 0 || b < 0) {
    if (line) return `Bus de la ${BUS_LINES[line].name}: sigue la flecha ${line} y te deja allí mismo.`;
    // Sin viaje directo: todo se cruza en el Centro.
    const ours = from && lineTo(from as ScenarioId, "centro"), theirs = lineTo("centro", to as ScenarioId);
    const first = a >= 0 ? "Metro" : ours ? BUS_LINES[ours].name : "Metro", then = b >= 0 ? "sigue en Metro" : theirs ? `toma la ${BUS_LINES[theirs].name}` : "sigue en Metro";
    return `${first} hasta el Centro y ahí ${then}.`;
  }
  const hops = (b - a + STATIONS.length) % STATIONS.length;
  return `Metro, ${hops} ${hops === 1 ? "estación" : "estaciones"}: sigue la flecha roja con la M.`;
}

/** El mar y la cordillera siguen a los lados: en pantallas anchas se repite el dibujo. */
const TILES = [-300, -200, -100, 0, 100, 200, 300];
export default function CityMap({ here, onClose }: { here: ScenarioId | null; onClose: () => void }) {
  useEscape(true, onClose);
  const [picked, setPicked] = useState<Place>(() => spot(here ?? "centro"));
  return (
    <div className="city-map overlay-in" role="dialog" aria-modal="true" aria-label="Mapa de la ciudad">
      <button type="button" className="map-round" aria-label="Volver al mapa de la zona" onClick={onClose}><CloseIcon className="h-5 w-5" /></button>
      <svg viewBox="0 0 100 122" role="group" aria-label="Zonas, Metro y bus">
        <rect x="-300" y="-300" width="700" height="309.500" fill="#6fbdd6" /><rect x="-300" y="9.400" width="700" height="3.200" fill="#f3dca2" /><rect y="12" width="100" height="110" fill="#cfe0ab" /><rect x="-300" y="117" width="700" height="300" fill="#9a958a" />
        {TILES.map((x) => <g key={x} transform={`translate(${x} 0)`}><path d="M0 0H100.1V9Q75 13 50 9T0 9Z" fill="#6fbdd6" /><path d="M0 9Q25 5 50 9T100.1 9V12Q75 16 50 12T0 12Z" fill="#f3dca2" /></g>)}
        <text x="36" y="6" className="is-sea">MAR · OESTE</text>
        {/* Los ríos nacen en la cordillera y bajan al mar. */}
        <path d="M30 122C22 100 30 86 6 78S10 40 9 12M95 122C99 100 92 84 96 66S90 34 93 12M46 122C40 110 66 106 60 78S40 60 32 52 29 26 30 11" fill="none" stroke="#6fbdd6" strokeWidth="1.8" strokeLinecap="round" />
        {TILES.map((x) => <g key={x} transform={`translate(${x} 0)`}><path d="M0 122V117L8 110L15 117L24 108L33 117L43 111L52 118L61 110L70 118L78 112L88 118L95 111L100.1 117V122Z" fill="#9a958a" /><path d="M8 110L11 113H5ZM24 108L27.5 111.500H20.500ZM61 110L64 113H58Z" fill="#fff" /></g>)}
        <text x="50" y="121" className="is-sea">CORDILLERA DE LOS ANDES · ESTE</text>
        <path d="M-300 45H50" stroke="#8d8a86" strokeWidth="3.2" /><path d="M-300 45H50" stroke="#f4e9c8" strokeWidth="0.35" strokeDasharray="1.6 1.2" />
        {has("bus") && BUSES.map(({ line, path }, i) => <polyline key={i} points={path.map((p) => p.join(",")).join(" ")} fill="none" stroke={BUS_LINES[line].color} strokeWidth="1.1" strokeDasharray="2.2 1.3" strokeLinejoin="round" />)}
        {has("metro") && <><polyline points={RING} fill="none" stroke="#fff9ec" strokeWidth="2.6" strokeLinejoin="round" /><polyline points={RING} fill="none" stroke="#c9473a" strokeWidth="1.6" strokeLinejoin="round" /></>}
        {PLACES.filter((p) => unveiled(p.id)).map((p) => {
          const metro = STATIONS.some((s) => s.id === p.id), on = picked.id === p.id;
          return (
            <g key={p.id} transform={`translate(${p.x} ${p.y})`} role="button" tabIndex={0} aria-label={p.name} aria-pressed={on} className={cn("city-spot", on && "is-on")}
              onClick={() => setPicked(p)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPicked(p); } }}>
              <rect x="-13" y="-7" width="26" height="16" fill="transparent" />
              <circle r={on ? 5 : 4.2} fill="#fff9ec" /><circle r={on ? 4.1 : 3.4} fill={p.color} />
              <text y="1.4" className="is-mark">{metro ? "M" : "B"}</text><text y="8.300">{p.name}</text>
              {p.id === here && <path className="city-here" d="M0 -5.5C-3.2 -9 -2.8 -12 0 -12S3.2 -9 0 -5.5Z" fill="#ffd24a" stroke="#3a2c21" strokeWidth="0.6" />}
            </g>
          );
        })}
      </svg>
      <section className="map-card" aria-live="polite"><b>{picked.name}</b><p>{picked.about}</p><p><strong>{wayTo(here, picked.id)}</strong></p></section>
    </div>
  );
}

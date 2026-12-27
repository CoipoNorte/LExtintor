import { useMemo, useState } from "react";
import { cn } from "@/utils/cn";
import type { HudState } from "@/game/engine";
import { ARCADE_NAMES, type ArcadeId } from "@/game/arcade";
import { formatScore } from "@/game/storage";
import { CATCHES, loadCatches } from "@/game/catch";
import { CoinBag } from "@/game/casino";
import { BIRD_KINDS, BUG_KINDS } from "@/game/fieldLines";
import { loadField } from "@/game/fieldSave";
import { STATUES } from "@/game/haloStatues";
import { BAG_ROOM } from "@/game/larder";
import { amount, findOffer, GOALS, medal, MEDALS, Purse, TOKEN_IDS, TOKENS } from "@/game/tokens";
import { loadTrail } from "@/game/trailSave";
import { bagItems } from "./GameHud";
import { AlbumIcon, BackpackIcon, CameraIcon, HaulIcon, PlayIcon, TokenIcon } from "./Icons";
import { MenuAction, MenuHeader, MenuSection, Modal, StatGrid, Tabs } from "./Menu";

type Pocket = "bag" | "tokens" | "album" | "marks";
const capital = (text: string) => text.replace(/^(la|las|los|el|una?|unas|unos) /, "").replace(/^./, (c) => c.toUpperCase());

/** Lo conseguido de una colección; lo que falta no se destripa. */
function Album({ title, found, total, hint }: { title: string; found: string[]; total: number; hint: string }) {
  return (
    <MenuSection title={title} action={<b className="set-name">{found.length} de {total}</b>}>
      <div className="bag-meter" aria-hidden="true"><i style={{ width: `${(found.length / total) * 100}%` }} /></div>
      <p className="set-note px-1">{found.length ? `${found.join(", ")}.` : hint}</p>
    </MenuSection>
  );
}

/** Mochila de los mapas especiales: bolsillo, emblemas, colecciones y marcas. */
export default function BackpackModal({ hud, onClose, onCamera, onAlbum }: { hud: HudState; onClose: () => void; onCamera: () => void; onAlbum: () => void }) {
  const [tab, setTab] = useState<Pocket>("bag");
  // Con la mochila abierta la partida no cambia nada de esto: se lee una vez.
  const saved = useMemo(() => ({ purse: Purse.load(), coins: CoinBag.load().left, trail: loadTrail(), field: loadField(), catches: loadCatches() }), []);
  const { purse, trail, field, catches } = saved;
  const items = bagItems(hud);
  const held = new Map(hud.tokens.map(({ id, count }) => [id, count]));
  const perks = [...purse.owned].map((id) => findOffer(id)).filter((offer) => !!offer);
  const room = purse.has("olla") ? BAG_ROOM + 2 : BAG_ROOM;
  const { scenario } = hud;
  return (
    <Modal label="Mochila">
      <MenuHeader icon={BackpackIcon} tone="bg-ember" eyebrow={scenario?.name} title="Mochila" onClose={onClose} />
      <div className="bag-tabs">
        <Tabs label="Bolsillos de la mochila" value={tab} onChange={setTab} items={[{ id: "bag", label: "Bolsillo" }, { id: "tokens", label: "Emblemas" }, { id: "album", label: "Colección" }, { id: "marks", label: "Marcas" }]} />
      </div>
      {tab === "bag" && (
        <div className="space-y-3">
          <div className="bag-camera">
            <MenuAction icon={CameraIcon} title="Cámara Polaroid" onClick={onCamera} />
            <MenuAction icon={AlbumIcon} title="Álbum de fotos" onClick={onAlbum} />
          </div>
          <StatGrid items={[
            { label: "Puntos", value: formatScore(scenario?.points ?? 0) },
            { label: "Oleadas", value: String(scenario?.wave ?? 0) },
            { label: "Calmados", value: String(scenario?.calmed ?? 0) },
          ]} />
          <MenuSection title="Lo que llevas" label="Bolsillo" action={<b className="set-name">{hud.bag.length} de {room}</b>}>
            {items.length > 0
              ? <ul className="bag-list">{items.map(({ kind, count, name }) => <li key={kind}><HaulIcon kind={kind} className="h-7 w-7" />{capital(name)}{kind !== "apple" && count > 1 ? ` × ${count}` : ""}</li>)}</ul>
              : <p className="set-note px-1">Vacío. Cosecha, cocina o visita el viñedo para llenarlo.</p>}
            <p className="set-note px-1">Se deja en un mantel de pícnic.</p>
          </MenuSection>
          {scenario?.companion && <p className="px-1.5 text-[14px] font-bold">{scenario.companion} te acompaña.</p>}
        </div>
      )}
      {tab === "tokens" && (
        <div className="space-y-3">
          <ul className="bag-tokens" aria-label="Emblemas">
            {TOKEN_IDS.map((id) => { const count = held.get(id) ?? 0; const { from, how } = TOKENS[id]; return (
              <li key={id} className={cn(!count && "is-empty")}><TokenIcon id={id} className="h-9 w-9" /><div><b>{amount(id, count)}</b><small>{from}: {how.charAt(0).toLowerCase() + how.slice(1)}</small></div></li>
            ); })}
          </ul>
          <p className="set-note px-1">Se canjean hablando con quien los da.</p>
          <MenuSection title="Canjeado">
            {perks.length > 0
              ? <ul className="bag-list">{perks.map(({ id, token, label, kind }) => <li key={id}><TokenIcon id={token} className="h-6 w-6" />{label}{kind === "pin" && purse.pin === token ? " (puesta)" : ""}</li>)}</ul>
              : <p className="set-note px-1">Todavía nada. Hay insignias y ventajas que se quedan contigo.</p>}
          </MenuSection>
          <p className="flex items-center gap-2 px-1.5 text-[14px] font-bold"><span className="hud-coins"><i aria-hidden="true" /></span>{saved.coins} {saved.coins === 1 ? "moneda" : "monedas"}: sirven en las tiendas que no piden emblemas y en el casino</p>
        </div>
      )}
      {tab === "album" && (
        <div className="space-y-2">
          <MenuAction icon={AlbumIcon} title="Abrir el álbum de fotos" onClick={onAlbum} />
          <Album title="Aves fotografiadas" total={BIRD_KINDS.length} found={[...field.birds].map((i) => BIRD_KINDS[i].name)} hint="Pídele a Lola o a Anya salir a hacer fotos." />
          <Album title="Bichitos curados" total={BUG_KINDS.length} found={[...field.bugs].map((i) => BUG_KINDS[i].name)} hint="Caléndula necesita ayuda con los heridos." />
          <Album title="Libreta de pesca" total={CATCHES.length} found={CATCHES.filter((c) => catches.has(c.id)).map((c) => capital(c.name))} hint="Hay sitio para pescar junto al arroyo." />
          <Album title="Estatuillas del Halo" total={STATUES.length} found={[...trail.statues].map((i) => STATUES[i].name)} hint="Flora las busca en el sendero." />
        </div>
      )}
      {tab === "marks" && (
        <ul className="bag-marks" aria-label="Marcas">
          {Object.keys(GOALS).map((id) => { const best = trail.best[id]; const won = best === undefined ? 0 : medal(id, best); return (
            <li key={id}><span>{ARCADE_NAMES[id as ArcadeId]}</span><b className={`is-${won}`}>{won ? MEDALS[won] : best === undefined ? "Sin jugar" : "Sin medalla"}</b></li>
          ); })}
        </ul>
      )}
      <MenuAction variant="primary" icon={PlayIcon} title="Volver al juego" onClick={onClose} className="mt-3" />
    </Modal>
  );
}

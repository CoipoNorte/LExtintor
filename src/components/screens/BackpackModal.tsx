import { useMemo, useState } from "react";
import { cn } from "@/utils/cn";
import type { GameEngine, HudState } from "@/game/engine";
import { ARCADE_NAMES, type ArcadeId } from "@/game/arcade";
import { formatScore } from "@/game/save/storage";
import { CATCHES, loadCatches } from "@/game/rules/catch";
import { CoinBag } from "@/game/rules/casino";
import { BIRD_KINDS, BUG_KINDS } from "@/game/dialogue/fieldLines";
import { loadField } from "@/game/save/fieldSave";
import { FriendBook, FRIENDS, TALKS } from "@/game/rules/friends";
import { STATUES } from "@/game/furniture/haloStatues";
import { BAG_ROOM } from "@/game/rules/larder";
import { KIT, PIECES } from "@/game/rules/picnicKit";
import { findOffer, GOALS, medal, MEDALS, Purse, RANKS, TOKEN_IDS, TOKENS, trustText } from "@/game/rules/tokens";
import { loadTrail } from "@/game/save/trailSave";
import { GUIDES, learnt, type GuideId } from "@/game/sites/lessons";
import { bagItems } from "../hud/GameHud";
import { has, mayPlay } from "@/game/rules/unlocks";
import { AlbumIcon, BackpackIcon, CameraIcon, HaulIcon, PetIcon, PlayIcon, SparkIcon, TokenIcon, TrophyIcon } from "../ui/Icons";
import { MenuAction, MenuHeader, MenuSection, Modal, NavCard, Tabs } from "../ui/Menu";

type Pocket = "bag" | "tokens" | "album" | "marks";
const capital = (text: string) => text.replace(/^(la|las|los|el|una?|unas|unos) /, "").replace(/^./, (c) => c.toUpperCase());

/** Colección en tarjeta: cuánto falta, y lo conseguido como etiquetas. */
function Album({ title, found, total, hint, tone }: { title: string; found: string[]; total: number; hint: string; tone: string }) {
  const share = found.length / total;
  return (
    <section className="bag-card is-wide" aria-label={title}>
      <span className="bag-ring" style={{ background: `conic-gradient(${tone} ${share * 360}deg, rgb(58 44 33 / 0.12) 0)` }}><i>{Math.round(share * 100)}%</i></span>
      <div>
        <b>{title}</b><small>{found.length} de {total}</small>
        {found.length > 0 ? <p className="bag-chips">{found.map((name) => <span key={name}>{name}</span>)}</p> : <p>{hint}</p>}
      </div>
    </section>
  );
}

/** Lo encontrado: se usa o se guarda desde aquí. */
function Finds({ engine }: { engine: GameEngine | null }) {
  const [, redraw] = useState(0);
  if (!engine) return null;
  const { gadgets } = engine, { finds, battery } = gadgets, again = () => redraw((n) => n + 1);
  if (finds.scooter === "none" && finds.duck === "none" && finds.pet !== "broken" && !finds.kits) return null;
  const no = finds.scooter === "ready" && !gadgets.riding ? gadgets.refuses() : null;
  return (
    <MenuSection title="Tus cosas">
      <ul className="bag-list">
        {finds.scooter !== "none" && <li>Escúter eléctrico<small className="ml-2 opacity-75">{finds.scooter === "broken" ? "Roto: llévalo donde Chispita, en la Gasolinera" : no ?? (finds.endless ? "Sol y viento: sin límite" : `Batería: ${Math.ceil(battery.left)} s`)}</small>
          {finds.scooter === "ready" && <button type="button" className="pill ml-auto" disabled={!!no} onClick={() => { gadgets.toggle(); again(); }}>{gadgets.riding ? "Guardar" : "Subirse"}</button>}</li>}
        {finds.duck !== "none" && <li>Patito inflable<small className="ml-2 opacity-75">{finds.duck === "broken" ? "Pinchado: Flotador vende parches en el lago de la Represa" : "Al nadar se pone solo"}</small>
          {finds.duck === "ready" && <button type="button" className="pill ml-auto" aria-pressed={finds.worn} onClick={() => { gadgets.wear(); again(); }}>{finds.worn ? "Equipado" : "Equipar"}</button>}</li>}
        {finds.pet === "broken" && <li>MiPudu defectuoso<small className="ml-2 opacity-75">Batería hinchada: llévalo donde Clavija, en el Centro de datos</small></li>}
        {finds.kits > 0 && <li>Equipo de buceo<small className="ml-2 opacity-75">Nada a lo hondo, en mar o lago, y baja a mirar</small></li>}
      </ul>
    </MenuSection>
  );
}
/** Lo que se lleva por encargo, con su cuenta, y las piezas del pícnic para llevar. */
function MissionPocket({ engine }: { engine: GameEngine | null }) {
  const list = engine?.satchel.list() ?? [];
  return (
    <MenuSection title="De tus misiones" label="Objetos de misión">
      {list.length ? (
        <ul className="bag-quests">
          {list.map(({ id, name, note, have, need }) => (
            <li key={id} className={cn(need !== null && have >= need && "is-done")}>
              <div><b>{name}</b><small>{note}</small></div>
              <em aria-label={need === null ? `Llevas ${have}` : `${have} de ${need}`}>{need === null ? `× ${have}` : `${have}/${need}`}</em>
              {need !== null && <i aria-hidden="true"><span style={{ width: `${Math.min(1, have / need) * 100}%` }} /></i>}
            </li>
          ))}
        </ul>
      ) : <p className="set-note px-1">Nada por ahora. Al aceptar un encargo, aquí verás qué llevas y cuánto falta.</p>}
    </MenuSection>
  );
}
function PicnicPocket({ engine, onDone }: { engine: GameEngine | null; onDone: () => void }) {
  if (!engine) return null;
  const { kit } = engine.picnicKit, no = engine.picnicKit.refuses();
  return (
    <MenuSection title="Pícnic para armar" label="Piezas del pícnic" action={<b className="set-name">{kit.held.size} de {PIECES.length}</b>}>
      <ul className="bag-grid is-kit">
        {PIECES.map((id) => <li key={id} className={cn("bag-card", !kit.held.has(id) && "is-empty")}><HaulIcon kind={id} className="h-10 w-10" /><b>{KIT[id].name}</b><small>{kit.held.has(id) ? "La llevas" : "Por encontrar"}</small></li>)}
      </ul>
      <MenuAction title="Armar el pícnic aquí" subtitle={no ?? "Manta, comida y té, a tu lado"} disabled={!!no} onClick={() => { if (engine.picnicKit.lay()) onDone(); }} />
    </MenuSection>
  );
}
/** Mochila de los mapas especiales: bolsillo, emblemas, colecciones y marcas. */
export default function BackpackModal({ hud, engine, onClose, onCamera, onAlbum, onPet }: { hud: HudState; engine: GameEngine | null; onClose: () => void; onPet: () => void; onCamera: () => void; onAlbum: () => void }) {
  const [tab, setTab] = useState<Pocket>("bag");
  // Con la mochila abierta la partida no cambia nada de esto: se lee una vez.
  const saved = useMemo(() => ({ purse: Purse.load(), coins: CoinBag.load().left, trail: loadTrail(), field: loadField(), catches: loadCatches(), guides: [...learnt()] as GuideId[], friends: new FriendBook() }), []);
  const { purse, trail, field, catches } = saved;
  const items = bagItems(hud);
  const held = new Map(hud.tokens.map(({ id, count }) => [id, count]));
  const perks = [...purse.owned].map((id) => findOffer(id)).filter((offer) => !!offer);
  const room = purse.has("olla") ? BAG_ROOM + 2 : BAG_ROOM;
  const { scenario } = hud;
  const mine = TOKEN_IDS.filter((id) => (held.get(id) ?? 0) > 0);
  const marks = Object.keys(GOALS).map((id) => { const best = trail.best[id]; return { id, name: ARCADE_NAMES[id as ArcadeId], won: best === undefined ? 0 : medal(id, best), played: best !== undefined }; }).filter((m) => m.played || mayPlay(m.id) && has("coleccion"))
    .sort((a, b) => b.won - a.won || Number(b.played) - Number(a.played));
  return (
    <Modal wide label="Mochila">
      <MenuHeader icon={BackpackIcon} tone="bg-ember" eyebrow={scenario?.name} title="Mochila" onClose={onClose} />
      <ul className="bag-sum" aria-label="Resumen">
        <li><span className="hud-coins"><i aria-hidden="true" /></span><b>{saved.coins}</b><small>{saved.coins === 1 ? "moneda" : "monedas"}</small></li>
        <li><b>{formatScore(scenario?.points ?? 0)}</b><small>puntos</small></li>
        {has("oleadas") && <li><b>{scenario?.wave ?? 0}</b><small>oleadas</small></li>}
        {has("oleadas") && <li><b>{scenario?.calmed ?? 0}</b><small>calmados</small></li>}
      </ul>
      {(has("emblemas") || has("coleccion") || marks.length > 0) && <div className="bag-tabs">
        <Tabs label="Bolsillos de la mochila" value={tab} onChange={setTab} items={[{ id: "bag", label: "Bolsillo", icon: BackpackIcon }, ...(has("emblemas") ? [{ id: "tokens" as const, label: "Emblemas", icon: SparkIcon }] : []), ...(has("coleccion") ? [{ id: "album" as const, label: "Colección", icon: AlbumIcon }] : []), ...(marks.length ? [{ id: "marks" as const, label: "Marcas", icon: TrophyIcon }] : [])]} />
      </div>}
      {tab === "bag" && (
        <div className="space-y-3">
          <div className="nav-cards">
            {has("camara") && <NavCard title="Cámara Polaroid" note="Haz una foto" icon={CameraIcon} tone="#9fc2e0" onClick={onCamera} />}
            {engine?.pocketPet.ready && <NavCard title="MiPudu" note={engine.pocketPet.status()} icon={PetIcon} tone="#7cc6a6" onClick={onPet} />}
            {has("camara") && <NavCard title="Álbum de fotos" note="Tus recuerdos" icon={AlbumIcon} tone="#e9a0a8" onClick={onAlbum} />}
          </div>
          <MissionPocket engine={engine} />
          {has("picnic") && <PicnicPocket engine={engine} onDone={onClose} />}
          {has("hallazgos") && <Finds engine={engine} />}
          <MenuSection title="Comida del bolsillo" label="Bolsillo" action={<b className="set-name">{hud.bag.length} de {room}</b>}>
            <ul className="bag-grid">
              {items.map(({ kind, count, name }) => <li key={kind} className="bag-card"><HaulIcon kind={kind} className="h-12 w-12" /><b>{capital(name)}{kind !== "apple" && count > 1 && <span className="sr-only"> × {count}</span>}</b>{kind !== "apple" && count > 1 && <em aria-hidden="true">× {count}</em>}</li>)}
              {Array.from({ length: Math.max(0, room - hud.bag.length) }, (_, i) => <li key={i} className="bag-card is-free" aria-hidden="true" />)}
            </ul>
            <p className="set-note px-1">{items.length ? "Se deja en un mantel de pícnic." : "Vacío. Cosecha, cocina o visita el viñedo para llenarlo."}</p>
          </MenuSection>
          {scenario?.companion && <p className="px-1.5 text-[14px] font-bold">{scenario.companion} te acompaña.</p>}
        </div>
      )}
      {tab === "tokens" && (
        <div className="space-y-3">
          <ul className="bag-grid" aria-label="Emblemas">
            {mine.map((id) => { const count = held.get(id) ?? 0; const { one, from, how } = TOKENS[id], rank = purse.rank(id); return (
              <li key={id} className={cn("bag-card is-token", !rank && "is-empty")}><TokenIcon id={id} className="h-12 w-12" /><b>{rank ? RANKS[rank - 1].name : `Emblema de ${one}`}</b><small><strong>{from} · {trustText(count)}</strong>{how}</small></li>
            ); })}
          </ul>
          {!mine.length && <p className="set-note px-1">Todavía ninguno. Echa una mano a los vecinos: cuando alguien confíe en ti, aparecerá aquí.</p>}
          <p className="set-note px-1">Un vecino te da su emblema cuando confía en ti, y con él te abre su tienda o te enseña su oficio. No se gasta. Todo se paga con monedas.</p>
          <MenuSection title="Aprendido">
            {perks.length > 0
              ? <ul className="bag-list">{perks.map(({ id, token, label }) => <li key={id}><TokenIcon id={token} className="h-6 w-6" />{label}</li>)}</ul>
              : <p className="set-note px-1">Todavía nada. El segundo emblema de cada vecino enseña algo que se queda contigo.</p>}
          </MenuSection>
        </div>
      )}
      {tab === "album" && (
        <div className="space-y-2">
          <Album tone="#d9577a" title="Recuerdos de amistad" total={FRIENDS.length} found={saved.friends.keepsakes.map((f) => f.keepsake)} hint="Conversa con un vecino especial en tres días distintos y te regalará algo único." />
          <details className="bag-friends"><summary>¿A quién visitar?</summary><ul>{FRIENDS.map(({ name, where }) => <li key={name}><b>{name}</b><small>{where}</small><i aria-label={`${saved.friends.of(name)} de ${TALKS} charlas`}>{"♥".repeat(saved.friends.of(name))}{"♡".repeat(TALKS - saved.friends.of(name))}</i></li>)}</ul></details>
          <Album tone="#ed6a36" title="Guías de prevención" total={Object.keys(GUIDES).length} found={saved.guides.map((id) => GUIDES[id].title)} hint="La gente que pasea por cada mapa sabe qué hacer. Pregúntale." />
          <Album tone="#5fa3cf" title="Aves fotografiadas" total={BIRD_KINDS.length} found={[...field.birds].map((i) => BIRD_KINDS[i].name)} hint="Pídele a Lola o a Anya salir a hacer fotos." />
          <Album tone="#5f9a5a" title="Bichitos curados" total={BUG_KINDS.length} found={[...field.bugs].map((i) => BUG_KINDS[i].name)} hint="Caléndula necesita ayuda con los heridos." />
          <Album tone="#3f8f9a" title="Libreta de pesca" total={CATCHES.length} found={CATCHES.filter((c) => catches.has(c.id)).map((c) => capital(c.name))} hint="Hay sitio para pescar junto al arroyo." />
          <Album tone="#d99a24" title="Estatuillas del Halo" total={STATUES.length} found={[...trail.statues].map((i) => STATUES[i].name)} hint="Flora las busca en el sendero." />
          <MenuAction icon={AlbumIcon} title="Abrir el álbum de fotos" onClick={onAlbum} />
        </div>
      )}
      {tab === "marks" && (
        <ul className="bag-grid" aria-label="Marcas">
          {marks.map(({ id, name, won, played }) => <li key={id} className={cn("bag-card is-mark", !played && "is-empty")}><span className={`bag-medal is-${won}`}><TrophyIcon className="h-6 w-6" /></span><b>{name}</b><small>{won ? MEDALS[won] : played ? "Sin medalla" : "Sin jugar"}</small></li>)}
        </ul>
      )}
      <MenuAction variant="primary" icon={PlayIcon} title="Volver al juego" onClick={onClose} className="mt-3" />
    </Modal>
  );
}

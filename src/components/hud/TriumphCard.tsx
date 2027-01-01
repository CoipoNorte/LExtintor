import type { TriumphHud } from "@/game/engine";
import { useLinger } from "../ui/peel";

/** Celebración: qué se logró, qué dice quien lo encargó y lo que llega al bolsillo. */
export default function TriumphCard({ win, onSkip }: { win: TriumphHud; onSkip: () => void }) {
  const card = useLinger<HTMLButtonElement>();
  return (
    <button ref={card} type="button" className="triumph" onClick={onSkip} aria-live="polite" aria-label={`${win.title}. Cerrar aviso`}>
      <b>{win.title}</b>
      {win.say && <p>{win.who && <strong>{win.who}: </strong>}{win.say}</p>}
      {(win.places || win.coins || win.points || win.extra) && (
        <span className="triumph-chips">
          {win.places?.map((name) => <i key={name} className="is-place">{name}</i>)}
          {!!win.coins && <i className="is-coin">+{win.coins} {win.coins === 1 ? "moneda" : "monedas"}</i>}
          {!!win.points && <i className="is-points">+{win.points} puntos</i>}
          {win.extra?.map((text) => <i key={text}>{text}</i>)}
        </span>
      )}
    </button>
  );
}

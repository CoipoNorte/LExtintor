/**
 * Qué implica cada respuesta de un diálogo: un tipo, con su icono y su color,
 * igual en todo el juego. Así se elige de un vistazo, sin leer.
 */
export type OptionKind = "join" | "bye" | "chat" | "help" | "shop" | "buy" | "play" | "task" | "train" | "fire" | "gear" | "use" | "enter" | "rest" | "ok" | "back" | "close";

/** De lo que más importa a la salida: siempre en el mismo orden. */
const ORDER: readonly OptionKind[] = ["ok", "task", "fire", "use", "play", "enter", "rest", "shop", "buy", "train", "gear", "join", "chat", "help", "bye", "back", "close"];
export const OPTION_NAMES: Record<OptionKind, string> = {
  join: "Compañía", bye: "Despedida", chat: "Charla", help: "Consejo", shop: "Tienda", buy: "Compra", play: "Juego", task: "Encargo", train: "Mejora",
  fire: "Focos", gear: "Equipo", use: "Usar", enter: "Entrar", rest: "Descanso", ok: "Seguir", back: "Volver", close: "Salir",
};

/** Por identificador: manda la primera regla que encaja. */
const RULES: ReadonlyArray<readonly [RegExp, OptionKind]> = [
  [/^(close|wave-no|act-no|tower-down)$/, "close"],
  [/^nature-menu$/, "chat"],
  [/^photo-menu$/, "task"],
  [/-menu$|-back$/, "back"],
  [/^buddy-(play$|game:)/, "play"],
  [/^(mate-join|buddy-go|fox-help|act-guest)$/, "join"],
  [/^(mate-bye|buddy-bye|fox-bye|(flora|photo|bug)-stop)$/, "bye"],
  [/^eat:/, "buy"],
  [/^(shop:|deco:(shop|papers))/, "shop"],
  [/^(buy:|wine-buy|cabin:buy|deco:buy)/, "buy"],
  [/^(do:(play|race|terrarium|camp-(archery|gallery|race|paddles|birds|bees|arcade))|play:|land-play:|mate-play|farm-play|wine-catch|anya-duel|duel|act-derby)/, "play"],
  [/^(bombero-ext|ext:)/, "gear"],
  [/^(bombero-upgrade|brigada:gear|train:)/, "train"],
  [/^(wave|do:douse)/, "fire"],
  [/^(tent-enter|do:(door|way|camp-(tent|tower)))/, "enter"],
  [/^(camp-sleep|act-solo|do:camp-(sit|clouds|picnic))/, "rest"],
  [/^do:/, "use"],
  [/^pin:/, "gear"],
  [/^(intro:again|bug-tip|nature|flora-halo|how:|ranger-smoke)/, "help"],
  [/^(intro:next|wave-yes|story:(tower|forest))$/, "ok"],
  [/^story:look$/, "use"],
  [/^cabin:(take|put|turn|stow|win|arrange|more)/, "use"],
  [/^(care|proofs:(ask|give)|relic-clean|photo-(go|suit)|bug-(go|ask)|flora-(dig|garden|unlock|wood)|ranger-go|wine-help|tower-watch|lab:|cabin:)/, "task"],
];
export const optionKind = (id: string): OptionKind => RULES.find(([rule]) => rule.test(id))?.[1] ?? "chat";

/** Lo mismo se llama siempre igual, lo ofrezca quien lo ofrezca. */
const SAME: ReadonlyArray<readonly [RegExp, string]> = [
  [/^(mate-join|buddy-go|fox-help)$/, "Acompáñame"],
  [/^(mate-bye|buddy-bye|fox-bye)$/, "Despedir"],
  [/^((anya|bombero|inst|wild)-chat|fox-tip)$/, "Charlar"],
  [/^(mate|flora|ranger)-life$/, "¿Qué tal te va?"],
];
export function dressOptions<T extends { id: string; label: string }>(options: readonly T[]): Array<T & { kind: OptionKind }> {
  return options.map((o) => ({
    ...o, label: SAME.find(([rule]) => rule.test(o.id))?.[1] ?? o.label,
    // Si solo se puede seguir, seguir no es una salida: «¡Voy!» no lleva una equis.
    kind: options.length === 1 && optionKind(o.id) === "close" ? "ok" as const : optionKind(o.id),
  })).sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
}

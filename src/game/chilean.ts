/**
 * Habla chilena. Dos cosas: frases propias que se mezclan con la charla de cada
 * quien, y un retoque suave que cambia palabras de otras tierras por las de acá.
 * Los garabatos van con cariño, solo entre grandes y nunca contra quien juega.
 */
/** Significado, para quien no es de aquí: sale en el cuaderno y en los avisos. */
export const MODISMOS: ReadonlyArray<readonly [word: string, means: string]> = [
  ["hueón", "este tipo; entre amigos, un cariño"], ["oe", "¡oye!"], ["sipo", "obviamente, sí"], ["nopo", "claro que no"], ["¡Somos el mejor país de Chile!", "estoy muy alegre"], ["pololos", "novios"], ["tonto", "poco listo"],
  ["cachai", "¿entiendes?"], ["al tiro", "ahora mismo"], ["bacán", "buenísimo"], ["fome", "aburrido"], ["la guata", "la barriga"], ["una luca", "mil pesos"],
];
/** Lo dice cualquiera de los grandes, en cualquier zona. */
export const CHILE_ADULT: readonly string[] = [
  "Oe, ¿viste al hueón que tiró la colilla? Con el pasto así de seco. Hay que ser tonto.",
  "¿Que si revisé el extintor? Sipo. Dos veces. Una por el manómetro y otra por mi mamá.",
  "¡Apagamos el foco antes del almuerzo! ¡Somos el mejor país de Chile!",
  "Esos dos son pololos desde el simulacro. Se conocieron en la salida de emergencia.",
  "Este hueón enchufó seis cosas en una regleta. Seis. Después pregunta por qué huele raro.",
  "Oe, oe, oe. Esa puerta es de emergencia, no es para dejar la bici. ¿Cachai?",
  "Tonto no es el que pregunta. Tonto es el que tira agua al aceite caliente.",
  "Ganamos el campeonato de mangueras. No había más equipos, pero ¡somos el mejor país de Chile!",
  "¿Reciclar? Sipo. Si hasta mi suegra separa las botellas. Y ella no separa a los pololos de mi hermana.",
  "Mi pololo dice que ronco. Yo digo que es un simulacro de sirena.",
  "Pasó un hueón corriendo con capucha. No lo seguí: anoté la hora y avisé. Así se hace.",
  "El agua está bajando, po. Cuando el río anda flaco, uno cierra la llave al tiro.",
  "¿Hace calor? Sipo. ¿Fogata? Nopo.",
  "Oe, si ves humo, no grabes: llama. El video no apaga nada.",
];
/** Los peques también son de acá, pero sin garabatos. */
export const CHILE_KID: readonly string[] = [
  "¡Oe! ¡Mira! ¡Una lagartija! ¡Somos el mejor país de Chile!", "¿Que si me lavé las manos? Sipo. Una.", "Mi hermana tiene pololo. Es fome, pero trae sopaipillas.", "La profe dice que el fuego no es para jugar. Sipo, si yo juego a apagarlo.", "Me caí. No lloré. Bueno, sipo, un poquito.",
];
const SWAPS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bnovios\b/g, "pololos"], [/\bnovias\b/g, "pololas"], [/\bnovio\b/g, "pololo"], [/\bnovia\b/g, "polola"], [/\btejado\b/g, "techo"], [/\bzumo\b/g, "jugo"], [/\bordenador\b/g, "computador"], [/\blas gafas\b/g, "los lentes"], [/\bunas gafas\b/g, "unos lentes"], [/\bgafas\b/g, "lentes"], [/\bos conozco\b/g, "los conozco"], [/\bvosotros\b/g, "ustedes"],
  [/¡Oye, oye\b/g, "¡Oe, oe"], [/¡Oye\b/g, "¡Oe"], [/\bSí, claro\b/g, "Sipo"], [/\bClaro que sí\b/g, "Sipo"], [/\bPor supuesto\b/g, "Sipo"], [/\bVale, vale\b/g, "Ya po, ya po"], [/\bVale([,.!])/g, "Ya po$1"], [/\bahora mismo\b/g, "al tiro"], [/\baburridísim[oa]\b/g, "más fome que chupar un clavo"],
];
/** Pone en chileno lo que dice alguien de la ciudad. Pasarlo dos veces no cambia nada. */
export const chilean = (text: string) => SWAPS.reduce((t, [from, to]) => t.replace(from, to), text);
/** Los garabatos y los asuntos de pareja, solo entre gente mayor que se conoce. */
const GROWN = /^(Don|Doña|Tío|Tía|Maestr[oa]|Capit[aá]na?|Señor|Contramaestre|Guinche|Neón|Turbina|Hugo|Ramón|Carmela|Lupe|Iris|Nickolai|Olmo|Parra|Corcho|Cazuela|Romero|Laurel|Rulo)(?![a-záéíóúñ])/;
const KIDS = /^(Pecas|Botón|Garbanzo|Lila|Trébol|Rayo)$/;
const CLEAN = CHILE_ADULT.filter((t) => !/hue[oó]n|tonto|suegra|polol/i.test(t));
/** Dos frases por persona, siempre las mismas para cada quien: así cada una tiene las suyas. */
export function chileanLines(name: string): string[] {
  const list = KIDS.test(name) ? CHILE_KID : GROWN.test(name) ? CHILE_ADULT : CLEAN; let h = 7; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = h % list.length, b = (a + 1 + (h >>> 8) % (list.length - 1)) % list.length; return [list[a], list[b]];
}

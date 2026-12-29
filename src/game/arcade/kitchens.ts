/**
 * La campaña de «¡Comedor lleno!»: qué se cocina, cómo, y las ocho cocinas.
 * Solo datos y reglas, sin dibujo: la pantalla y las pruebas leen de aquí.
 */
export type Food = "lettuce" | "tomato" | "meat" | "bread" | "avocado" | "sausage" | "empanada" | "sopaipilla" | "fish" | "potato" | "corn";
export type FoodState = "raw" | "cut" | "cooked" | "burnt";
export type Heat = "stove" | "oven" | "pot";
export type Tool = "board" | Heat;
/** Por dónde pasa cada alimento antes del plato, en orden. */
export const STEPS: Record<Food, readonly Tool[]> = {
  lettuce: ["board"], tomato: ["board"], avocado: ["board"], meat: ["stove"], bread: [], sausage: ["stove"],
  empanada: ["oven"], sopaipilla: ["stove"], fish: ["stove"], potato: ["board", "pot"], corn: ["pot"],
};
/** Segundos hasta estar hecho y hasta quemarse. La olla perdona: nunca se quema. */
export const HEAT: Record<Heat, { cook: number; burn: number }> = { stove: { cook: 7, burn: 13 }, oven: { cook: 9, burn: 17 }, pot: { cook: 8, burn: Infinity } };
export const isHeat = (kind: string): kind is Heat => kind in HEAT;

export interface Recipe { name: string; foods: Food[] }
const r = (name: string, ...foods: Food[]): Recipe => ({ name, foods });
const SALAD = r("Ensalada", "lettuce", "tomato"), LOMITO = r("Lomito", "bread", "meat"), FRESH = r("Lomito fresco", "bread", "meat", "lettuce"), FULL = r("Lomito completo", "bread", "meat", "lettuce", "tomato");
const PLAIN = r("Vienesa", "bread", "sausage"), PALTA = r("Completo con palta", "bread", "sausage", "avocado"), ITALIAN = r("Completo italiano", "bread", "sausage", "tomato", "avocado");
const EMPANADA = r("Empanada de pino", "empanada"), EMPANADA_SALAD = r("Empanada con ensalada", "empanada", "lettuce", "tomato"), EMPANADA_PEBRE = r("Empanada con pebre", "empanada", "tomato");
const SOPAIPILLA = r("Sopaipillas", "sopaipilla"), SOPAIPILLA_PEBRE = r("Sopaipillas con pebre", "sopaipilla", "tomato");
const FISH_SALAD = r("Reineta con ensalada", "fish", "lettuce", "tomato"), FISH_POTATO = r("Reineta con papas", "fish", "potato"), FISH_GREEN = r("Reineta con lechuga", "fish", "lettuce");
const SALCHIPAPA = r("Salchipapas", "sausage", "potato"), STUFFED = r("Papa con palta", "potato", "avocado");
const SOUP = r("Sopa de choclo", "potato", "corn"), STEW = r("Carne con papas", "meat", "potato"), CAZUELA = r("Cazuela", "meat", "potato", "corn");

export type Trick = "sway" | "waves" | "dark" | "belts" | "ice" | "island";
export type Scene = "comedor" | "carrito" | "horno" | "caleta" | "noche" | "fabrica" | "nieve" | "fonda";
export interface Kitchen {
  id: string;
  name: string;
  /** El truco, en dos o tres palabras. */
  gist: string;
  /** Lo que dice Bruno al entrar. */
  intro: string;
  scene: Scene;
  trick?: Trick;
  /** Platos contados: al volver sucios hay que lavarlos. */
  plates?: number;
  /** Las dos primeras son las que abren el turno. */
  recipes: readonly Recipe[];
  /** Cuánto vale aquí cada plato: las cocinas difíciles pagan más. */
  pay: number;
  plan: readonly string[];
}

/**
 * L lechuga, T tomate, C carne, N pan, A palta, V vienesa, M empanada, Z sopaipilla, F reineta, O papa, H choclo;
 * B tabla, S sartén, R horno, G olla, P platos, W ventanilla, Q lavaplatos, X basura, E extintor, K encimera;
 * . suelo, < y > cinta, espacio nada. En minúscula, el mesón que se mueve. Las tablas, siempre al fondo: ahí pica Tizón.
 */
export const KITCHENS: readonly Kitchen[] = [
  { id: "comedor", name: "El comedor", gist: "Para calentar", scene: "comedor", pay: 1, recipes: [SALAD, LOMITO, FRESH, FULL],
    intro: "¡Comedor lleno! Tizón pica; tú, todo lo demás. ¡Y no me quemes la carne!",
    plan: ["KLTBBSSEK", "K.......K", "C...K...P", "N...K...W", "K.......W", "KKKKXKKKK"] },
  { id: "carrito", name: "El carrito completero", gist: "Curvas cerradas", scene: "carrito", trick: "sway", pay: 1.1, recipes: [PLAIN, PALTA, ITALIAN],
    intro: "Vendemos en marcha. Cuando el carrito tome la curva, ¡afírmate y camina en contra!",
    plan: ["KTABBSSEK", "K.......K", "V..KKK..P", "N.......W", "KKKKXKKKK", "         "] },
  { id: "horno", name: "La amasandería", gist: "Pocos platos: a lavar", scene: "horno", plates: 3, pay: 1.25, recipes: [SOPAIPILLA, EMPANADA, SOPAIPILLA_PEBRE, EMPANADA_SALAD],
    intro: "Aquí solo hay tres platos. Vuelven sucios al lavaplatos: lávalos con el botón de cortar.",
    plan: ["KLTBBRREK", "K.......K", "M..KQK..P", "Z..KKK..W", "K.......K", "KKSSXKKKK"] },
  { id: "caleta", name: "La caleta", gist: "Olas y piso mojado", scene: "caleta", trick: "waves", pay: 1.5, recipes: [FISH_GREEN, FISH_POTATO, FISH_SALAD],
    intro: "Pescado fresco sobre el muelle. Cuando entra la ola te arrastra, y el piso queda resbaloso.",
    plan: ["KLKBBSSEK", "K.......K", "F.......P", "O..KKK..W", "T.......K", "KKKGGXKKK"] },
  { id: "noche", name: "Noche de apagón", gist: "Se corta la luz", scene: "noche", trick: "dark", pay: 1.2, recipes: [LOMITO, EMPANADA, FRESH, EMPANADA_SALAD, FULL],
    intro: "Se corta la luz a cada rato. Apréndete dónde está todo: a oscuras solo tienes tu linterna.",
    plan: ["KLTBBSSEK", "K.......K", "C..K.K..P", "N..K.K..W", "M.......K", "KKRRXKKKK"] },
  { id: "fabrica", name: "La cinta sin fin", gist: "Suelo que se mueve", scene: "fabrica", trick: "belts", pay: 1.25, recipes: [PLAIN, SALCHIPAPA, PALTA, STUFFED, ITALIAN],
    intro: "El suelo son cintas transportadoras. Aprovéchalas, y ojo: de repente cambian de sentido.",
    plan: ["KTABBSSEK", "K.......K", "V>>>>>>>P", "N<<<<<<<W", "O.......K", "KKGGXKKKK"] },
  { id: "nieve", name: "Refugio de cordillera", gist: "Piso de hielo", scene: "nieve", trick: "ice", pay: 1.65, recipes: [SOUP, STEW, CAZUELA],
    intro: "Se escarchó el piso: frena antes de llegar. La papa se corta y después va a la olla.",
    plan: ["KKOBBSSEK", "K.......K", "C...K...P", "H...K...W", "K.......K", "KKGGGXKKK"] },
  { id: "fonda", name: "La gran fonda", gist: "Mesón movedizo y loza", scene: "fonda", trick: "island", plates: 4, pay: 1.35, recipes: [EMPANADA, SOPAIPILLA, PLAIN, EMPANADA_PEBRE, SOPAIPILLA_PEBRE, PALTA, ITALIAN],
    intro: "Todo Chile vino a comer. El mesón del centro se corre solo y los platos se lavan. ¡Vamos que se puede!",
    plan: ["KTABBSSEK", "K.......K", "M..kqk..P", "V..kkk..W", "N.......K", "KKZRRXKKK"] },
];

/** Marcas de estrella: las mismas que las medallas del juego. */
export const STAR_MARKS = [50, 120, 210] as const;
export const starsOf = (score: number) => STAR_MARKS.filter((m) => score >= m).length;
export const starText = (n: number) => "★".repeat(n) + "☆".repeat(3 - n);
export const kitchenKey = (k: Kitchen) => `frenzy-${k.id}`;
type Best = Readonly<Record<string, number>>;
/** Mejor marca de una cocina. La primera hereda lo jugado antes de que hubiera campaña. */
export function bestOf(best: Best, i: number): number {
  const own = best[kitchenKey(KITCHENS[i])];
  const campaign = KITCHENS.some((k) => best[kitchenKey(k)] !== undefined);
  return own ?? (i === 0 && !campaign ? best.frenzy ?? 0 : 0);
}
/** Se abre con una estrella en la anterior. Lo ya ganado no se vuelve a cerrar. */
export const isOpen = (best: Best, i: number) => i === 0 || bestOf(best, i) > 0 || starsOf(bestOf(best, i - 1)) > 0;
export const totalStars = (best: Best) => KITCHENS.reduce((n, _, i) => n + starsOf(bestOf(best, i)), 0);

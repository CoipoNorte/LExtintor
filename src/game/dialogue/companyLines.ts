/** Lo que dice quien acepta acompañarte, juega contigo o vuelve a lo suyo. */
export const COMPANY = {
  go: ["¡Vamos! Tú marcas el paso y yo opino.", "Cierro un ratito y voy. Si preguntan, es trabajo de campo.", "¡Por fin! Llevo toda la mañana mirando la puerta."],
  play: ["¿A qué jugamos? Aviso que soy pésimo perdiendo y peor ganando.", "Elige tú. Yo pongo las patas.", "Juguemos. Acompañado se gana el doble de confianza, y el doble de risa."],
  none: "No conozco ningún juego, pero camino contigo encantado. Juega donde quieras, que yo te animo.",
  won: ["¡Lo vi todo! Lo voy a contar mejor de lo que fue.", "¡Qué equipo! Tú hiciste casi todo. Yo hice el casi.", "Eso lo cuento en la cena."],
  lost: ["Nadie vio nada. Yo tampoco.", "Estuvo cerca. Cerca de algo.", "¿Otra? Ya calenté las orejas."],
  bye: ["Buen paseo. Vuelvo a lo mío, que se me acumula.", "Me devuelvo. Si tardo, es que me distraje con una hoja.", "Gracias por sacarme a tomar aire. Lo necesitaba más que la planta."],
} as const;
/** A qué juegan los vecinos del campo. Los de cada local están en su carta. */
export const LAND_PLAYS: Readonly<Record<string, readonly string[]>> = {
  Corcho: ["pingpong"], Charco: ["water"], Remojo: ["water"], Cazuela: ["chop", "stack"], Laurel: ["chop"], Pimienta: ["stack"], Membrillo: ["skip"], Trébol: ["kite", "tennis"], Rayo: ["kite", "tennis"], Terrón: ["carrots"],
};
/** Al aprender un nivel de oficio. */
export const LEARNED = {
  calm: "Respira tú primero. Lo demás se contagia.", photo: "Más despacio. No, más. Ahí: ni la sombra se enteró.", garden: "El agua, a la raíz. Las hojas solo quieren que las mires.",
  relic: "Se cava con paciencia y se limpia con cariño. Al revés sale barro.", bag: "No es más grande: ahora sabes doblar.",
} as const;

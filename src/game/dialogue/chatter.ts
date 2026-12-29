import { chileanLines } from "./chilean";
import { LORE_TALK } from "./nubeLore";
import { VOICES_MORE } from "./voices";

/**
 * Más charla para todos: cotilleos, sustos, manías y confidencias. Se
 * intercala con lo que ya decía cada cual, esté en el mapa que esté.
 */
export const MORE_TALK: Record<string, string[]> = {
  // Líderes y cuerpo de bomberos del Forestal
  Nickolai: [
    "¿Has visto mi cabaña, arriba a la derecha, cruzando el arroyo? No está desordenada. Está… estratégicamente repartida.",
    "Felipito me trajo ayer un calcetín. ¡Mío! De hace dos inviernos. Es un halcón de Chicureo: no olvida NADA.",
    "Entre tú y yo: Felipito manda en casa. Yo solo pago el alquiler.",
    "¡Ja, ja! Le pedí a Felipito que ordenara la leña. La ordenó. En el tejado.",
    "Un halcón no dispara, no empuja, no grita… Bueno, gritar sí. ¡Y cómo grita!",
    "A veces pienso en el primer incendio que apagué. Luego Felipito me tira una piña y se me pasa.",
  ],
  Anya: [
    "¡El terrario está a la derecha, nada más entrar! Lo puse ahí para que nadie me diga que no lo encuentra.",
    "Shh… en voz baja: anoche le gané tres veces seguidas a los caracoles. Yo sola. Sin testigos.",
    "¿Sabes qué me da pena? Que las tazas nunca coincidan. ¿Y sabes qué me encanta? Que las tazas nunca coincidan.",
    "¡No me digas que Nickolai te habló de su orden «estratégico»! Ja, ja, ja. Yo vi esa cabaña. Estuve a punto de llamar a rescate.",
    "Alguien me deja margaritas en la ventana. No sé quién es. Bueno… creo que sí. No lo cuentes.",
  ],
  Olmo: ["Hoy la luz de la casona se encendió dos minutos antes. ¡Dos! No es que lo apunte. Lo apunto.", "¿Tú crees que las margaritas son mucho? ¿O poco? ¡Ay, no me contestes!", "Vi pasar a Felipito en picado. Ese halcón baja más rápido que mis excusas."],
  Sabina: ["Te cuento un secreto: Olmo ensaya cómo saludar. Desde aquí se le ve practicar con un pino.", "¡Mira al norte! ¿Ves esa sombra? Es Felipito persiguiendo su propia cola.", "A veces el silencio de aquí arriba suena a algo. Todavía no sé a qué…"],
  "Conejo Bombero": ["¡Alto! ¿Eso es humo? …No. Es la sopa de Cazuela. Casi lo mismo.", "De joven me daba miedo la oscuridad. Ahora me da miedo la oscuridad con enchufes.", "Soy el mejor plegando mangueras. Nadie más lo intenta, pero sigo siendo el mejor."],
  "Conejo Instructor": ["Simulacro sorpresa mañana a las cinco. Ay. Ya no es sorpresa. ¡No se lo digas a nadie!", "¿Preguntas? Me encantan las preguntas. Sobre todo las que sé contestar.", "Un alumno me preguntó si el fuego tiene frío. Llevo tres noches sin dormir."],
  Caléndula: ["¿Te duele algo? ¿No? ¿Seguro? ¿Y ahora? Perdona, es costumbre.", "Me encanta cuando alguien vuelve solo para decir que ya está bien. Me guardo todas esas visitas.", "¡Ay, qué susto! Creí que venías cojeando. Es que andas así. Precioso andar, ¿eh?"],
  Lola: ["¡Mira ahí! …No, ya se fue. Era un caracol. Bueno, no se fue: sigue ahí. Dale tiempo.", "¿Sabías que cada pájaro canta con acento de su valle? ¡Me parece increíble!", "Tengo un cuaderno para lo que veo y otro para lo que creo que vi. El segundo es mejor."],
  Flora: [
    "¿Has probado mi matcha? Se bate en zigzag, como quien dibuja una montaña muy nerviosa. ¡Ven, te enseño!",
    "Shh… Las flores duermen. Mentira: escuchan. Les encanta el cotilleo.",
    "¡Ay! ¡No pises ahí! …Ya está. Era una semilla. Ha dicho que te perdona.",
    "A veces hablo con una planta y me contesta otra. ¡Qué maleducadas! Me encantan.",
    "Me da pena arrancar las malas hierbas. Les digo que se van de viaje.",
  ],
  // Afueras
  Parra: ["¿Oyes «toc, toc, toc»? Es Corcho con el ping-pong. El vino madura mejor con ritmo, dice. ¡Yo maduro peor!", "Mi abuela decía: «La prisa hace vinagre». También decía: «Quita los codos». Tenía razón en todo."],
  Corcho: ["¡¿Una partida?! La mesa está puesta, la pelota está limpia y yo estoy… bueno, yo estoy.", "Treinta años jugando contra esa pared. La pared va ganando, pero la noto cansada.", "El secreto es la muñeca. Y no mirar a Parra cuando me mira así.", "Un buen vino y un buen saque se parecen: si los fuerzas, te salpican."],
  Cazuela: ["¿Quién ha tocado mi cucharón? ¡QUIÉN! …Ah. Lo tengo en la mano.", "Hoy hay sopa. Ayer hubo sopa. Mañana, ¡sorpresa!: sopa.", "Cuando un peque repite plato, el corazón me hace «plop», como el puchero."],
  Romero: ["Una olla te habla si la escuchas. Esta dice que subas el fuego. Esa otra… mejor no lo repito.", "¡Uy, casi se me pega! Eso habría sido un día triste para el guiso."],
  Laurel: ["Corto cebolla y lloro. No estoy triste. Bueno, ahora un poco, por contártelo.", "¿Te has fijado en que las zanahorias suenan a aplauso? ¡Chas, chas, chas! Gracias, gracias."],
  Pimienta: ["¡FUEGO! …En la hornilla. Tranquilo. ¡Pero qué cara has puesto! Ja, ja, ja.", "Más picante. Siempre más picante. Si no lloras, no es cena."],
  Terrón: ["Eustaquio, el espantapájaros, lleva semanas sin hablarme. Creo que es por el sombrero nuevo.", "¡Mira qué zanahoria! Casi me saca ella a mí."],
  Membrillo: ["Este árbol y yo nos entendemos. Él no dice nada y yo tampoco. ¡Qué conversaciones!", "Alguien se come mis ciruelas. Encontré una nota: «Ricas». ¡Encima con educación!"],
  Trébol: ["¡A que no me ganas! ¡A que no! ¡A que…! Espera, que respiro.", "El tenis es como el pilla-pilla, pero la que corre es la pelota. ¡Y yo! ¡Y Rayo! ¡Todos!"],
  Rayo: ["¡Saco, corro, golpeo, corro, gano, corro! ¿Lo has visto? ¿Quieres verlo otra vez?", "Trébol dice que hace trampa el viento. ¡El viento me lo dijo a mí primero!"],
  Pecas: ["¡Casi, casi, CASI le doy! Bueno, le di al suelo. ¡Pero justo en el centro del suelo!", "Shh… estoy apuntando. …¿Ya? ¿Dónde ha caído?"],
  Botón: ["Yo no miro la diana: la escucho. Hace «mmm» justo en medio.", "¡Uy! Esa flecha pensaba en otra cosa."],
  Garbanzo: ["Probé el sándwich gigante. ¿Con qué lo comparo? Con un abrazo. Con mostaza.", "Tengo hambre. No, espera… Sí. Sigo teniendo."],
  Lila: ["Las migas tienen familia, ¿sabes? Esta es la prima de aquella. ¡Mira qué se parecen!", "¡Doce migas! ¡Es mi récord! Trece si cuento la de tu manga."],
  Charco: ["¡Emboscada! …Vale, no. Pero ¿a que te has asustado? ¡Ja, ja!", "Un capitán nunca se rinde. Un capitán se seca y vuelve."],
  Remojo: ["Mi trinchera nueva tiene ventana. ¿Para qué? ¡Para presumir!", "Shh, en voz baja: hoy ganamos nosotros. Lo pone en mi plano."],
  // Campistas
  Miga: ["¿Has olido eso? ¡Es mi pan! ¡Corre, que se…! Falsa alarma. Le falta un rato.", "Me encanta amasar cuando estoy enfadada. Sale un pan buenísimo y un poco culpable."],
  Tomás: ["No me cuentes el final. ¡NO ME LO CUENTES! …¿Fue el jardinero?", "A veces pienso que el libro me lee a mí. Y que va por la mitad."],
  Nube: ["Mira esa nube de ahí. Es un barco. No, espera… ahora es Pepa enfadada.", "¿De qué color es el viento? Yo digo que hoy es verde clarito."],
  Pipo: ["¿Qué le dice un pino a otro? ¡Nos han plantado! Ja, ja, ja. ¡Ay, qué bueno!", "Shh… la zanahoria que falta la tengo yo. No se lo digas a Pepa. ¡Jamás!"],
  Maní: ["Iba a contarte algo, pero me ha entrado sueño a mitad de…", "He soñado que dormía. ¡Fue el doble de descansado!"],
  Bruno: ["¡Ay! No te oí llegar. …Hola. Me alegra que seas tú.", "He escrito una canción. Es muy bajita. Tanto que… creo que no la ha oído nadie."],
  Ceniza: ["¡Pum, chas, pum-pum! ¿Lo has sentido? Ahí, en la barriga.", "Soy la mejor tocando tronco. Hay troncos que lloran de emoción. Es resina, pero cuenta."],
  Pepa: ["¿Quién ha tocado mi despensa? Doce zanahorias dejé. ¡DOCE! Hay once y una nota que dice «perdón».", "Miga cocina bien. Pero si se lo cuentas, lo negaré."],
  Tino: ["Hoy aprendí «efímero». Es algo bonito que se va. Me dio pena y me encantó.", "¿Existe una palabra para cuando alguien te mira y sabe lo que piensas? Creo que es «mamá»."],
  Rita: ["¡Pinté un atardecer con mermelada! Se lo comió una hormiga. Dijo que era mi mejor obra.", "¡Más naranja! ¡El mundo necesita más naranja! Mira allí: ¿ves? Le falta naranja."],
  Boni: ["¿Bailas? ¿No? ¿Y ahora? ¡Eso con el pie cuenta! ¡Lo he visto!", "Se me olvidó el chiste. Pero me acuerdo de que era buenísimo. ¡Ja, ja, ja!"],
  Trufa: ["Cinco minutitos más… Ah, eras tú. Hola. Buenas noches.", "Creo que una vez me despertó un ronquido. Fue horrible. Era mío."],
  Chispa: ["¡Mira allí, la cresta! Un día subo. Un día. Mañana no, que tengo agujetas.", "¡Corrí hasta el puente y volví! ¿Por qué? ¡Porque se podía!"],
  Bruma: ["No digo mucho… pero hoy me apetecía decirte hola.", "Vi al halcón de Nickolai al amanecer. Iba en silencio. Me pareció precioso."],
  Coco: ["Mi abuela bailaba con una cuchara en cada pata. ¡Qué artista! La echo de menos.", "¡La, la, laaa! …¿Muy alto? ¿Más alto? ¡Más alto!"],
  // Edificio X
  Abril: ["Entre tú y yo: hay una extensión que suena y no existe. La 404. Yo ya ni contesto.", "¡Ay! Creí que eras el jefe. ¡Qué alegría que seas alguien con casco!"],
  Nico: ["Funciona. No lo toques. No lo mires. ¡No respires cerca!", "Me pregunto si la impresora nos odia… o solo a mí."],
  Olga: ["He calculado la probabilidad de que tengamos un día normal. ¿Quieres saberla? No, no quieres.", "Falta un clip. ¡UNO! Nadie sale de aquí."],
  Teo: ["¡Mira ahí! Esa mancha del techo es exactamente mi primo. Buen trazo, gotera.", "Me encanta cómo entra la luz por aquí. Aunque sea la de emergencia."],
  Vera: ["Soy la jefa y también me asusto. Pero primero salís vosotros. Luego me asusto yo.", "Que no se entere nadie: el plan B lo escribí en una servilleta."],
  Santi: ["¡¿Ese era YO gritando?! Creí que era la alarma. Qué vergüenza.", "Un día contaré esto y nadie me creerá. ¡Ni yo!"],
  Carmela: ["¿Café? ¿Doble? ¿Triple? Te veo la cara. Triple.", "Shh… guardo una galleta de emergencia detrás del extintor. No lo cuentes."],
  Lupe: ["Don Cítrico ha sacado una hoja nueva. ¡Una hoja! Casi lloro. Lloré.", "Las plantas también se asustan, ¿sabes? Solo que muy despacio."],
  Ramón: ["¿Oyes? Ahí. Ese «ñiii». Nadie me cree. ¡Pero ahí está!", "Soy el que arregla lo que nadie sabía que estaba roto. De nada."],
  Iris: ["Cuarenta y dos baldosas. Ayer eran cuarenta y una. Me pregunto quién…", "Hoy apunté algo bonito: que viniste. Con hora y todo."],
  Félix: ["¡Escucha qué eco! ¡HOLAAA! …¿Lo has oído? ¡Me ha contestado!", "Una vez canté en el ascensor y aplaudió un señor. Fue el mejor martes de mi vida."],
  Mora: ["Shh… este párrafo es buenísimo. Dame un segundo. …Ya. ¡Ay, no, que sigue!", "Hay un libro que nunca devuelven. Me da pena. Y mucha envidia."],
};
const plain = (name: string) => name.replace(/^Conej[oa] /, "");
const mixed = new Map<string, readonly string[]>();
/** Charla extra de alguien: lo suyo y, entre medias, lo que sabe de Nube Oscura. */
export function moreOf(name: string): readonly string[] {
  let out = mixed.get(name);
  if (!out) {
    const own = [...(MORE_TALK[name] ?? MORE_TALK[plain(name)] ?? []), ...(VOICES_MORE[name] ?? VOICES_MORE[plain(name)] ?? []), ...(/^[A-ZÁÉÍÓÚÑ]/.test(name) ? chileanLines(name) : [])];
    const lore = LORE_TALK[name] ?? LORE_TALK[plain(name)] ?? [];
    out = Array.from({ length: Math.max(own.length, lore.length) }, (_, i) => [own[i], lore[i]]).flat().filter((line) => !!line);
    mixed.set(name, out);
  }
  return out;
}
/** A quién pertenece cada lista de frases que no lleva su nombre. */
const VOICES: Record<string, string> = {
  "fox-chat": "Nickolai", "ranger-life": "Encino", "anya-chat": "Anya", "anya-life": "Anya", "lola-hello": "Lola", "flora-life": "Flora", olmo: "Olmo", sabina: "Sabina", calendula: "Caléndula", "bombero-chat": "Conejo Bombero", "instructor-chat": "Conejo Instructor",
};
/** Mete lo nuevo entre lo de siempre, sin tocar la primera frase. */
export function weave(key: string, lines: readonly string[]): readonly string[] {
  // A las cabras de los pisos altos se les habla con el fuego en marcha o sin él.
  const more = moreOf(VOICES[key] ?? key.replace(/-(true|false)$/, ""));
  if (!more.length || !lines.length) return lines;
  const out: string[] = [];
  for (let i = 0; i < Math.max(lines.length, more.length); i++) { if (lines[i]) out.push(lines[i]); if (more[i]) out.push(more[i]); }
  return out;
}

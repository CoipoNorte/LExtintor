import type { Scene, SceneSpot } from "../furniture/scenes";
import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FireType } from "../rules/extinguishers";
import type { SpawnPoint } from "../world/levelTypes";
import { mergeSolid } from "../render/mergeSolid";
import type { ScenarioId } from "../world/scenarios";
import { originOdds, pickOrigin, type DayPart, type Origin, type Weather } from "../world/climate";
import { CAUSES, causesOf, type Cause } from "./causes";
import { PROPS, type PropKind } from "./siteFurniture";

/**
 * Lo que pasa cuando nadie mira: un descuido de Nube Oscura o de sus socios
 * empieza pequeño, avisa, y si no se atiende crece. Primero humo; luego fuego;
 * después un segundo foco; y si aun así nadie va, acuden los vecinos. Lo que
 * no arde (agua sucia, basura, peces varados) deja su huella hasta arreglarlo.
 */
type OwnProp = "fish" | "stakes" | "litter" | "leak" | "crate" | "engine" | "grill" | "rack";
export interface Incident {
  id: string; prop: PropKind | OwnProp;
  /** Qué arde si se deja pasar; sin clase, no arde: ensucia. */
  fire?: FireType;
  label: string;
  /** Lo que dice quien está cerca al notarlo, y lo que gruñe si se deja estar. */
  notice: string; worse: string;
  /** Por qué pasó. Siempre hay un motivo. */
  cause: string;
  /** Lo que se aprende al arreglarlo. */
  lesson: string;
  /** De dónde viene; sin nada, un descuido. */
  origin?: Origin;
}
export const INCIDENTS: Partial<Record<ScenarioId, readonly Incident[]>> = {
  basural: [
    { id: "b-pila", prop: "phone", fire: "C", label: "Apartar la batería hinchada", notice: "Esa batería está gorda. Y tibia.", worse: "¡Silba! ¡Ahora silba!", cause: "Venía en un juguete de los que se botan el mismo día.", lesson: "Las baterías van a un punto limpio, nunca a la bolsa." },
    { id: "b-hoja", prop: "litter", label: "Recoger los envases del río", notice: "Bajan envases por el río. En fila, como patitos.", worse: "Se atascaron en el puente. El agua ya no pasa.", cause: "Los tiraron desde un auto, río arriba.", lesson: "El río no se lleva la basura: se la entrega a otro." },
    { id: "b-solvente", prop: "can", fire: "B", label: "Cerrar el tarro de solvente", notice: "Huele a pintura. Aquí nadie pinta.", worse: "¡Hay una chispa al lado del tarro!", cause: "Una fábrica lo dejó de noche para no pagar el retiro.", lesson: "Lo tóxico se entrega, se firma y se retira. No se abandona." },
  ],
  forest: [
    { id: "f-estacas", prop: "stakes", label: "Retirar las estacas de medir", notice: "¿Y esas estacas? Ayer ahí había un nido.", worse: "Han vuelto a clavar estacas. Miden el bosque como si fuera una alfombra.", cause: "Un equipo de Nube Oscura midió el terreno sin permiso y se fue.", lesson: "Antes de construir se pregunta: a la gente, a la ley y al bosque. Las estacas van a la casona de Anya, como prueba." },
    { id: "f-vasos", prop: "litter", label: "Recoger la basura de los medidores", notice: "Vasos de cartón. Traen el logo de la nube con sonrisa.", worse: "El viento ya se lleva los vasos hacia el arroyo.", cause: "La cuadrilla que mide terrenos almorzó aquí y no se llevó nada.", lesson: "Lo que entra al bosque en la mochila, sale en la mochila. Y un vidrio al sol calienta el pasto seco." },
    { id: "f-colilla", prop: "butt", label: "Apagar la colilla con agua", notice: "Huele a cigarrillo. Aquí no fuma ni el volcán.", worse: "¡Esa colilla sigue humeando!", cause: "Alguien con credencial de Nube Oscura la tiró desde el sendero.", lesson: "Casi todos los incendios forestales empiezan por una persona. Una colilla se moja, se deshace y se guarda." },
    { id: "f-bidon", prop: "can", label: "Llevar el bidón al punto seguro", notice: "Un bidón entre los helechos. Eso no crece solo.", worse: "El bidón gotea sobre las hojas secas. Mala mezcla.", cause: "Era de la motosierra de la cuadrilla. Pesaba mucho para devolverlo.", lesson: "Combustible y hojas secas, nunca juntos. Un bidón se guarda a la sombra, cerrado y lejos de todo fuego." },
    { id: "f-pez", prop: "fish", label: "Devolver los peces al agua", notice: "El arroyo bajó de golpe y hay peces en un charco.", worse: "Se acaban el charco y la paciencia de los peces.", cause: "Río arriba abrieron y cerraron el agua sin avisar.", lesson: "Las patas, mojadas: así no se daña la piel del pez. Y al agua mirando contra la corriente." },
  ],
  gasolinera: [
    { id: "g-motor", prop: "engine", fire: "B", label: "Cortar el contacto y ventilar", notice: "Ese auto echa humo por el capó.", worse: "¡El humo se puso negro! ¡Aléjense del auto!", cause: "Lleva dos años sin mantención: Evilla cerró el taller gratuito.", lesson: "Capó humeando: parar, cortar el contacto y alejarse. No se abre de golpe, que el aire aviva el fuego." },
    { id: "g-surtidor", prop: "hose", fire: "B", label: "Cerrar la llave del surtidor", notice: "La manguera cuatro gotea. Otra vez.", worse: "Hay un charco, y el vapor camina más que el charco.", cause: "Pidieron la pieza hace cinco meses. Evilla respondió con un formulario.", lesson: "Con olor a combustible: nada de motores, chispas ni teléfonos. Parada de emergencia y arena." },
    { id: "g-trapos", prop: "rags", fire: "A", label: "Guardar los trapos en el cubo con tapa", notice: "Los trapos con aceite están tibios. Y nadie los calentó.", worse: "¡Los trapos humean solos!", cause: "Retiraron el cubo metálico para «ganar espacio».", lesson: "Un trapo aceitoso amontonado se calienta solo. Cubo metálico, con tapa, y se vacía cada día." },
    { id: "g-cargador", prop: "cable", fire: "C", label: "Bajar el interruptor del cargador", notice: "El cargador zumba en otra nota.", worse: "Saltan chispas del cargador.", cause: "Un cable pelado que alguien «arregló» con cinta.", lesson: "Con electricidad, primero se corta la corriente. Después, y solo después, se apaga." },
    { id: "g-colilla", prop: "butt", fire: "A", label: "Apagar la colilla con arena", notice: "¿Quién fuma aquí? ¡En la gasolinera!", worse: "La colilla rodó hasta los cartones.", cause: "Un chofer de la Fundidora, en su hora dieciséis de volante.", lesson: "En una estación de servicio no se fuma, ni dentro del auto. El vapor de gasolina no avisa." },
  ],
  cocina: [
    { id: "k-pescado", prop: "crate", label: "Apartar la caja de pescado", notice: "Este pescado huele a moneda.", worse: "Dos mesas dijeron que el caldillo sabe a cobre. Rosita se fue a llorar a la despensa.", cause: "La granja lo pescó aguas abajo de la Fundidora.", lesson: "Con la duda, no se sirve. Se aparta, se anota de dónde vino y se avisa. El sabor a metal es una alarma." },
    { id: "k-verdura", prop: "crate", label: "Devolver las verduras manchadas", notice: "Las lechugas llegaron con las puntas azules.", worse: "Un comensal pidió la cuenta sin terminar la ensalada. «Sabe a llave», dijo.", cause: "Las regaron con agua del canal que usa la Fundidora.", lesson: "Lavar quita la tierra, no los metales. Lo que viene de agua mala no se arregla en la cocina: se arregla en el río." },
    { id: "k-parrilla", prop: "grill", fire: "K", label: "Tapar y cortar el gas", notice: "La grasa del asador está saltando.", worse: "¡La bandeja de grasa ya es una sola llama!", cause: "Nube Oscura suspendió la limpieza semanal de la campana para ahorrar.", lesson: "Grasa ardiendo: tapa, gas cerrado y extintor K. Agua, jamás." },
    { id: "k-cartones", prop: "boxes", fire: "A", label: "Mover las cajas lejos del calor", notice: "Dejaron los cartones pegados al motor de la cámara.", worse: "Los cartones ya están marrones por un lado.", cause: "La bodega la ocupan las cajas de la oficina de Nube Oscura.", lesson: "Un metro de aire entre lo que calienta y lo que arde. Un metro son tres colas de Momo." },
    { id: "k-enchufe", prop: "strip", fire: "C", label: "Desenchufar la regleta", notice: "Seis aparatos en una sola regleta. ¿Quién quiere adivinar?", worse: "La regleta se está derritiendo.", cause: "Pidieron un segundo enchufe. Llegó una regleta de regalo corporativo.", lesson: "Una regleta no da más corriente: solo reparte la misma. Si está tibia, ya es tarde para pensarlo." },
  ],
  servidores: [
    { id: "s-canal", prop: "leak", label: "Cerrar la toma de agua del canal", notice: "El canal de riego amaneció seco. Y los servidores, frescos.", worse: "Las matas de tomate se están doblando. Aquí hay agua para máquinas y no para la gente.", cause: "El centro de datos tomó el turno de riego del pueblo para enfriarse.", lesson: "Un centro de datos puede enfriarse con agua en circuito cerrado: la misma, una y otra vez. Cuesta más. Por eso no lo hacen." },
    { id: "s-estanque", prop: "fish", label: "Llevar los peces al agua fresca", notice: "El estanque bajó un palmo. Los peces se miran entre ellos.", worse: "Con tan poca agua, el estanque está tibio.", cause: "Bombearon de noche, cuando nadie mira el nivel.", lesson: "El agua tibia guarda menos oxígeno. Por eso los peces suben a la superficie a boquear." },
    { id: "s-generador", prop: "exhaust", fire: "B", label: "Detener el generador", notice: "El generador tose. Eso no es música.", worse: "¡El generador escupe humo negro!", cause: "Funciona de respaldo desde hace once días. Nadie revisó el filtro.", lesson: "Un generador va al aire libre, con espacio alrededor, y se recarga apagado y frío." },
    { id: "s-bateria", prop: "battery", fire: "C", label: "Aislar la batería hinchada", notice: "Esa batería está más gorda que ayer.", worse: "La batería silba. Las baterías no silban.", cause: "La cambiaron por una más barata y sin certificar.", lesson: "Batería hinchada: no se pincha, no se carga y no se golpea. Afuera, sola, y llamar a quien sabe." },
    { id: "s-cable", prop: "cable", fire: "C", label: "Cortar la corriente del cable", notice: "Hay un cable pelado en el paso.", worse: "El cable ya marcó el suelo.", cause: "Lo extendieron «por una tarde». Va para el tercer mes.", lesson: "Lo provisional se revisa cada día o deja de serlo. Un cable pisado es un incendio que está pensando." },
  ],
  fundidora: [
    { id: "h-peces", prop: "fish", label: "Llevar los peces al agua fría", notice: "Hay peces boqueando en la orilla. El agua está tibia.", worse: "El río humea. Un río no debería humear.", cause: "Evilla devuelve el agua de los moldes sin enfriarla.", lesson: "El agua caliente también contamina: le quita el oxígeno al río. Una torre de enfriamiento lo evita." },
    { id: "h-descarga", prop: "leak", label: "Cerrar la descarga al río", notice: "La tubería vieja está soltando agua naranja.", worse: "La mancha naranja ya va por el puente.", cause: "Vacían los tanques de noche para no pagar el tratamiento.", lesson: "Toda agua de industria pasa primero por una planta que la limpia. El río no es un desagüe." },
    { id: "h-viruta", prop: "shavings", fire: "D", label: "Separar la viruta de metal", notice: "Viruta de magnesio al sol. ¿Quién la dejó ahí?", worse: "¡La viruta brilla en blanco! ¡Nada de agua!", cause: "Quitaron al ayudante que barría: decían que barrer no produce.", lesson: "Metal ardiendo: polvo D, y se espera. El agua lo hace estallar." },
    { id: "h-camion", prop: "engine", fire: "B", label: "Apagar el motor del camión", notice: "El camión de la noche llegó echando humo.", worse: "¡Se está prendiendo el motor!", cause: "Los frenos y el aceite, sin revisar desde el invierno pasado.", lesson: "Un vehículo pesado se revisa antes de salir, no después de arder." },
    { id: "h-trapos", prop: "rags", fire: "A", label: "Guardar los trapos con grasa", notice: "Trapos con grasa junto al horno. Qué ideas.", worse: "Los trapos empezaron a humear.", cause: "El turno terminó a las dieciséis horas y nadie podía ya con su alma.", lesson: "El cansancio también causa incendios. Descansar es una medida de seguridad." },
  ],
  centro: [
    { id: "c-vitrina", prop: "strip", fire: "C", label: "Desenchufar las luces de la vitrina", notice: "Las luces de esa vitrina parpadean raro.", worse: "Sale humo del enchufe de la vitrina.", cause: "Nube Oscura regaló adornos sin certificar a todos los locales.", lesson: "Si un aparato no trae sello de seguridad, el regalo es para el fuego." },
    { id: "c-basura", prop: "boxes", fire: "A", label: "Llevar los cartones al reciclaje", notice: "Cartones contra la pared del local, otra vez.", worse: "Alguien pasó fumando junto a los cartones.", cause: "El camión del reciclaje ya no pasa: Evilla compró la empresa y la cerró.", lesson: "Los cartones, desarmados y lejos de la fachada. Un fuego de basura sube por la pared en dos minutos." },
    { id: "c-moto", prop: "engine", fire: "B", label: "Cortar el contacto", notice: "Ese auto de reparto quedó encendido y sin nadie.", worse: "¡El motor está al rojo!", cause: "Un repartidor de Evilla con once entregas en una hora.", lesson: "Motor apagado siempre que se baja quien conduce. Aunque sean diez segundos." },
    { id: "c-volantes", prop: "litter", label: "Recoger los volantes de la calle", notice: "Lluvia de papeles: «Su futuro, en la nube».", worse: "Los papeles taparon el sumidero. Si llueve, nadamos.", cause: "Los lanzaron desde un auto de Nube Oscura.", lesson: "Un sumidero tapado inunda la calle. Y el papel seco en el suelo es yesca." },
    { id: "c-grifo", prop: "leak", label: "Cerrar el grifo abierto", notice: "¡El grifo de bomberos está corriendo!", worse: "Con el grifo así, a los bomberos les llega un suspiro de agua.", cause: "Un camión cisterna de Nube Oscura cargó agua y no lo cerró.", lesson: "El agua de la red de incendios es de quien se está quemando. No se toca." },
  ],
  laboratorio: [
    { id: "l-frascos", prop: "bottle", fire: "B", label: "Cerrar los frascos de solvente", notice: "Dejaron el solvente destapado.", worse: "El olor ya marea. Ventana, ¡ventana!", cause: "Retiraron el armario ventilado para poner una pantalla.", lesson: "Los solventes, cerrados, etiquetados y en armario ventilado. Lo que se huele, se puede encender." },
    { id: "l-prototipo", prop: "battery", fire: "C", label: "Desconectar el prototipo", notice: "Ese prototipo está caliente y nadie lo usa.", worse: "El prototipo hace un ruido de tetera.", cause: "Lo dejaron «aprendiendo» toda la noche.", lesson: "Nada que se calienta se queda solo de noche. Ni una estufa, ni una idea brillante." },
    { id: "l-canal", prop: "leak", label: "Cerrar el desagüe del laboratorio", notice: "El desagüe corre verde. Verde semáforo.", worse: "Las ranas se mudaron de orilla.", cause: "Tiraron por el lavabo lo que iba al bidón de residuos.", lesson: "Por el lavabo, solo agua. Lo demás se guarda en su bidón y se entrega." },
  ],
  playa: [
    { id: "p-red", prop: "litter", label: "Recoger la red abandonada", notice: "Una red vieja en la arena. Y se mueve.", worse: "Hay una gaviota mirando esa red con mala cara.", cause: "La soltó un barco de Evilla para no pagar el recambio.", lesson: "Una red perdida sigue pescando sola durante años. Se llama pesca fantasma." },
    { id: "p-peces", prop: "fish", label: "Devolver los peces al mar", notice: "La marea dejó peces en una poza tibia.", worse: "La poza se seca.", cause: "El agua baja caliente desde la Fundidora y los desorienta.", lesson: "Todo río termina en una playa. Lo que se vuelca arriba, se baña abajo." },
    { id: "p-fogata", prop: "butt", fire: "A", label: "Apagar las brasas con agua", notice: "Alguien enterró una fogata en la arena.", worse: "¡La arena está ardiendo por debajo!", cause: "Unos turistas descuidados la taparon con arena y se fueron.", lesson: "La arena guarda el calor: enterrar brasas quema pies al día siguiente. Agua, remover y más agua." },
  ],
  represa: [
    { id: "r-fuga", prop: "leak", label: "Cerrar la compuerta auxiliar", notice: "La compuerta chica quedó abierta.", worse: "El lago bajó dos dedos. Abajo tocan la campana.", cause: "La central soltó agua sin avisar para vender energía en la hora cara.", lesson: "Antes de abrir una compuerta suena la sirena. Si la oyes en el río, sales del agua. Siempre." },
    { id: "r-peces", prop: "fish", label: "Devolver los peces al lago", notice: "Quedaron peces en la orilla seca.", worse: "El charco ya es barro.", cause: "El nivel subió y bajó tres veces hoy.", lesson: "Un lago que sube y baja de golpe deja nidos en seco. Un caudal parejo cuida más que un letrero." },
    { id: "r-transformador", prop: "cable", fire: "C", label: "Cortar la línea dañada", notice: "Esa línea zumba y no hay viento.", worse: "¡Chispas junto al pasto!", cause: "Nube Oscura no poda bajo los cables desde que compró la central.", lesson: "Bajo un tendido se poda. Un cable caído se mira de lejos: diez metros, y se llama." },
  ],
};

/** Dentro de las salas también pasan cosas, y casi siempre por ahorrar en lo que no se ve. */
export const ROOM_INCIDENTS: Readonly<Record<string, readonly Incident[]>> = {
  sala: [
    { id: "sala-rack", prop: "rack", fire: "C", label: "Bajar el interruptor del rack", notice: "El rack siete huele a plástico tibio.", worse: "¡Chispas en el rack! Y alguien fue a buscar un balde.", cause: "Lo colgaron con dos tornillos de ocho, y el cable roza la puerta.", lesson: "Con equipos encendidos, agua jamás: se corta la corriente y se usa CO₂." },
    { id: "sala-regleta", prop: "strip", fire: "C", label: "Desarmar la cadena de regletas", notice: "Una regleta enchufada a otra, y esa, a otra más.", worse: "La tercera regleta cambió de color.", cause: "Pidieron un electricista. Mandaron más regletas.", lesson: "Una regleta va directa a la pared. En cadena, la primera carga con todas." },
    { id: "sala-goteo", prop: "leak", label: "Cerrar la manguera de enfriado", notice: "Gotea la manguera nueva. Justo encima de los racks.", worse: "La posa ya llegó al pasillo cinco. Ahí hay enchufes en el piso.", cause: "Quieren enfriar con más agua en vez de arreglar los cables que calientan.", lesson: "Primero se arregla lo que calienta. Enfriar una falla solo la esconde." },
  ],
  cocina: [
    { id: "sala-campana", prop: "grill", fire: "K", label: "Tapar la bandeja y cortar el gas", notice: "La campana ya no traga: escupe.", worse: "¡Bajó la llama por la grasa!", cause: "Nube Oscura compró una parte del local y canceló la limpieza de ductos.", lesson: "Campana y ductos se limpian con fecha. La grasa vieja es leña líquida." },
    { id: "sala-mesa", prop: "bottle", fire: "A", label: "Retirar la vela de alcohol", notice: "Velas de alcohol en la mesa, al lado de las servilletas.", worse: "Una servilleta ya se está poniendo café. El público aplaude.", cause: "«Experiencia flameada», dice el nuevo dueño del cuarenta por ciento.", lesson: "Una llama en la mesa necesita espacio, alguien mirando y una tapa a mano." },
  ],
  taller: [
    { id: "sala-inyeccion", prop: "engine", fire: "B", label: "Cortar el paso de combustible", notice: "Ese motor tose y huele a crudo.", worse: "¡La inyección está regando el múltiple caliente!", cause: "Lo ajustó alguien con un curso de dos horas. En video. Sin sonido.", lesson: "Olor a combustible en el motor: se apaga, se ventila y no se arranca «a ver si anda»." },
    { id: "sala-charco", prop: "oil", fire: "B", label: "Cubrir el charco con arena", notice: "Hay gasolina en el piso, y brilla bonito.", worse: "Alguien va a pasar con una soldadora. No es chiste.", cause: "La multinacional cambió las bandejas por un afiche de seguridad.", lesson: "Derrame: nadie enciende nada, arena encima y a un tambor cerrado. Nunca al desagüe." },
  ],
  tienda: [
    { id: "sala-nevera", prop: "strip", fire: "C", label: "Desenchufar la nevera de energéticas", notice: "La nevera grande comparte enchufe con el horno, la caja y un ventilador.", worse: "El enchufe suena como fritura.", cause: "La marca Octano regaló la nevera. El enchufe, no.", lesson: "Cada equipo grande, con su propio enchufe. Si está tibio al tacto, se desconecta." },
    { id: "sala-colillas", prop: "boxes", fire: "A", label: "Llevar los cartones afuera", notice: "Los cartones tapan la salida de atrás.", worse: "Ya no se ve la puerta. Tampoco el extintor.", cause: "Un solo turno para todo, y ese turno no duerme desde el martes.", lesson: "La salida y el extintor no se tapan nunca. Ni un ratito." },
  ],
};
/** Los tiempos, en segundos: cuánto descansa, cuánto avisa, cuándo se extiende y cuándo acuden los vecinos. */
export const PACE = { first: 40, rest: [70, 120] as const, brew: 55, spread: 26, help: 24, gone: 80 } as const;
export type Stage = "brewing" | "burning" | "spreading" | "helped" | "spoiled";

const OWN: Record<OwnProp, (b: Builder, g: THREE.Object3D) => void> = {
  fish: (b, g) => { b.cylinder(g, 0, 0.012, 0, 0.62, 0.02, "#7fb9c9"); for (const [x, z, r] of [[-0.2, 0.1, 0.4], [0.18, -0.12, -0.7], [0.12, 0.26, 1.6]]) { const f = new THREE.Group(); f.position.set(x, 0.07, z); f.rotation.y = r; g.add(f); b.sphere(f, 0, 0, 0, 0.12, "#d9a06a", 0.45).scale.z *= 0.5; b.soft(f, -0.15, 0, 0, 0.09, 0.02, 0.12, "#c4824e", 0.008); b.sphere(f, 0.08, 0.03, 0.03, 0.014, "#241b14"); } },
  stakes: (b, g) => { for (const [x, z] of [[-0.5, -0.3], [0.5, -0.3], [0, 0.45]]) { b.cylinder(g, x, 0.3, z, 0.025, 0.6, "#e8c069"); b.box(g, x + 0.08, 0.54, z, 0.16, 0.1, 0.01, "#e8584a", false); } b.box(g, 0, 0.42, -0.3, 1, 0.012, 0.012, "#fff6e4", false); },
  litter: (b, g) => { for (const [x, z, r, c] of [[-0.3, 0, 1.3, "#fff6e4"], [0.2, 0.2, -1.2, "#e8584a"], [0.3, -0.2, 0.4, "#fff6e4"]] as const) { b.taper(g, x, 0.07, z, 0.07, 0.05, 0.16, c).rotation.z = r; } b.soft(g, -0.05, 0.03, -0.25, 0.3, 0.03, 0.22, "#cfd8dc", 0.01).rotation.y = 0.5; b.soft(g, 0, 0.09, 0.32, 0.22, 0.16, 0.16, "#8d6ab0", 0.05).rotation.y = 0.8; },
  leak: (b, g) => { b.cylinder(g, 0, 0.014, 0.2, 0.72, 0.02, "#6fb4c8"); b.cylinder(g, 0, 0.32, -0.2, 0.09, 0.64, "#8d959b"); b.cylinder(g, 0, 0.6, -0.02, 0.07, 0.4, "#8d959b").rotation.x = Math.PI / 2; b.cylinder(g, 0, 0.74, -0.2, 0.15, 0.04, "#d2442f"); b.cylinder(g, 0, 0.3, 0.19, 0.045, 0.56, "#a9dcea"); },
  rack: (b, g) => { const tall = b.soft(g, 0, 0.8, 0, 0.7, 1.56, 0.6, "#2b2f3a", 0.03); tall.rotation.z = 0.05; for (let i = 0; i < 6; i++) { b.box(g, 0, 0.26 + i * 0.22, 0.31, 0.58, 0.14, 0.02, "#414858", false); b.box(g, 0.2, 0.26 + i * 0.22, 0.325, 0.07, 0.04, 0.01, i % 3 ? "#e8584a" : "#7fe0a0", false); } b.taper(g, -0.46, 0.5, 0.3, 0.025, 0.025, 1, "#e0a23a", 6).rotation.z = 0.24; b.box(g, 0.1, 1.62, 0.1, 0.5, 0.05, 0.3, "#d8d2c4", false).rotation.z = 0.12; },
  crate: (b, g) => { b.soft(g, 0, 0.2, 0, 0.8, 0.34, 0.54, "#b98650", 0.03); b.box(g, 0, 0.36, 0, 0.7, 0.04, 0.44, "#dfeef2", false); for (let i = 0; i < 6; i++) b.sphere(g, -0.25 + (i % 3) * 0.25, 0.42, i < 3 ? -0.1 : 0.12, 0.1, i % 2 ? "#7fa8b0" : "#8fae7a", 0.55); },
  engine: (b, g) => { b.soft(g, 0, 0.38, 0, 1.7, 0.36, 0.86, "#d9812e", 0.12); b.soft(g, -0.3, 0.72, 0, 0.86, 0.36, 0.74, "#26343d", 0.12); b.soft(g, -0.32, 0.9, 0, 0.74, 0.08, 0.7, "#d9812e", 0.03); b.soft(g, 0.52, 0.55, 0, 0.5, 0.1, 0.6, "#3a3d45", 0.03); const hood = b.soft(g, 0.34, 0.82, 0, 0.56, 0.05, 0.74, "#d9812e", 0.02); hood.rotation.z = 1.05; for (const x of [-0.52, 0.52]) for (const z of [-0.4, 0.4]) { b.cylinder(g, x, 0.2, z, 0.2, 0.14, "#2b2d33").rotation.x = Math.PI / 2; b.cylinder(g, x, 0.2, z, 0.1, 0.16, "#aeb6bb").rotation.x = Math.PI / 2; } for (const z of [-0.28, 0.28]) b.soft(g, 0.85, 0.42, z, 0.06, 0.12, 0.18, "#fff4c4", 0.02); },
  grill: (b, g) => { b.soft(g, 0, 0.52, 0, 0.8, 0.18, 0.46, "#33343a", 0.04); for (const x of [-0.32, 0.32]) b.cylinder(g, x, 0.22, 0, 0.03, 0.44, "#8d959b"); for (let i = 0; i < 5; i++) b.box(g, -0.28 + i * 0.14, 0.62, 0, 0.03, 0.02, 0.4, "#aeb6bb", false); b.soft(g, 0, 0.13, 0, 0.6, 0.06, 0.34, "#c08a3c", 0.02); },
};

export interface IncidentHost {
  /** El cielo de ahora y la basura que hay: deciden qué se enciende y a qué ritmo. */
  sky?: () => { weather: Weather; part: DayPart; litter: number } | null;
  /** Se ve pasar a quien lo provocó. */
  culprit?: (kind: "descuido" | "maldad", x: number, z: number) => void;
  /** Cómo queda la zona después: arreglado o echado a perder. */
  toll?: (def: Incident, fixed: boolean) => void;
  /** Una escena breve en el sitio. */
  scene?: (scene: Scene, at: SceneSpot) => void;
  group: THREE.Group; builder: Builder;
  player: { x: number; z: number };
  spawns: () => readonly SpawnPoint[];
  /** Un sitio libre cerca, para lo que no arde. */
  free: (x: number, z: number) => { x: number; z: number } | null;
  burning: (id: string) => boolean;
  ignite: (spawn: SpawnPoint) => void;
  /** Manda a los vecinos a apagar lo que siga ardiendo. */
  help: () => void;
  tempo?: () => number;
  /** Lo comenta quien esté más cerca del sitio. */
  murmur: (x: number, z: number, text: string) => void;
  smoke: (x: number, z: number, strength: number) => void;
  reward: (text: string, note: string, x: number, z: number, points: number) => void;
  toast: (text: string, kind: "good" | "fire" | "info") => void;
  sound: (name: "pickup" | "clear" | "thud" | "splash" | "spread", volume?: number) => void;
}
interface Live { def: Incident; x: number; z: number; spawn: SpawnPoint | null; stage: Stage; age: number; told: number; puff: number; lit: SpawnPoint[]; group: THREE.Group }

export class Incidents {
  live: Live | null = null;
  /** Arreglados a tiempo en esta visita. */
  solved = 0;
  private wait: number = PACE.first;
  private last: string | null = null;
  private material = new THREE.MeshLambertMaterial({ vertexColors: true });
  constructor(private host: IncidentHost, private defs: readonly Incident[], private random: () => number = Math.random) {}

  get beacon() { const { live } = this; return live && live.stage === "brewing" ? { x: live.x, z: live.z } : null; }
  get tracker() { const { live } = this; return live && live.stage === "brewing" && live.told > 0 ? `${live.def.label}. ${live.def.fire ? "Humea: aún hay tiempo." : "Alguien lo dejó así."}` : null; }

  options() {
    const { live, host } = this;
    if (!live || live.stage !== "brewing" && live.stage !== "spoiled" || Math.hypot(host.player.x - live.x, host.player.z - live.z) > 1.8) return [];
    return [{ id: `incident-${live.def.id}`, label: live.def.label, name: "Arreglar", x: live.x, z: live.z, run: () => this.fix() }];
  }

  private fix() {
    const { live, host } = this;
    if (!live) return;
    const early = live.stage === "brewing" && live.age < PACE.brew * 0.6;
    const points = early ? 30 : 15;
    this.solved++; host.toll?.(live.def, true);
    host.scene?.({ thing: "star", move: "orbit", fx: "sparks" }, { x: live.x, z: live.z, w: 0.6, d: 0.6, h: 0.4, rot: 0 });
    host.sound("clear", 0.6);
    host.reward(`+${points}`, early ? "¡Justo a tiempo!" : "¡Arreglado!", live.x, live.z, points);
    host.toast(`${live.def.cause} ${live.def.lesson}`, "good");
    host.murmur(live.x, live.z, live.def.fire ? "¡Menos mal que ibas mirando!" : "Gracias. Así da gusto.");
    this.end();
  }

  private get pace() { return this.host.sky?.()?.weather.fire ?? 1; }
  /** Lo que tarda en prender: con más confianza en la zona, menos. */
  private get tempo() { return this.pace * (this.host.tempo?.() ?? 1); }
  /** Lo que puede pasar ahora: a veces lo propio de la zona; otras, lo que trae el momento. */
  private pool(): readonly Incident[] {
    const now = this.host.sky?.();
    if (!now) return this.defs;
    const origin = pickOrigin(originOdds(now.weather, now.part, now.litter), this.random()), wild = causesOf(origin, now.weather);
    return origin === "descuido" && this.defs.length && this.random() < 0.65 ? this.defs : wild;
  }

  /** Mueve la historia. Con `calm` en falso (oleada, desafío, charla) el tiempo se detiene. */
  update(dt: number, calm: boolean) {
    const { live, host } = this;
    if (!live) { if (calm && (this.defs.length || this.host.sky) && (this.wait -= dt * (0.5 + this.pace * 0.5)) <= 0) this.start(); return; }
    // Lo que ya arde no espera a nadie; lo que está por arder, sí.
    if (!calm && live.stage === "brewing") return;
    // Con aire seco o viento todo corre más; con lluvia, casi nada.
    live.age += live.def.fire ? dt * (live.stage === "brewing" ? this.tempo : this.pace) : dt;
    const { def, x, z } = live;
    if (live.stage === "brewing") {
      const k = live.age / PACE.brew;
      if (def.fire && (live.puff -= dt) <= 0) { live.puff = 0.55 - k * 0.38; host.smoke(x, z, k); }
      if (live.told === 0 && live.age > 4) { live.told = 1; host.murmur(x, z, def.notice); }
      if (live.told === 1 && k > 0.62) { live.told = 2; host.murmur(x, z, def.worse); }
      if (k < 1) return;
      if (!def.fire || !live.spawn) { live.stage = "spoiled"; live.age = 0; host.toll?.(def, false); return; }
      this.light(live, live.spawn, "burning");
      host.toll?.(def, false);
      host.toast(`Nadie llegó a tiempo: ${def.label.toLowerCase()} habría bastado.`, "fire");
      live.group.visible = false;
      return;
    }
    // Lo que ensucia se queda ahí un buen rato, y la gente lo comenta.
    if (live.stage === "spoiled") {
      if (live.told === 2 && live.age > 22) { live.told = 3; host.murmur(x, z, def.worse); }
      if (live.age > PACE.gone) { host.murmur(x, z, "Ya está, lo arreglamos entre todos."); this.end(); }
      return;
    }
    if (!live.lit.some((s) => host.burning(s.furnitureId))) {
      if (live.stage !== "helped") { host.toast(def.cause + " " + def.lesson, "good"); this.solved++; }
      else host.murmur(x, z, "Entre todos se apaga antes.");
      this.end();
      return;
    }
    if (live.stage === "burning" && live.age > PACE.spread) {
      const near = host.spawns().filter((s) => !host.burning(s.furnitureId)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
      if (near && Math.hypot(near.x - x, near.z - z) < 14) { this.light(live, near, "spreading"); host.sound("spread", 0.6); host.murmur(x, z, "¡Se está pasando al de al lado!"); }
      else { live.stage = "spreading"; live.age = 0; }
    } else if (live.stage === "spreading" && live.age > PACE.help) {
      live.stage = "helped"; live.age = 0;
      host.toast("Los vecinos tocan la campana y salen con los extintores.", "info");
      host.help();
    } else if (live.stage === "helped" && live.age > PACE.help) { live.age = 0; host.help(); }
  }

  private light(live: Live, spawn: SpawnPoint, stage: Stage) { live.lit.push(spawn); live.stage = stage; live.age = 0; this.host.ignite(spawn); }

  /** Empieza uno nuevo, a la vista pero no encima de quien juega. */
  start(id?: string) {
    const { host, random } = this;
    this.end();
    const pool = id ? [...this.defs, ...CAUSES].filter((d) => d.id === id) : this.pool().filter((d) => d.id !== this.last);
    const { x: px, z: pz } = host.player;
    const far = (p: { x: number; z: number }) => Math.hypot(p.x - px, p.z - pz);
    for (const def of [...pool].sort(() => random() - 0.5)) {
      const all = host.spawns().filter((s) => (!def.fire || s.fireType === def.fire) && !host.burning(s.furnitureId) && far(s) > 5);
      const spots = all.filter((s) => far(s) < 24);
      const list = spots.length ? spots : all.sort((a, b) => far(a) - far(b)).slice(0, 4);
      if (!list.length) continue;
      const spawn = list[Math.floor(random() * list.length)];
      const at = host.free(spawn.x + (random() - 0.5) * 2.4, spawn.z + 1.4);
      if (!at) continue;
      this.last = def.id;
      this.live = { def, ...at, spawn: def.fire ? spawn : null, stage: "brewing", age: 0, told: 0, puff: 0, lit: [], group: this.build(def, at) };
      if (def.origin === "maldad" || (def as Partial<Cause>).id === "x-colilla") host.culprit?.(def.origin === "maldad" ? "maldad" : "descuido", at.x, at.z);
      return;
    }
  }

  private build(def: Incident, at: { x: number; z: number }) {
    const raw = new THREE.Group();
    const make = (OWN as Partial<Record<string, (b: Builder, g: THREE.Object3D) => void>>)[def.prop] ?? PROPS[def.prop as PropKind];
    make(this.host.builder, raw);
    raw.updateMatrixWorld(true);
    const parts: THREE.Mesh[] = [];
    raw.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
    const group = new THREE.Group(), geometry = mergeSolid(parts);
    if (geometry) { const mesh = new THREE.Mesh(geometry, this.material); mesh.castShadow = !this.host.builder.mobile; group.add(mesh); }
    group.position.set(at.x, 0, at.z);
    this.host.group.add(group);
    return group;
  }
  private end() {
    if (this.live) { for (const o of this.live.group.children) if (o instanceof THREE.Mesh) o.geometry.dispose(); this.live.group.removeFromParent(); }
    this.live = null;
    this.wait = PACE.rest[0] + this.random() * (PACE.rest[1] - PACE.rest[0]);
  }
  /** Alguien del barrio se ocupa: lo que siga ardiendo ya no es cosa de quien juega. */
  relieve() { const { live } = this; if (live && (live.stage === "burning" || live.stage === "spreading")) { live.stage = "helped"; live.age = 0; } }
  /** Al empezar una oleada o un desafío: lo que estaba a medias espera su turno. */
  clear() { this.end(); }
  dispose() { this.end(); this.material.dispose(); }
}

/**
 * La trama de fondo, contada a trozos por quien la vive.
 *
 * - Nube Oscura: dueña del edificio. Normas crueles, cero regulación y fuegos a
 *   diario. Ya tiene un centro de datos en la ciudad y quiere otro en el Forestal.
 * - Evilla Corporativa: la multinacional que la financia. Suyas son las
 *   gasolineras (turnos eternos) y la Fundidora. Los camiones de la Fundidora
 *   repostan en casa sin declararlo.
 * - El río: la Fundidora vierte arriba; el agua pasa por la granja de peces,
 *   animales y verduras, y después cruza el Forestal.
 * - LomitosAlpaso Juan Chonguito: el restaurante que compra en esa granja. Aún
 *   es de los mejores, pero vende menos. Nube Oscura lo está comprando, se reúne
 *   allí con Evilla sin pagar e impone normas que acaban en incendios.
 */
export const LORE_TALK: Record<string, string[]> = {
  // ---------------------------------------------- pisos 1 a 10: se empieza a sospechar
  Abril: ["Llaman mucho de Evilla Corporativa. Nunca dicen para qué. Solo preguntan si «el bosque ya está disponible».", "Tengo orden de decir que aquí no arde nada. Lo digo tosiendo, pero lo digo.", "Un tal Juan Chonguito llama cada lunes por una factura. Hay treinta y dos. Me da vergüenza coger el teléfono."],
  Nico: ["Me pidieron un programa que borre los avisos de incendio. No los incendios: los avisos.", "Nuestro centro de datos de la ciudad se bebe un río para enfriarse. Y quieren otro. ¿Con qué río? Adivina."],
  Olga: ["Multas por no cumplir la norma: cuarenta y siete. Gasto en extintores: cero. Sale más barato pagar que arreglar, dicen. No me sale la cuenta.", "Hay una partida que se llama «Evilla, varios». «Varios» son seis ceros. Pregunté y me cambiaron la contraseña.", "Los camiones de la Fundidora repostan en la gasolinera de su propia multinacional. En los papeles, esa gasolina no existe."],
  Teo: ["Me encargaron el cartel del nuevo centro de datos. Me dijeron: «quita los árboles del dibujo, que dan pena».", "El logo es una nube negra con sonrisa. Pedí quitarle la sonrisa. Me quitaron a mí del proyecto."],
  Vera: ["Pedí detectores de humo. Me contestaron que el humo se detecta solo.", "Nube Oscura me exige el doble con la mitad de gente. A mi equipo no se lo digo. Pero vosotros llegáis a tiempo y ella no."],
  Santi: ["Mi contrato dice que las pausas para huir del fuego se recuperan el sábado.", "En la entrevista me preguntaron si me gustaban los bosques. Dije que sí. Apuntaron algo y se rieron."],
  Carmela: ["El café es de la gasolinera de Evilla. La chica que lo vende lleva catorce horas de pie. Le mando galletas con el repartidor.", "Antes traíamos la comida de LomitosAlpaso. ¡Qué lomito! Desde que el río baja raro, Juan Chonguito ya no sonríe igual."],
  Lupe: ["Prohibieron las ventanas abiertas «para no ver el bosque y encariñarnos». Yo tengo a Don Cítrico. Que me lo quiten.", "Riego con agua del grifo y salen hojas marrones. ¿Qué le están echando al río?"],
  Ramón: ["Tapé la gotera con el cartel de «Seguridad ante todo». Fue lo único que ese cartel hizo por nosotros.", "Pedí un cable nuevo. Me mandaron cinta. Pedí cinta. Me mandaron un correo sobre actitud."],
  Iris: ["Este edificio tiene once veces más incendios que el de al lado. El de al lado cumple las normas. Será casualidad.", "Crucé dos datos: cada vez que la Fundidora trabaja de noche, al día siguiente la granja del río pierde peces."],
  Félix: ["Canté en la fiesta de Nube Oscura. Me pagaron con un vale para trabajar otro día."],
  Mora: ["Encontré el reglamento de la empresa en la sección de terror. No lo puse yo."],
  Gael: ["Llevo sobres de aquí a LomitosAlpaso. Contratos, siempre contratos. Y nunca traigo de vuelta un cheque.", "En la gasolinera de Evilla ya no saludan. No es mala educación: es la hora dieciséis."],
  Dora: ["El uniforme nuevo es inflamable. Avisé. Dijeron que el algodón no era «corporativo»."],
  Hugo: ["De madrugada pasan camiones de la Fundidora sin luces. Llenan en la gasolinera y nadie firma nada.", "Hago ronda por treinta pisos con una linterna. La pila la pongo yo."],
  Pía: ["Fotografié el río antes y después de la Fundidora. Son dos ríos distintos. Escondí las copias."],
  // ---------------------------------------------- pisos 11 a 20: cansancio
  Humberto: ["Nube Oscura cronometra el baño. La zona de humo no: dice que los que fuman se quejan menos años.", "Vi un plano: «Forestal, fase uno, despejar». Despejar. Como si el bosque fuera una mesa."],
  Marlene: ["Aquí se habla bajito. Las plantas de plástico tienen micrófono. La de verdad se murió de pena.", "Antes de esto trabajé en la gasolinera de Evilla. Dormía de pie, como los flamencos. Aquí al menos hay pared."],
  Lungo: ["Horas extra obligatorias, café obligatorio. El café te lo descuentan. Las horas, no te las cuentan.", "Creo que llevo aquí desde el jueves. No sé de qué mes."],
  Cortado: ["Sirvo cafés en las reuniones con Evilla Corporativa. Nadie da las gracias. Un día dibujé un pino en la espuma y me abrieron expediente.", "Hablan del restaurante de Juan Chonguito como si fuera un cenicero: «eso lo compramos y ya»."],
  Taza: ["La empresa regaló una taza por diez años de servicio. Trae una grieta. Muy sincera, la taza."],
  Rúter: ["El centro de datos de la ciudad está al ciento cuarenta por ciento. Sin revisar. Eso no es un servidor: es una mecha con lucecitas.", "Quieren montar el nuevo en el Forestal porque ahí el agua es gratis. Gratis. Pregúntaselo a los peces."],
  Píxel: ["Ticket 9 041: «No quemar el bosque». Lo abrí yo. Lo cerraron como «no reproducible».", "Tengo copia de los correos entre Nube Oscura y Evilla. Si me pasa algo, están en el juego de la serpiente."],
  Gris: ["Hay un departamento que se encarga de perder las denuncias. Es el único que cumple objetivos.", "Rellené el formulario para poder rellenar formularios. Denegado. Mañana lo intento otra vez."],
  Pesas: ["Nos pusieron gimnasio para que aguantemos más horas. Yo lo uso para poder cargar con mis compañeros si hay que salir corriendo."],
  Lunes: ["Norma 14: prohibido llorar fuera del horario de llorar. La escribí yo. Me obligaron. Lloré, en horario.", "La tasa de renuncias bajó mucho. Es que quitaron el formulario.", "Me mandan contratar gente «sin apego a la naturaleza». Yo contraté a Lupe."],
  // ---------------------------------------------- pisos 21 a 30: el imperio
  "Don Cabrales": ["Evilla pone el dinero; nosotros, la nube; el bosque, el terreno. Todos ponen algo. Al bosque no le preguntamos.", "En cada guerra se pierden peones. Yo los llamo «recursos». Así duermo.", "¿Un imperio por caer? Tonterías. Los imperios no caen: se reestructuran."],
  "Berta Monte": ["El segundo centro de datos irá en el Forestal. Solo sobran los árboles, los animales y la opinión pública.", "Nuestra tasa de incendios es altísima. La presentamos como «calor humano»."],
  "Risco Alto": ["Compraremos LomitosAlpaso Juan Chonguito. Primero no le pagamos las cenas, luego se arruina y luego le hacemos un favor.", "La gasolinera de Evilla llena los camiones de la Fundidora, que también es de Evilla. ¿Impuestos? Es todo familia."],
  Merina: ["Conozco a Juan Chonguito. Lloró en mi cocina. Le obligaron a tapar la salida de emergencia con un sofá para inversores.", "Le quitaron los extintores K a su restaurante «porque desentonan». Tres freidoras. Tres focos esta semana."],
  Bechamel: ["Las truchas de la granja llegan con sabor a tornillo. La Fundidora está río arriba. Una salsa no tapa eso."],
  "Aldo Limpio": ["En la papelera del consejo encontré un mapa del Forestal con una equis. La equis está encima de un nido.", "Trituran papeles cada noche. Yo los pego cada mañana. Tengo paciencia y mucho celo."],
  "Loba Lucía": ["Desde esta ventana se ve el río. Hay días que baja naranja. No es el atardecer: miré la hora."],
  "Bruno Roca": ["Me ordenaron no dejar subir a los inspectores. Hoy me dolía la espalda. Pasaron tres."],
  Máxima: ["Llegan cajas de la Fundidora sin factura. Yo las cuento igual. Un día alguien me preguntará, y sabré la respuesta."],
  "Capra Fina": ["Cené con los de Evilla en el LomitosAlpaso. Divino. Nos fuimos sin pagar. Dicen que es «crear alianza»."],
  // ---------------------------------------------- Forestal: lo que llega río abajo
  Nickolai: ["Nube Oscura ofreció comprar mi cabaña. Felipito les devolvió el contrato. En tiras.", "Un foco al lado del río, sin tormenta y sin fogata. No fue mala suerte. Alguien tiene prisa por que esto se queme."],
  Anya: ["Dos mil firmas contra el centro de datos de Nube Oscura. Y subiendo. Hoy firmó un castor: con los dientes.", "Vinieron dos señoras cabras con maletín. Les ofrecí té. Me ofrecieron dinero. Se fueron sin el bosque y sin té."],
  Olmo: ["Desde la torre se ve la chimenea de la Fundidora. Humea de noche. Lo apunto con hora y con rabia."],
  Sabina: ["Con los binoculares conté nueve camiones en la gasolinera. Ninguno pasó por caja. Lo tengo anotado."],
  Caléndula: ["Tres ranitas con la piel irritada esta semana. Todas de la orilla. Lo que baja por el río no es solo agua."],
  Flora: ["El sauce de la orilla me dijo que el agua sabe a moneda. Los sauces no exageran nunca."],
  Terrón: ["Mi prima lleva la granja de río arriba: peces, gallinas y verdura. Se le mueren los peces. La Fundidora dice que «ya eran mayores».", "Antes regaba con el arroyo sin mirar. Ahora huelo el cubo primero. Eso no debería ser normal."],
  Membrillo: ["El agua del pozo aún está limpia. La cuido como a una abuela. Más arriba, en la granja, ya no pueden decir lo mismo."],
  Cazuela: ["Juan Chonguito, el del LomitosAlpaso, aprendió conmigo. Me escribió: vende la mitad y duerme la cuarta parte.", "Nube Oscura cena gratis en su local y encima le da órdenes. Si vienen aquí, comen sopa. De pie."],
  Romero: ["¿Sabes qué le hicieron firmar a Juan Chonguito? Que las freidoras no se apagan nunca. ¡Nunca! Así le va: un susto por turno."],
  Laurel: ["Las verduras de la granja del río llegaban al LomitosAlpaso brillando. Las últimas daban pena. Las piqué llorando de verdad."],
  Pimienta: ["Yo quería trabajar en el LomitosAlpaso Juan Chonguito. Es top. Pero sus dueños nuevos cierran las salidas con cadena. Aquí se cocina con la puerta abierta."],
  Parra: ["Evilla quiso comprarme las viñas para poner surtidores. Les di a probar un vino. El malo."],
  Corcho: ["Un camión de la Fundidora preguntó por dónde se vacía «una cosita» en el río. Le señalé la carretera de vuelta."],
  Chispa: ["Los oí yo, junto al puente: «Si se quema solo, el terreno sale barato». Eran de Nube Oscura. Corrí a contárselo a Lola."],
  Pepa: ["Guardo comida para la gente de la gasolinera. Dieciséis horas de turno y el bocadillo se lo descuentan. ¡Se lo descuentan!"],
  Miga: ["Le mando pan a Juan Chonguito los jueves. Me devuelve la cesta con un lomito y una nota: «Aguantamos»."],
  Tomás: ["Estoy leyendo el informe ambiental de Nube Oscura. Es ficción. Y de la mala."],
  Bruma: ["El río cambió de voz. Antes decía «shhh». Ahora carraspea."],
  Tino: ["Aprendí «vertido». Es cuando alguien tira algo y hace como que no fue. No me gusta esa palabra."],
  Rita: ["Pinté el río y usé naranja. No quería. Es que bajaba naranja."],
  // ---------------------------------------------- sendero y bosque antiguo
  Alba: ["Fotografío martines pescadores. Este año, la mitad. Más arriba está la granja, y más arriba, la Fundidora. Suma tú."],
  Encino: ["Cada mes denuncio el vertido de la Fundidora. Cada mes se «pierde» la denuncia. Ya las entrego de tres en tres."],
  Luz: ["Me ofrecieron un sueldo por retratar el futuro centro de datos de Nube Oscura. Pregunté dónde irían los árboles. Colgaron."],
  Nilo: ["Encontré un pez triste. Alba dice que los peces no lloran porque ya están mojados."],
  Presa: ["Hago diques para frenar lo que baja. Con ramas no se para una fundidora. Pero se para un poco."],
  Dique: ["Analicé el agua: hierro, zinc y muy poca vergüenza. Llevan la firma de la Fundidora de Evilla."],
  Moka: ["Uno de Evilla vio mi foto del bosque antiguo y dijo: «Qué buen sitio para aparcar camiones». Borré su contacto."],
};

/** Reglamento de Nube Oscura, clavado en el tablón de los pasillos. */
export const POLICIES = [
  "Norma 1: el fuego no es excusa para llegar tarde a la reunión del fuego.",
  "Norma 3: los extintores se guardan bajo llave. La llave, en el piso de al lado.",
  "Norma 7: se prohíbe mirar por la ventana. El bosque distrae.",
  "Norma 9: las salidas de emergencia son para emergencias rentables.",
  "Norma 12: quien denuncie un cable pelado paga el cable.",
  "Norma 18: el descanso dura cuatro minutos. Incluye ir, volver y arrepentirse.",
  "Norma 23: apagar luces, servidores o ilusiones requiere permiso. Las ilusiones, no.",
  "Norma 31: reciclar está permitido fuera del horario y del edificio.",
];
/** Papeles que se cuelan en la pantalla y en la mesa de juntas. */
export const BOARD_SLIDES = [
  "«Proyecto Forestal»: donde hay árboles, pone «espacio disponible». Le hago una foto.",
  "Flechas: Evilla paga, Nube Oscura construye, el río se calla. Falta una flecha: la nuestra.",
  "«Incendios al mes: 214. Objetivo: que no se note». Lo subrayaron en verde.",
  "«LomitosAlpaso Juan Chonguito: comprar cuando toque fondo». Debajo, treinta y dos cenas sin pagar.",
];
export const BOARD_NOTES = [
  "Un acta: «Se aprueba ahorrar en detectores. Se aprueba otra lámpara de araña».",
  "Un contrato con Evilla Corporativa. La letra pequeña es tan pequeña que da miedo. Habla del río.",
];
export const NUBE_MAILS = [
  "De: Nube Oscura. Asunto: Quejarse del humo cuenta como descanso.", "De: Nube Oscura. Asunto: Enhorabuena, este mes solo ardimos nueve veces.",
  "De: Evilla Corporativa. Asunto: ¿Ya está vacío el bosque? Tenemos prisa.", "De: Juan Chonguito. Asunto: Factura 32. Con todo respeto y ya sin tanto.",
  "De: la granja del río. Asunto: Los peces vuelven a flotar. ¿Alguien lee esto?",
];
export const NUBE_WORK = {
  classic: ["Nube Oscura pregunta por qué paramos. Le mando una foto del techo.", "Guardo este informe del Forestal en dos sitios. Por si uno arde. O por si lo queman."],
  corporate: ["Hoy salgo a mi hora. Es broma. Ja. Ja. Vuelvo a la silla.", "¿Oyes el teléfono? Yo tampoco. Llevo tres años sin oírlo.", "Me han puesto un aviso por respirar entre correos.", "Nos multaron otra vez por no cumplir la norma. Lo celebran con canapés."],
  executive: ["Preparo la sala para Evilla. Doce copas, doce puros y ningún detector de humo.", "Que manden más gente al piso quince. Siempre hay más gente. Eso dicen aquí arriba.", "Tachan nombres con pluma de oro. Yo limpio la tinta."],
};
export const NUBE_CAREFREE = ["Papá dice que el Forestal quedará precioso sin Forestal.", "La Fundidora es de unos amigos. El río, también. Bueno, casi.", "¿Pagar la cena en LomitosAlpaso? Tesoro, les hacemos publicidad.", "¿Normas contra incendios? Tenemos seguro. Las normas son para quien no lo tiene."];

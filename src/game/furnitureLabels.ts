import type { FurnitureKind } from "./level";

/** Nombres de los muebles que merece la pena ver de cerca en el inspector. */
export const FURNITURE_LABELS: Partial<Record<FurnitureKind, string>> = {
  streetpiano: "Piano del barrio", instruments: "Instrumentos", palm: "Palma chilena", lighthouse: "Faro", guardtower: "Torre de salvavidas", volleynet: "Red de vóley", digsite: "Excavación", sandcastle: "Castillo de arena", surfrack: "Tablas de surf", beachspot: "Toalla y quitasol", rowboat: "Bote de pesca", driftwood: "Tronco de mar", flagpost: "Banderas del mar", rescuetank: "Estanque de rescate",
  bodega: "Bodega", homedoor: "Puerta", labfront: "Laboratorio Nube Oscura", burrow: "Madriguera", flasks: "Mesón de química", cloudtank: "Máquina de nubes", hutch: "Litera de conejos",
  clothesrack: "Perchero", mannequin: "Maniquí", extrack: "ExtintoresXL", bookwall: "Estante de libros", schooldesk: "Pupitre", blackboard: "Pizarra", medbed: "Camilla", medshelf: "Remedios", arcadebox: "Máquina de juegos", bigscreen: "Pantalla", cineseats: "Butacas", popcorn: "Cabritas", sushibar: "Barra de sushi", frontdesk: "Mostrador", mailboxes: "Buzones", propboard: "Casas en venta", pool: "Piscina", playground: "Juegos infantiles", dreamhoop: "Atrapasueños",
  storefront: "Local del centro", xtower: "Edificio X", cityblock: "Edificio vecino", laundry: "Lavadoras", jewels: "Vitrina de joyas", gadgets: "Estante de aparatos", flowerstand: "Puesto de flores", tirerack: "Repuestos", pcdesk: "Computador del cibercafé", burgerbar: "Barra de hamburguesas", firetruck: "Carro bomba", drillpad: "Bandeja de práctica", drillboard: "Pizarra de desafíos", metro: "Boca de Metro",
  desk: "Escritorio", chair: "Silla", table: "Mesa", sofa: "Sofá", shelf: "Estantería", cabinet: "Archivador", plant: "Planta", cooler: "Dispensador de agua",
  printer: "Impresora", rack: "Servidores", counter: "Cocina", fridge: "Nevera", cart: "Carrito", tank: "Tanque de combustible", ingot: "Taller de metal", lamp: "Lámpara",
  fireplace: "Chimenea", bunk: "Litera", trophies: "Vitrina de trofeos", campmap: "Mapa del campamento",
  tree: "Árbol", pine: "Pino", log: "Tronco", stump: "Tocón", rock: "Roca", tent: "Carpa", cabin: "Casona", grill: "Asador", campfire: "Fogata", crate: "Cajas", arch: "Arco de entrada",
  picnic: "Mesa de pícnic", target: "Diana", canoe: "Canoa", fishing: "Puesto de pesca", tower: "Mirador",
  crossing: "Puente de troncos", hop: "Losas de salto", ring: "Aro de piedra", araucaria: "Araucaria", bigpine: "Pino gigante", oak: "Roble gigante",
  lodge: "Cabaña", vine: "Vides", cask: "Barrica", longtable: "Mesa larga", carrots: "Zanahorias", fruittree: "Árbol frutal", well: "Pozo", scarecrow: "Espantapájaros", stall: "Puesto de la huerta", signpost: "Cartel", pot: "Olla gigante",
  blanket: "Manta de pícnic", court: "Cancha de tenis", quilt: "Colcha de mirar nubes", gallery: "Puesto de arco", snailtrack: "Pista de caracoles", birdhouse: "Casita de pájaros", hive: "Colmena", plot: "Bancal", tools: "Herramientas de jardín",
  perch: "Percha de Felipito", pingpong: "Mesa de ping-pong", teaset: "Mesita de té", homefit: "Cabaña", homerug: "Alfombra", chesterfield: "Sillón", bath: "Bañera", shower: "Ducha", toilet: "Inodoro", sink: "Lavabo", stove: "Fogones", piano: "Piano", gold: "Figura dorada", treadmill: "Cinta de correr", weights: "Pesas", nightstand: "Mesita de noche", cot: "Cama", guestbed: "Cama grande", terrarium: "Terrario",
  range: "Fogones", fryer: "Freidora", woodoven: "Horno de leña", prep: "Mesa de trabajo", diner: "Mesa del comedor", lids: "Tapas", menuboard: "Pizarra del menú", coffeebar: "Barra de café",
  serverbank: "Fila de servidores", breaker: "Interruptor de fila", ups: "Armario de baterías", chiller: "Climatizador", genset: "Generador", controldesk: "Puesto de control", screenwall: "Pantalla gigante", accessgate: "Control de acceso",
  furnace: "Horno", ladle: "Cuchara de colada", mold: "Molde", crane: "Grúa puente", scrap: "Viruta metálica", sawbench: "Sierra de metal", suitrack: "Equipo de protección", anvil: "Yunque", quench: "Tina de templar", forgefire: "Fragua", archive: "Archivador", maquette: "Maqueta del Forestal",
  home: "Casa del barrio", windmill: "Molino de viento", solar: "Panel solar", haybale: "Fardo de paja", netpost: "Red del arroyo", mural: "Mural del barrio", market: "Puesto del mercado", greenhouse: "Invernadero", compost: "Compostera", dish: "Antena", telescope: "Telescopio", slag: "Montón de escoria", minecart: "Vagoneta", belltower: "Campanario",
  snackcart: "Carrito de sopaipillas", dam: "Presa", cliff: "Roca", powerhouse: "Central hidroeléctrica", pylon: "Torre de alta tensión", transformer: "Transformador", turbine: "Aerogenerador", lookout: "Banco mirador", stretchbar: "Barras para estirar", waterplant: "Planta de agua",
  shopfront: "Minimarket de Eucalipto", garagefront: "Taller de Chispita", dinerfront: "LomitosAlpaso", datafront: "Nube Oscura", forgefront: "La Fundidora", streetlamp: "Farola", flowerbed: "Arriate", fountain: "Fuente", parasol: "Mesa con sombrilla", busgarden: "Autobús jardín", fibertree: "Árbol de fibra", gearflower: "Flor de chatarra", bunting: "Guirnalda",
  pump: "Surtidor", car: "Coche", lift: "Elevador del taller", sandbin: "Cajón de arena", estop: "Parada de emergencia", freezer: "Nevera del minimarket", gondola: "Góndola", till: "Caja",
  gascage: "Jaula de bombonas", dumpster: "Contenedor", panel: "Tablero eléctrico", drums: "Bidones", workbench: "Banco de trabajo", tires: "Neumáticos", washer: "Rodillo de lavado", vacuum: "Aspiradora",
  charger: "Cargador eléctrico", tanker: "Camión cisterna", truck: "Camión de reparto", busstop: "Parada de bus", totem: "Cartel de precios", motorbike: "Moto",
};
export const CABIN_FURNITURE_KINDS: FurnitureKind[] = [
  "desk", "chair", "table", "sofa", "shelf", "cabinet", "plant", "cooler", "printer", "rack", "counter", "fridge", "cart", "tank", "ingot", "lamp", "fireplace", "bunk", "trophies", "campmap",
];

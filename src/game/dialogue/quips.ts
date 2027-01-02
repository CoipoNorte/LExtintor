/** Ocurrencias bajo el nombre del lugar, mientras se abre el telón. */
export const QUIPS: readonly string[] = [
  "Girando las sillas hacia la pizarra…",
  "Contando extintores. Otra vez. Da distinto.",
  "Despertando al cerro. Pide cinco minutos.",
  "Enrollando la manguera. Ganó la manguera.",
  "Pidiéndole permiso al gato.",
  "Buscando el casco. Estaba puesto.",
  "Planchando el humo.",
  "Calentando el café. Con supervisión.",
  "Ensayando la cara de calma.",
  "Recogiendo lo que se le cayó a Nube Oscura.",
  "Preguntando por la salida, por si acaso.",
  "Abrochando el segundo botón. El primero renunció.",
];
let at = Math.floor(Math.random() * QUIPS.length);
/** Una distinta cada vez, hasta dar la vuelta. */
export const nextQuip = () => QUIPS[at = (at + 1) % QUIPS.length];

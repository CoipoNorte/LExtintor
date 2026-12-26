/** Lo que dice quien prueba su propia receta, de peor a mejor. Para traducir, basta este archivo. */
export type Dish = "coffee" | "matcha" | "soup" | "sandwich";
/** 0 flojo, 1 pasable, 2 bueno, 3 perfecto. */
export type Taste = 0 | 1 | 2 | 3;

export const TASTING: Record<Dish, readonly [readonly string[], readonly string[], readonly string[], readonly string[]]> = {
  coffee: [
    ["Puaj… Sabe a lunes mojado.", "Mmm… ¿Esto era café o agua de fregar?", "Está… caliente. Eso sí."],
    ["Se deja beber. Con una galleta, mejora.", "No está mal. Tampoco le escribiría una carta.", "Le falta algo. Quizá otro intento."],
    ["¡Qué rico! Ya me siento más despierto que un búho.", "Mmm, suave y calentito. Este lo repito.", "¡Buen café! Huele a mañana tranquila."],
    ["¡Oh! Este café merece su propia estatua.", "¡Perfecto! Hasta mis orejas están contentas.", "No me hablen. Estoy viviendo un momento con esta taza."],
  ],
  matcha: [
    ["Uf… Es como lamer un jardín. Uno con grumos.", "Verde está. Rico… eso ya es otra conversación.", "Mis bigotes han pedido explicaciones."],
    ["Sabe a césped amable. Me vale.", "Un poco amargo, pero con buenas intenciones.", "No está mal. La próxima vez, más baile al batir."],
    ["¡Mmm! Cremoso y suave, como una siesta.", "¡Qué rico! Sabe a bosque después de llover.", "Muy bueno. Hasta la flor parece orgullosa."],
    ["¡Qué maravilla! Oigo campanitas y no hay campanas.", "Es perfecto. Flora, tenemos que hablar de poner un puesto.", "Un sorbo y ya perdoné a todos los mosquitos."],
  ],
  soup: [
    ["Mmm… Agua con recuerdos de verdura.", "Está… crujiente. La sopa no debería crujir.", "Creo que he mordido un trozo de cuchara."],
    ["Calienta la barriga. Hoy, con eso basta.", "Sopa de trozos grandes. Muy grandes.", "Le falta sal y le sobra zanahoria. Se come."],
    ["¡Qué sopa más rica! Sabe a casa.", "Mmm, cada cucharada trae algo distinto.", "¡Buenísima! ¿Queda más en la olla?"],
    ["¡Increíble! Cazuela, escóndete, que te quito el puesto.", "Esta sopa abraza por dentro. ¡Otra ración!", "¡Perfecta! Voy a beberme hasta el plato."],
  ],
  sandwich: [
    ["Es pan. Con aire. Aire del bueno, eso sí.", "Un bocado y se acabó. Ha sido breve.", "¿Dónde está el relleno? ¿Hola?"],
    ["No está mal. Se le cae todo, pero no está mal.", "Rico, aunque pide una capa más. O cinco.", "Cumple. La barriga ha dejado de protestar."],
    ["¡Ñam! Cada mordisco sabe diferente.", "¡Qué bueno! Necesito dos servilletas y una siesta.", "Mmm, crujiente por fuera y enorme por dentro."],
    ["¡El mejor sándwich de mi vida! No cabe en la boca, pero sí en el corazón.", "¡Ñam, ñam! Garbanzo no puede enterarse de esto.", "Esto no es un sándwich. Es una montaña deliciosa."],
  ],
};
/** Nota de la receta según tres marcas. */
export const tasteOf = (value: number, marks: readonly [number, number, number]) => marks.filter((mark) => value >= mark).length as Taste;

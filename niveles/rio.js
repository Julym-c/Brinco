/*
 * Nivel 3 · El río
 * Cruzar un río sin fondo saltando de plataforma móvil (M) en plataforma móvil.
 * Al final, un trampolín (T) te sube a la otra orilla, donde está la meta.
 *
 *   @ inicio   # suelo   o moneda   C bandera de control   G meta
 *   M plataforma móvil (ocupa 3 casillas y recorre 4 más)   T trampolín
 *
 * Cómo está pensado:
 * - Tramo 1: una sola plataforma hace de barca entre la orilla y la primera
 *   isla. Se aprende a esperarla y a dejarse llevar.
 * - Tramos 2 y 3: tres plataformas seguidas, a distintas alturas. Todas se
 *   mueven a la vez, así que el hueco entre ellas es siempre de 3 casillas.
 * - Antes de cada tramo difícil hay una bandera de control (C).
 * - El trampolín está pegado a la pared de la otra orilla: si el bote es
 *   corto, vuelves a caer en él y no al agua. Manteniendo el salto, sube más.
 *   Las monedas en columna enseñan hacia dónde ir.
 * - Todo lo que hay que alcanzar se ve en pantalla antes de saltar.
 */
Juego.registrarNivel({
  nombre: "El río",
  tema: {
    cielo: ["#0A1F3A", "#164E73"], // noche sobre el río, azul oscuro
    // Las olas del fondo son azules, no verdes: así no parecen suelo que se
    // pueda pisar. Lo único verde es la hierba de lo que sí se pisa.
    montes: ["#113A5E", "#0E4A6B"],
    tierra: "#5A4632",
    hierba: "#8FD694", // verde claro: el borde de cada isla se ve bien
    madera: "#D9A066",
    jugadora: "#FFD23F", // amarillo: resalta sobre el azul y el verde
  },
  mapa: [
    "......................................................................................",
    "......................................................................................",
    "......................................................................................",
    "....................................................................o...ooo...........",
    "................................................................................G.....",
    "....................................................................o.################",
    "......................................................................################",
    ".....................................................ooo............o.################",
    "....ooo......................ooo...................M..................################",
    "...........................M..........................................################",
    "..@........ooo....C.......................C..M...........M.......C..T.################",
    "#########M......#####M...........M......#####...................######################",
    "#########.......#####...................#####...................######################",
    "#########.......#####...................#####...................######################",
    "#########.......#####...................#####...................######################",
  ],
});

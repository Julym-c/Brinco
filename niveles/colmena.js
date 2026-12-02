/*
 * Nivel 4 · La colmena
 * El nivel para practicar con el enemigo (E): pasillos estrechos de cera
 * llenos de bichos. Para pasar hay que saltarles encima.
 *
 *   @ inicio   # suelo y paredes de cera   = plataforma   o moneda
 *   C bandera de control   G meta   E enemigo
 *
 * Cómo está pensado:
 *   1. Un enemigo solo, a cielo abierto, para calentar.
 *   2. Bandera y primer pasillo: dos enemigos, cada uno en su tramo.
 *   3. Bandera y colmena de dos pisos: arriba hay un enemigo, abajo dos y más
 *      monedas. Se puede ir por el piso que se quiera.
 *   4. Bandera y último enemigo antes de la meta.
 * Cada enemigo tiene su tramo cerrado con un escalón (#) de una casilla, que
 * se salta sin problema: así nunca hay dos juntos y siempre hay salida.
 * Las monedas están en el tramo de cada enemigo: se cogen tras pisarlo.
 * Los huecos son de 3 casillas.
 *
 * Colores: fondo oscuro de miel tostada para que destaquen el enemigo
 * (naranja con borde oscuro), el borde amarillo del suelo y la jugadora
 * (azul claro, un color muy distinto del naranja).
 */
Juego.registrarNivel({
  nombre: "La colmena",
  tema: {
    cielo: ["#1E1203", "#3A2306"], // interior de la colmena, casi negro
    montes: ["#2C1A05", "#3F2709"], // panales al fondo, oscuros
    tierra: "#B07424", // cera ámbar, más clara que el fondo
    hierba: "#FFC93C", // borde de miel: se ve bien sobre el fondo oscuro
    madera: "#FFE08A", // plataformas de cera clara
    jugadora: "#7FDBFF", // azul claro: nada que ver con el naranja del enemigo
  },
  mapa: [
    "..........................................................................................................................",
    "..........................................................................................................................",
    "........................................................................#####################.............................",
    "................................########################................#####################.............................",
    "................................########################..................................................................",
    "................................########################.......................ooo........................................",
    "...........................................................................#..........E...................................",
    ".............................................oooo.....................#######################..............ooo............",
    ".....ooo....................................======........................................................=====...........",
    "..............ooo.................oo..............................===....oo.........oo....................................",
    "..@........#.....E..#.......C...#.....E...#........E..#.........C....#.......E...#.......E...#.......C..#......E..#...G...",
    "#######################...#################################...##################################...#######################",
    "#######################...#################################...##################################...#######################",
    "#######################...#################################...##################################...#######################",
  ],
});

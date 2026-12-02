/*
 * Nivel 1 · Tutorial (lo hizo Carlos; ampliado con carteles).
 * Así se dibuja un nivel: cada letra es una casilla de 32 × 32 píxeles.
 *
 *   @ inicio   # suelo   = plataforma   o moneda   ^ pinchos
 *   C bandera de control   G meta   T trampolín   . aire
 *   E enemigo   M plataforma móvil   i cartel (su texto va en «carteles»)
 *
 * Partes: moverse y saltar → pinchos → bandera → trampolín → enemigos
 * → plataformas móviles → pausa y opciones. Cada cosa nueva sale primero en
 * un sitio seguro (el enemigo, en un corral llano; la plataforma móvil, sobre
 * un hueco poco profundo) y después se practica. Antes de cada parte nueva
 * hay una bandera de control. El hueco de detrás del trampolín no tiene
 * pinchos: si botas poco y caes, sales saltando.
 */
Juego.registrarNivel({
  nombre: "Tutorial",
  // Un texto por cada cartel (i), en orden de izquierda a derecha.
  // {izquierda}, {derecha} y {saltar} se cambian por las teclas elegidas.
  carteles: [
    "Muévete con {izquierda} y {derecha}. Salta con {saltar}: cuanto más rato la pulses, más alto saltas.",
    "Los pinchos quitan una vida: sáltalos. Si te atascas, pulsa R para volver a la última bandera.",
    "Toca la bandera: si te caes, volverás aquí.",
    "Esto morado es un trampolín: cae encima con {saltar} pulsado y subirás muy alto, hasta las monedas. Si caes al hueco, no pasa nada: sal saltando.",
    "Este bicho con dientes es un enemigo. Si te toca de lado, pierdes una vida. Si le saltas encima, desaparece. Prueba desde el muro.",
    "Esta tabla es una plataforma móvil: súbete y te lleva. Este hueco es poco profundo, así que puedes probar sin miedo.",
    "Pulsa Esc para hacer una pausa. En la pausa también puedes saltarte un nivel si se te atraganta.",
    "En la pausa, Opciones te deja cambiar las teclas, jugar en modo lento, tener más vidas y reducir el movimiento.",
  ],
  mapa: [
    "........................................................................................................................................",
    "........................................................................................................................................",
    "........................................................................................................................................",
    ".............................................o.o.o......................................................................................",
    "............................................=======.....................................................................................",
    "........................................................................................................................................",
    "........................................................................................................................................",
    ".........................ooo............................................................................................................",
    "........................=====........................ooo...........................oooo.................................................",
    "..........ooo..###...............................................................................................ooo....................",
    "..@.i..........###..i.^^^........i.C........iT........^..........C.i..#...E...#...E....E..#...C.i.......................C.i...i....G....",
    "######...####################....######...#####....########...######################################M......####M......##################",
    "######...####################....######...#####....########...#################################################.......##################",
    "######^^^####################^^^^######^^^#################^^^#################################################^^^^^^^##################",
  ],
});

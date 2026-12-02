# Guía del motor de Brinco

Todo lo que se puede hacer sin tocar el motor. Claude Code la lee para saber
cómo añadir cosas, así que no hace falta que la entendáis entera.

## Un nivel

```js
Juego.registrarNivel({
  nombre: "La cueva",
  tema: {
    cielo: ["#1B1F3B", "#3B2F5B"], // degradado del fondo, de arriba a abajo
    montes: ["#2E2A4F", "#24203F"], // las dos capas de montañas
    tierra: "#4A3B6B",
    hierba: "#8E7CC3",
    madera: "#B08968",
    jugadora: "#FFD23F",
  },
  mapa: [
    "..........................",
    "..@.......o.o.....T....G..",
    "#####...#######..#########",
  ],
});
```

Cada letra del mapa es una casilla de 32 × 32 píxeles. La jugadora salta unas
4 casillas de alto y unas 5 de largo con carrerilla.

| Letra | Qué es |
|---|---|
| `@` | Inicio |
| `#` | Suelo |
| `=` | Plataforma que se atraviesa desde abajo |
| `o` | Moneda |
| `^` | Pinchos |
| `C` | Bandera de control: si te caes, vuelves aquí |
| `G` | Meta |
| `T` | Trampolín (mecánica de ejemplo) |
| `E` | Enemigo que patrulla: tocarlo de lado quita una vida; saltarle encima lo quita |
| `M` | Plataforma móvil: ocupa 3 casillas y recorre 4 a la derecha (déjalas con aire) |
| `i` | Cartel: al acercarte enseña un texto (ver «Carteles con texto») |
| `.` | Aire |

## Carteles con texto

Pon una `i` en el mapa donde quieras un cartel, y escribe los textos en la
lista `carteles` del nivel, **en el orden en que salen en el mapa de izquierda a
derecha** (el primero de la lista es el cartel de más a la izquierda).

```js
Juego.registrarNivel({
  nombre: "Mi nivel",
  carteles: [
    "Salta con {saltar}.",       // el cartel de más a la izquierda
    "Cuidado con los pinchos.",  // el siguiente
  ],
  mapa: [
    "..@..i.......i......G..",
    "#######################",
  ],
});
```

- Al acercarse la jugadora, el texto sale en un recuadro grande arriba (o abajo,
  si arriba la taparía) y se lee al lector de pantalla.
- `{izquierda}`, `{derecha}` y `{saltar}` se cambian por las teclas que tenga
  elegidas la jugadora en Opciones.
- Textos cortos: una o dos frases.

## Una mecánica nueva (una letra nueva)

```js
Juego.registrarElemento("M", {
  solido: true, // la jugadora la puede pisar
  crear: (x, y) => ({ x, y, w: 96, h: 12, origen: x, t: 0 }),
  actualizar(cosa, dt) {
    cosa.t += dt;
    cosa.x = cosa.origen + Math.sin(cosa.t * 1.5) * 64; // va y viene
  },
  dibujar(ctx, cosa) {
    ctx.fillStyle = "#C98A4B";
    ctx.fillRect(cosa.x, cosa.y, cosa.w, cosa.h);
  },
});
```

- `crear(x, y)` devuelve el tamaño (`w`, `h`) y los datos propios.
- `actualizar(cosa, dt, Juego)` se llama en cada fotograma (`dt` en segundos).
- `tocar(cosa, jugadora, Juego)` se llama cuando la jugadora la toca.
- `dibujar(ctx, cosa, t, Juego)` dibuja con el canvas 2D (`t` = segundos desde el inicio).
- `solido: true` hace que se pueda pisar y que la jugadora se mueva con ella.
- `unaDireccion: true` hace que, además, se atraviese desde abajo.
- `cosa.viva = false` la quita del nivel.

## Cosas útiles

| Qué | Cómo |
|---|---|
| Hacer que la jugadora salte | `Juego.saltar(fuerza)` (por defecto `Juego.ajustes.salto`) |
| Perder una vida | `Juego.morir()` |
| Terminar el nivel | `Juego.ganar()` |
| Sumar monedas | `Juego.sumarMonedas(n)` |
| Sonido | `Juego.sonido("salto" \| "moneda" \| "muerte" \| "meta" \| "rebote" \| "golpe")` |
| Sonido con subtítulo propio | `Juego.sonido("golpe", "¡Crac! (rama rota)")` |
| Avisar al lector de pantalla | `Juego.anunciar("Has cogido la llave")` |
| ¿Hay que moverse menos? | `Juego.ajustes.reducirMovimiento` (`true` o `false`) |
| ¿Está pulsada una acción? | `Juego.pulsa("izquierda" \| "derecha" \| "saltar")` |
| Vidas que quedan | `Juego.vidas` (`Infinity` si son sin límite) |
| Partículas | `Juego.particulas(x, y, "#color", cantidad)` |
| ¿Se tocan dos cajas? | `Juego.chocan(a, b)` |
| Qué letra hay en una casilla | `Juego.casilla(columna, fila)` |
| La jugadora | `Juego.jugadora` → `x`, `y`, `w`, `h`, `vx`, `vy`, `enSuelo`, `mira` (1 o -1) |
| Las teclas pulsadas | `Juego.teclas.KeyE`, `Juego.teclas.ShiftLeft`… (para moverse y saltar, mejor `Juego.pulsa`) |
| Todas las cosas del nivel | `Juego.cosas` |

## Ajustes (cambian cómo se siente el juego)

```js
Juego.ajustes.saltosExtra = 1; // doble salto
Juego.ajustes.velocidad = 320; // corre más
Juego.ajustes.gravedad = 1800; // flota más
```

Ojo: los ajustes afectan a todos los niveles. Si un poder es solo para vuestro
nivel, cambiadlo en el evento `nivel` y devolvedlo al valor de antes al salir.

## Eventos

```js
Juego.al("nivel", (nivel) => {}); // empieza un nivel
Juego.al("salto", (jugadora) => {});
Juego.al("aterrizar", (jugadora) => {});
Juego.al("moneda", (moneda) => {});
Juego.al("muerte", (jugadora) => {});
Juego.al("meta", (nivel) => {});
Juego.al("sinVidas", (nivel) => {}); // se acabaron las vidas (solo con vidas limitadas)
Juego.al("fotograma", (dt) => {}); // cada fotograma mientras se juega
```

## Accesibilidad: lo que tiene que respetar vuestra mecánica

La jugadora puede cambiar estas cosas en el menú **Opciones** (desde el título o
la pausa). Se guardan en el navegador. Vuestro código **las consulta, pero no
las cambia**:

| Opción | Dónde se lee | Qué hacer en vuestra mecánica |
|---|---|---|
| Reducir movimiento | `Juego.ajustes.reducirMovimiento` | Si es `true`, nada de temblores, balanceos ni destellos de adorno. Lo que se mueve porque es parte del juego (una plataforma que va y viene) sí se mueve. |
| Controles | `Juego.ajustes.controles` | Usad `Juego.pulsa("saltar")` en vez de mirar `Juego.teclas.Space`: así funciona con las teclas que haya elegido la jugadora. |
| Velocidad del juego | `Juego.ajustes.ritmo` | Nada: el `dt` que os llega ya va más lento. Usad siempre `dt` para mover cosas. |
| Vidas | `Juego.ajustes.vidasPorNivel` | Nada: llamad a `Juego.morir()` y el motor se encarga. |
| Subtítulos | `Juego.ajustes.subtitulos` | Nada: `Juego.sonido` ya los muestra. Si vuestro sonido significa algo nuevo, pasadle un subtítulo: `Juego.sonido("rebote", "¡Ñiec! (muelle)")`. |

Por defecto, «reducir movimiento» sigue lo que pide el sistema
(`prefers-reduced-motion`), y la jugadora lo puede cambiar a mano.

```js
dibujar(ctx, cosa, t, J) {
  const balanceo = J.ajustes.reducirMovimiento ? 0 : Math.sin(t * 4) * 3;
  ctx.fillRect(cosa.x, cosa.y + balanceo, cosa.w, cosa.h);
},
```

### Avisos para el lector de pantalla

`Juego.anunciar("texto")` hace que el lector de pantalla lo lea en voz alta
sin mover el foco. El motor ya anuncia: nivel empezado, monedas, vida perdida,
sin vidas, nivel superado y fin del juego. Usadlo para lo importante que pase en
vuestra mecánica y que solo se vea (por ejemplo, «Se ha abierto la puerta»).
Frases cortas, y no en cada fotograma.

## Probar solo vuestro nivel

Abrid `index.html#nivel=3` para saltar directamente al nivel 3 (contando el
tutorial como el 1).

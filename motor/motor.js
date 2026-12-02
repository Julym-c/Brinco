/*
 * BRINCO · el motor del juego
 *
 * Este archivo es de todo el equipo: no lo cambiéis sin avisar a Carlos.
 * Para añadir cosas al juego no hace falta tocarlo. Las escuadras usan:
 *
 *   Juego.registrarNivel({ nombre, mapa, tema })   → añade un nivel
 *   Juego.registrarElemento("T", { ... })          → añade una mecánica nueva
 *   Juego.al("evento", fn)                         → reacciona a lo que pasa
 *   Juego.ajustes                                  → gravedad, velocidad, salto…
 *   Juego.jugadora                                 → posición y velocidad
 *   Juego.sonido("salto")                          → efectos de sonido
 *   Juego.particulas(x, y, color, cantidad)        → explosión de partículas
 *   Juego.morir()  Juego.ganar()                   → acaba la vida o el nivel
 *   Juego.anunciar("texto")                        → lo lee el lector de pantalla
 *   Juego.pulsa("saltar")                          → ¿está pulsada esa acción?
 *
 * Eventos: "nivel", "salto", "aterrizar", "moneda", "muerte", "meta",
 * "sinVidas", "fotograma".
 * Las opciones de accesibilidad (menú Opciones) están en motor/opciones.js.
 * La guía completa, con ejemplos, está en GUIA.md.
 */
(function () {
  const T = 32; // tamaño de una casilla del mapa, en píxeles
  const ANCHO = 960;
  const ALTO = 540;

  const lienzo = document.getElementById("lienzo");
  const ctx = lienzo.getContext("2d");

  const TEMA_BASE = {
    cielo: ["#7FD3FF", "#D9F3FF"],
    montes: ["#9FD6A8", "#6DBA80"],
    tierra: "#7A4B2A",
    hierba: "#5BC04A",
    madera: "#C98A4B",
    jugadora: "#FF5A5F",
  };

  const Juego = (window.Juego = {
    T,
    ANCHO,
    ALTO,
    niveles: [],
    elementos: {},
    oyentes: {},
    ajustes: {
      gravedad: 2300,
      velocidad: 270,
      aceleracion: 2600,
      friccion: 3000,
      salto: 760,
      saltosExtra: 0, // pon 1 para doble salto
      coyote: 0.1, // segundos para saltar después de dejar el suelo
      memoriaSalto: 0.12, // segundos que se recuerda una pulsación de salto

      // Opciones de accesibilidad: las cambia la jugadora en el menú Opciones
      // (motor/opciones.js) y se guardan en el navegador. Consultadlas, no las
      // cambiéis desde un nivel.
      ritmo: 1, // velocidad del juego: 1 normal, 0.7 lenta, 0.5 muy lenta
      vidasPorNivel: 0, // 0 = sin límite (nunca se acaba la partida)
      reducirMovimiento: false, // true = nada de temblores, partículas ni paralaje
      subtitulos: false, // true = texto en pantalla cuando suena algo
      controles: {
        izquierda: ["ArrowLeft", "KeyA"],
        derecha: ["ArrowRight", "KeyD"],
        saltar: ["Space", "ArrowUp", "KeyW"],
      },
    },
    estado: "titulo", // titulo · jugando · pausa · nivelSuperado · sinVidas · fin
    nivelActual: 0,
    monedas: 0,
    muertes: 0,
    vidas: Infinity, // vidas que quedan en este nivel
    tiempo: 0,
    jugadora: null,
    cosas: [],
    mapa: [],
    tema: TEMA_BASE,
    camara: { x: 0, y: 0 },
    teclas: {},
  });

  // --- API para las escuadras ---------------------------------------------

  Juego.registrarNivel = function (nivel) {
    Juego.niveles.push(nivel);
  };

  Juego.registrarElemento = function (caracter, definicion) {
    Juego.elementos[caracter] = definicion;
  };

  Juego.al = function (evento, fn) {
    (Juego.oyentes[evento] = Juego.oyentes[evento] || []).push(fn);
  };

  Juego.emitir = function (evento, datos) {
    (Juego.oyentes[evento] || []).forEach((fn) => fn(datos));
  };

  // ¿Está pulsada alguna tecla de esta acción? ("izquierda", "derecha", "saltar")
  Juego.pulsa = function (accion) {
    return (Juego.ajustes.controles[accion] || []).some((codigo) => Juego.teclas[codigo]);
  };

  // --- Avisos para el lector de pantalla -----------------------------------

  // Cada aviso es un párrafo nuevo en una zona "aria-live": así no se pisan
  // dos avisos seguidos. Se borran solos al rato.
  Juego.anunciar = function (texto) {
    const zona = document.getElementById("avisos");
    if (!zona || !texto) return;
    const p = document.createElement("p");
    p.textContent = texto;
    zona.appendChild(p);
    setTimeout(() => p.remove(), 6000);
  };

  // Las monedas se anuncian juntas para no llenar de avisos al lector
  let monedasSinAnunciar = 0;
  let temporizadorMonedas = null;
  function anunciarMonedas(n) {
    monedasSinAnunciar += n;
    clearTimeout(temporizadorMonedas);
    temporizadorMonedas = setTimeout(() => {
      const cuantas = monedasSinAnunciar === 1 ? "Una moneda" : `${monedasSinAnunciar} monedas`;
      Juego.anunciar(`${cuantas}. Llevas ${Juego.monedas}.`);
      monedasSinAnunciar = 0;
    }, 800);
  }

  function textoVidas(n) {
    return n === 1 ? "1 vida" : `${n} vidas`;
  }

  // --- Sonido (sin archivos: se fabrica con el navegador) -----------------

  let audio = null;
  const SONIDOS = {
    salto: [520, 880, 0.12, "square"],
    moneda: [988, 1319, 0.1, "square"],
    muerte: [300, 80, 0.35, "sawtooth"],
    meta: [523, 1047, 0.5, "triangle"],
    rebote: [300, 1200, 0.18, "sine"],
    golpe: [180, 90, 0.12, "square"],
  };
  // Lo que se lee en pantalla cuando suena algo (si los subtítulos están activos)
  const SUBTITULOS = {
    salto: "¡Boing! (salto)",
    moneda: "¡Tilín! (moneda)",
    muerte: "¡Ay! (te has caído)",
    meta: "¡Tachán! (meta)",
    rebote: "¡Bounce! (rebote)",
    golpe: "¡Pum! (golpe)",
  };
  // Juego.sonido("nombre", "subtítulo opcional")
  Juego.sonido = function (nombre, subtitulo) {
    mostrarSubtitulo(subtitulo || SUBTITULOS[nombre] || nombre);
    try {
      audio = audio || new AudioContext();
      const [desde, hasta, dura, tipo] = SONIDOS[nombre] || SONIDOS.salto;
      const osc = audio.createOscillator();
      const vol = audio.createGain();
      osc.type = tipo;
      osc.frequency.setValueAtTime(desde, audio.currentTime);
      osc.frequency.exponentialRampToValueAtTime(hasta, audio.currentTime + dura);
      vol.gain.setValueAtTime(0.08, audio.currentTime);
      vol.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dura);
      osc.connect(vol).connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + dura);
    } catch (e) {
      /* sin sonido, sin drama */
    }
  };

  // Subtítulos: como mucho tres a la vez; cada uno dura poco más de un segundo
  function mostrarSubtitulo(texto) {
    const caja = document.getElementById("subtitulos");
    if (!caja || !Juego.ajustes.subtitulos) return;
    const ultimo = caja.lastElementChild;
    if (ultimo && ultimo.dataset.texto === texto) {
      // El mismo sonido otra vez: se suma en lugar de repetir la línea
      ultimo.dataset.veces = Number(ultimo.dataset.veces) + 1;
      ultimo.textContent = `${texto} ×${ultimo.dataset.veces}`;
      clearTimeout(ultimo.temporizador);
      ultimo.temporizador = setTimeout(() => ultimo.remove(), 1400);
      return;
    }
    const linea = document.createElement("p");
    linea.dataset.texto = texto;
    linea.dataset.veces = 1;
    linea.textContent = texto;
    caja.appendChild(linea);
    while (caja.children.length > 3) caja.firstElementChild.remove();
    linea.temporizador = setTimeout(() => linea.remove(), 1400);
  }

  // --- Partículas ------------------------------------------------------------

  const particulas = [];
  Juego.particulas = function (x, y, color, cantidad = 12) {
    if (Juego.ajustes.reducirMovimiento) return; // con movimiento reducido, sin explosiones
    for (let i = 0; i < cantidad; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 80 + Math.random() * 220;
      particulas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, vida: 0.6, color });
    }
  };

  // --- Mapa ------------------------------------------------------------------

  const SOLIDOS = "#";
  const PLATAFORMAS = "="; // se atraviesan desde abajo

  function casilla(cx, cy) {
    if (cy < 0) return ".";
    const fila = Juego.mapa[cy];
    if (!fila) return ".";
    return fila[cx] || ".";
  }
  Juego.casilla = casilla;

  function cargarNivel(indice) {
    const nivel = Juego.niveles[indice];
    Juego.nivelActual = indice;
    Juego.tema = Object.assign({}, TEMA_BASE, nivel.tema || {});
    Juego.mapa = nivel.mapa.map((fila) => fila.split(""));
    Juego.cosas = [];
    let inicio = { x: 2, y: 2 };
    Juego.mapa.forEach((fila, cy) => {
      fila.forEach((c, cx) => {
        if (c === "@") {
          inicio = { x: cx, y: cy };
          fila[cx] = ".";
        } else if (Juego.elementos[c]) {
          const def = Juego.elementos[c];
          const cosa = Object.assign(
            { x: cx * T, y: cy * T, w: T, h: T, tipo: c, def, viva: true },
            def.crear ? def.crear(cx * T, cy * T) : {}
          );
          Juego.cosas.push(cosa);
          fila[cx] = ".";
        }
      });
    });
    Juego.inicio = { x: inicio.x * T + 5, y: inicio.y * T + 4 };
    reaparecer();
    Juego.vidas = Juego.ajustes.vidasPorNivel || Infinity;
    Juego.tiempoNivel = 0;
    Juego.estado = "jugando";
    actualizarPantallas();
    lienzo.focus();
    const vidas = Number.isFinite(Juego.vidas) ? ` Tienes ${textoVidas(Juego.vidas)}.` : "";
    Juego.anunciar(`Nivel ${indice + 1} de ${Juego.niveles.length}: ${nivel.nombre}. ¡A jugar!${vidas}`);
    Juego.emitir("nivel", nivel);
  }
  Juego.cargarNivel = cargarNivel;

  function reaparecer() {
    Juego.jugadora = {
      x: Juego.inicio.x,
      y: Juego.inicio.y,
      w: 22,
      h: 28,
      vx: 0,
      vy: 0,
      enSuelo: false,
      mira: 1,
      coyote: 0,
      memoriaSalto: 0,
      saltosHechos: 0,
      estira: 1, // para la animación de estirarse y aplastarse
      sobre: null,
    };
    Juego.camara.x = Math.max(0, Juego.jugadora.x - ANCHO / 2);
  }

  // --- Acciones ---------------------------------------------------------------

  Juego.morir = function () {
    if (Juego.estado !== "jugando") return;
    const j = Juego.jugadora;
    Juego.muertes += 1;
    Juego.sonido("muerte");
    Juego.particulas(j.x + j.w / 2, j.y + j.h / 2, Juego.tema.jugadora, 24);
    Juego.emitir("muerte", j);
    Juego.vidas -= 1;
    if (Juego.vidas <= 0) {
      Juego.vidas = 0;
      Juego.estado = "sinVidas";
      actualizarPantallas();
      Juego.anunciar("Te has quedado sin vidas. Fin de la partida. Puedes repetir el nivel.");
      Juego.emitir("sinVidas", Juego.niveles[Juego.nivelActual]);
      return;
    }
    reaparecer();
    actualizarHud();
    Juego.anunciar(
      Number.isFinite(Juego.vidas)
        ? `Has perdido una vida. ${Juego.vidas === 1 ? "Te queda" : "Te quedan"} ${textoVidas(Juego.vidas)}.`
        : "Te has caído. Vuelves a intentarlo."
    );
  };

  Juego.ganar = function () {
    if (Juego.estado !== "jugando") return;
    const nivel = Juego.niveles[Juego.nivelActual];
    Juego.sonido("meta");
    Juego.emitir("meta", nivel);
    Juego.estado = Juego.nivelActual + 1 < Juego.niveles.length ? "nivelSuperado" : "fin";
    actualizarPantallas();
    if (Juego.estado === "fin") {
      Juego.anunciar(`¡${nivel.nombre} superado! ¡Lo has terminado todo! ${resumenPartida()}.`);
    } else {
      Juego.anunciar(`¡${nivel.nombre} superado! Siguiente: ${Juego.niveles[Juego.nivelActual + 1].nombre}.`);
    }
  };

  Juego.sumarMonedas = function (n = 1) {
    Juego.monedas += n;
    actualizarHud();
    anunciarMonedas(n);
  };

  Juego.saltar = function (fuerza) {
    const j = Juego.jugadora;
    j.vy = -(fuerza || Juego.ajustes.salto);
    j.enSuelo = false;
    j.coyote = 0;
    j.estira = 1.35;
  };

  // --- Colisiones ----------------------------------------------------------------

  function chocan(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  Juego.chocan = chocan;

  function solidosCerca(caja) {
    const lista = [];
    const x0 = Math.floor(caja.x / T) - 1;
    const x1 = Math.floor((caja.x + caja.w) / T) + 1;
    const y0 = Math.floor(caja.y / T) - 1;
    const y1 = Math.floor((caja.y + caja.h) / T) + 1;
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const c = casilla(cx, cy);
        if (SOLIDOS.includes(c)) lista.push({ x: cx * T, y: cy * T, w: T, h: T, unaDireccion: false });
        if (PLATAFORMAS.includes(c)) lista.push({ x: cx * T, y: cy * T, w: T, h: 10, unaDireccion: true });
      }
    }
    Juego.cosas.forEach((c) => {
      if (c.viva && c.def.solido) lista.push(Object.assign(c, { unaDireccion: !!c.def.unaDireccion }));
    });
    return lista;
  }

  function moverJugadora(dt) {
    const j = Juego.jugadora;
    const a = Juego.ajustes;
    const izq = Juego.pulsa("izquierda");
    const der = Juego.pulsa("derecha");
    const direccion = (der ? 1 : 0) - (izq ? 1 : 0);

    // Correr con aceleración y frenar con fricción
    if (direccion) {
      j.vx += direccion * a.aceleracion * dt;
      j.mira = direccion;
    } else {
      const freno = a.friccion * dt;
      j.vx = Math.abs(j.vx) <= freno ? 0 : j.vx - Math.sign(j.vx) * freno;
    }
    j.vx = Math.max(-a.velocidad, Math.min(a.velocidad, j.vx));

    // Salto con tiempo de coyote y memoria de pulsación
    j.coyote = j.enSuelo ? a.coyote : Math.max(0, j.coyote - dt);
    j.memoriaSalto = Math.max(0, j.memoriaSalto - dt);
    if (j.memoriaSalto > 0) {
      if (j.coyote > 0) {
        j.saltosHechos = 0;
        Juego.saltar();
        j.memoriaSalto = 0;
        Juego.sonido("salto");
        Juego.emitir("salto", j);
      } else if (j.saltosHechos < a.saltosExtra) {
        j.saltosHechos += 1;
        Juego.saltar(a.salto * 0.9);
        j.memoriaSalto = 0;
        Juego.sonido("salto");
        Juego.particulas(j.x + j.w / 2, j.y + j.h, "#FFFFFF", 8);
        Juego.emitir("salto", j);
      }
    }

    // Salto más corto si se suelta la tecla
    const saltando = Juego.pulsa("saltar");
    if (!saltando && j.vy < -200) j.vy += a.gravedad * 1.2 * dt;

    j.vy = Math.min(j.vy + a.gravedad * dt, 1400);

    // Si va encima de algo que se mueve, se mueve con ello
    if (j.sobre && j.sobre.dx) j.x += j.sobre.dx;

    // Mover en horizontal y resolver choques
    j.x += j.vx * dt;
    for (const s of solidosCerca(j)) {
      if (s.unaDireccion || !chocan(j, s)) continue;
      if (j.vx > 0) j.x = s.x - j.w;
      else if (j.vx < 0) j.x = s.x + s.w;
      j.vx = 0;
    }

    // Mover en vertical y resolver choques
    const yAntes = j.y;
    j.y += j.vy * dt;
    const estabaEnSuelo = j.enSuelo;
    j.enSuelo = false;
    j.sobre = null;
    for (const s of solidosCerca(j)) {
      if (!chocan(j, s)) continue;
      if (s.unaDireccion) {
        if (j.vy >= 0 && yAntes + j.h <= s.y + 4) {
          j.y = s.y - j.h;
          j.vy = 0;
          j.enSuelo = true;
          j.sobre = s;
        }
        continue;
      }
      if (j.vy > 0) {
        j.y = s.y - j.h;
        j.enSuelo = true;
        j.sobre = s;
      } else if (j.vy < 0) {
        j.y = s.y + s.h;
      }
      j.vy = 0;
    }
    if (j.enSuelo && !estabaEnSuelo) {
      j.estira = 0.7;
      Juego.emitir("aterrizar", j);
    }
    j.estira += (1 - j.estira) * Math.min(1, dt * 12);

    // Caerse del mapa
    if (j.y > Juego.mapa.length * T + 200) Juego.morir();
  }

  // --- Bucle --------------------------------------------------------------------

  let ultimo = performance.now();
  function bucle(ahora) {
    // El ritmo (opción «Velocidad del juego») frena todo por igual
    const dt = Math.min(0.033, (ahora - ultimo) / 1000) * Juego.ajustes.ritmo;
    ultimo = ahora;
    if (Juego.estado === "jugando") actualizar(dt);
    actualizarParticulas(dt);
    dibujar(ahora / 1000);
    requestAnimationFrame(bucle);
  }

  function actualizar(dt) {
    Juego.tiempo += dt;
    Juego.tiempoNivel += dt;
    Juego.cosas.forEach((c) => {
      const antes = { x: c.x, y: c.y };
      if (c.viva && c.def.actualizar) c.def.actualizar(c, dt, Juego);
      c.dx = c.x - antes.x;
      c.dy = c.y - antes.y;
    });
    moverJugadora(dt);
    const j = Juego.jugadora;
    Juego.cosas.forEach((c) => {
      if (!c.viva || !c.def.tocar) return;
      const margen = { x: j.x - 1, y: j.y - 1, w: j.w + 2, h: j.h + 2 };
      if (chocan(margen, c)) c.def.tocar(c, j, Juego);
    });
    Juego.emitir("fotograma", dt);

    // Cámara suave
    const anchoMapa = Math.max(...Juego.mapa.map((f) => f.length)) * T;
    const altoMapa = Juego.mapa.length * T;
    const objetivoX = Math.max(0, Math.min(anchoMapa - ANCHO, j.x - ANCHO * 0.4));
    const objetivoY = Math.max(0, Math.min(altoMapa - ALTO, j.y - ALTO * 0.55));
    Juego.camara.x += (objetivoX - Juego.camara.x) * Math.min(1, dt * 6);
    Juego.camara.y += (objetivoY - Juego.camara.y) * Math.min(1, dt * 6);
    if (Math.floor(Juego.tiempo * 10) % 2 === 0) actualizarHud();
  }

  function actualizarParticulas(dt) {
    for (let i = particulas.length - 1; i >= 0; i--) {
      const p = particulas[i];
      p.vida -= dt;
      p.vy += 900 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.vida <= 0) particulas.splice(i, 1);
    }
  }

  // --- Dibujo ---------------------------------------------------------------------

  function dibujar(t) {
    const tema = Juego.tema;
    const cielo = ctx.createLinearGradient(0, 0, 0, ALTO);
    cielo.addColorStop(0, tema.cielo[0]);
    cielo.addColorStop(1, tema.cielo[1]);
    ctx.fillStyle = cielo;
    ctx.fillRect(0, 0, ANCHO, ALTO);

    // Montes al fondo, que se mueven más despacio (paralaje).
    // Con movimiento reducido se quedan quietos.
    const paralaje = Juego.ajustes.reducirMovimiento ? 0 : 1;
    [0.2, 0.45].forEach((lento, i) => {
      ctx.fillStyle = tema.montes[i];
      ctx.beginPath();
      ctx.moveTo(0, ALTO);
      for (let x = 0; x <= ANCHO; x += 20) {
        const mundo = x + Juego.camara.x * lento * paralaje;
        const alto = 120 + i * 60 + Math.sin(mundo / (160 - i * 50)) * (40 + i * 10) + Math.sin(mundo / 57) * 12;
        ctx.lineTo(x, ALTO - alto);
      }
      ctx.lineTo(ANCHO, ALTO);
      ctx.fill();
    });

    if (!Juego.mapa.length) return;
    ctx.save();
    ctx.translate(-Math.round(Juego.camara.x), -Math.round(Juego.camara.y));

    // Casillas
    const x0 = Math.floor(Juego.camara.x / T) - 1;
    const x1 = x0 + Math.ceil(ANCHO / T) + 2;
    const y0 = Math.floor(Juego.camara.y / T) - 1;
    const y1 = y0 + Math.ceil(ALTO / T) + 2;
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const c = casilla(cx, cy);
        const x = cx * T;
        const y = cy * T;
        if (c === "#") {
          ctx.fillStyle = tema.tierra;
          ctx.fillRect(x, y, T, T);
          ctx.fillStyle = "rgba(0,0,0,0.08)";
          ctx.fillRect(x + 6, y + 14, 4, 4);
          ctx.fillRect(x + 20, y + 22, 5, 5);
          if (casilla(cx, cy - 1) !== "#") {
            ctx.fillStyle = tema.hierba;
            ctx.fillRect(x, y, T, 9);
            ctx.fillRect(x + 4, y + 9, 6, 3);
            ctx.fillRect(x + 18, y + 9, 8, 3);
          }
        } else if (c === "=") {
          ctx.fillStyle = tema.madera;
          ctx.fillRect(x, y, T, 10);
          ctx.fillStyle = "rgba(0,0,0,0.18)";
          ctx.fillRect(x, y + 7, T, 3);
        }
      }
    }

    // Cosas (monedas, pinchos, mecánicas de las escuadras…)
    Juego.cosas.forEach((c) => {
      if (c.viva && c.def.dibujar) {
        ctx.save();
        c.def.dibujar(ctx, c, t, Juego);
        ctx.restore();
      }
    });

    dibujarJugadora(t);

    particulas.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.vida / 0.6);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    });
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function dibujarJugadora(t) {
    const j = Juego.jugadora;
    if (!j) return;
    const cx = j.x + j.w / 2;
    const base = j.y + j.h;
    const estira = Juego.ajustes.reducirMovimiento ? 1 : j.estira; // sin estirarse ni aplastarse
    const ancho = j.w * (2 - estira) * 1.1;
    const alto = j.h * estira;
    ctx.fillStyle = "rgba(0,0,0,0.15)";
    ctx.beginPath();
    ctx.ellipse(cx, base + 2, ancho / 2, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = Juego.tema.jugadora;
    ctx.beginPath();
    ctx.roundRect(cx - ancho / 2, base - alto, ancho, alto, 10);
    ctx.fill();
    // Ojos que miran hacia donde corre
    const ojoY = base - alto * 0.68;
    [-5, 5].forEach((dx) => {
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(cx + dx + j.mira * 3, ojoY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#222222";
      ctx.beginPath();
      ctx.arc(cx + dx + j.mira * 4.5, ojoY + (j.vy > 100 ? 1.5 : 0), 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // --- Interfaz: marcador y pantallas ---------------------------------------

  function formatoTiempo(s) {
    const m = Math.floor(s / 60);
    return m + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  }
  Juego.formatoTiempo = formatoTiempo;

  function resumenPartida() {
    return `${Juego.niveles.length} niveles · ${Juego.monedas} monedas · ${Juego.muertes} caídas · ${formatoTiempo(Juego.tiempo)}`;
  }

  function actualizarHud() {
    const nivel = Juego.niveles[Juego.nivelActual];
    document.getElementById("hud-nivel").textContent = nivel ? nivel.nombre : "";
    document.getElementById("hud-vidas").textContent = Number.isFinite(Juego.vidas) ? Juego.vidas : "∞";
    document.getElementById("hud-monedas").textContent = Juego.monedas;
    document.getElementById("hud-muertes").textContent = Juego.muertes;
    document.getElementById("hud-tiempo").textContent = formatoTiempo(Juego.tiempo);
  }
  Juego.actualizarHud = actualizarHud;

  function actualizarPantallas() {
    const pantallas = {
      titulo: "pantalla-titulo",
      pausa: "pantalla-pausa",
      nivelSuperado: "pantalla-nivel",
      sinVidas: "pantalla-sinvidas",
      fin: "pantalla-fin",
    };
    Object.entries(pantallas).forEach(([estado, id]) => {
      document.getElementById(id).hidden = Juego.estado !== estado;
    });
    document.getElementById("hud").hidden = Juego.estado === "titulo";
    if (Juego.estado === "nivelSuperado") {
      document.getElementById("nivel-superado-nombre").textContent = Juego.niveles[Juego.nivelActual].nombre;
      document.getElementById("nivel-siguiente-nombre").textContent = Juego.niveles[Juego.nivelActual + 1].nombre;
    }
    if (Juego.estado === "fin") {
      document.getElementById("fin-resumen").textContent = resumenPartida();
    }
    const visible = document.querySelector(".pantalla:not([hidden]) button");
    if (visible) visible.focus();
    actualizarHud();
  }

  // --- Teclado --------------------------------------------------------------------

  addEventListener("keydown", (e) => {
    if (Juego.opcionesAbiertas) return; // el menú Opciones usa el teclado para sí
    const c = Juego.ajustes.controles;
    const deJuego = ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]
      .concat(c.izquierda, c.derecha, c.saltar)
      .includes(e.code);
    if (deJuego && Juego.estado === "jugando") e.preventDefault();
    if (e.repeat) return;
    Juego.teclas[e.code] = true;
    if (Juego.estado === "jugando") {
      if (c.saltar.includes(e.code)) Juego.jugadora.memoriaSalto = Juego.ajustes.memoriaSalto;
      if (e.code === "KeyR") Juego.morir();
      if (e.code === "Escape" || e.code === "KeyP") {
        Juego.estado = "pausa";
        actualizarPantallas();
      }
    } else if (Juego.estado === "pausa" && (e.code === "Escape" || e.code === "KeyP")) {
      Juego.continuar();
    }
  });
  addEventListener("keyup", (e) => (Juego.teclas[e.code] = false));

  // --- Botones de las pantallas ------------------------------------------------------

  Juego.empezar = function () {
    Juego.monedas = 0;
    Juego.muertes = 0;
    Juego.tiempo = 0;
    cargarNivel(0);
  };
  Juego.siguienteNivel = function () {
    cargarNivel(Juego.nivelActual + 1);
  };
  Juego.continuar = function () {
    Juego.estado = "jugando";
    actualizarPantallas();
    lienzo.focus();
  };
  // Botón de la pausa: pasar al nivel siguiente sin completar este
  Juego.saltarNivel = function () {
    const nombre = Juego.niveles[Juego.nivelActual].nombre;
    if (Juego.nivelActual + 1 < Juego.niveles.length) {
      Juego.anunciar(`Has saltado ${nombre}.`);
      cargarNivel(Juego.nivelActual + 1);
    } else {
      Juego.estado = "fin";
      actualizarPantallas();
      Juego.anunciar(`Has saltado ${nombre}. ¡Lo has terminado todo! ${resumenPartida()}.`);
    }
  };
  Juego.repetirNivel = function () {
    cargarNivel(Juego.nivelActual);
  };
  Juego.volverAlTitulo = function () {
    Juego.estado = "titulo";
    actualizarPantallas();
  };

  Juego.arrancar = function () {
    const alPulsar = (id, fn) => document.getElementById(id).addEventListener("click", fn);
    alPulsar("boton-empezar", Juego.empezar);
    alPulsar("boton-siguiente", Juego.siguienteNivel);
    alPulsar("boton-continuar", Juego.continuar);
    alPulsar("boton-saltar-nivel", Juego.saltarNivel);
    alPulsar("boton-otra", Juego.empezar);
    alPulsar("boton-repetir", Juego.repetirNivel);
    alPulsar("boton-titulo", Juego.volverAlTitulo);
    document.getElementById("lista-niveles").textContent = Juego.niveles.map((n) => n.nombre).join(" · ");
    if (Juego.niveles.length && location.hash.startsWith("#nivel=")) {
      cargarNivel(Math.min(Juego.niveles.length - 1, parseInt(location.hash.slice(7), 10) - 1));
    } else {
      actualizarPantallas();
    }
    requestAnimationFrame(bucle);
  };
})();

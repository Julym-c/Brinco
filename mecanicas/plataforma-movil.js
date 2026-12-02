/*
 * MECÁNICA · Plataforma móvil (letra M)
 *
 * Una plataforma de 3 casillas de ancho que va y viene en horizontal, siempre
 * a la misma velocidad. Empieza en la casilla de la M y se mueve 4 casillas
 * hacia la derecha antes de volver. Lleva a la jugadora encima.
 *
 * En el mapa, deja libres (con aire) las casillas de su recorrido:
 * la M y las 6 casillas a su derecha.
 *
 * Accesible: una línea discontinua tenue enseña por dónde va a pasar.
 * Si la persona pide menos movimiento, va más despacio.
 */
(function () {
  const ANCHO = 96; // 3 casillas
  const ALTO = 12;
  const RECORRIDO = 128; // 4 casillas
  const VELOCIDAD = 60; // píxeles por segundo
  const VELOCIDAD_REDUCIDA = 35;

  function movimientoReducido(J) {
    if (typeof J.ajustes.movimientoReducido === "boolean") return J.ajustes.movimientoReducido;
    return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  Juego.registrarElemento("M", {
    solido: true,
    unaDireccion: true, // se puede subir desde abajo, y nunca empuja a la jugadora de lado
    crear: (x, y) => ({ x, y, w: ANCHO, h: ALTO, origen: x, avance: 0 }),

    actualizar(p, dt, J) {
      const velocidad = movimientoReducido(J) ? VELOCIDAD_REDUCIDA : VELOCIDAD;
      // "avance" crece sin parar; la plataforma va de 0 a RECORRIDO y vuelve
      p.avance = (p.avance + velocidad * dt) % (RECORRIDO * 2);
      const desplazamiento = p.avance <= RECORRIDO ? p.avance : RECORRIDO * 2 - p.avance;
      p.x = p.origen + desplazamiento;
    },

    dibujar(ctx, p) {
      // Recorrido: línea discontinua tenue de un extremo a otro
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(p.origen, p.y + ALTO / 2);
      ctx.lineTo(p.origen + RECORRIDO + ANCHO, p.y + ALTO / 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Topes en los dos extremos
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(p.origen - 2, p.y - 2, 3, ALTO + 4);
      ctx.fillRect(p.origen + RECORRIDO + ANCHO - 1, p.y - 2, 3, ALTO + 4);

      // La plataforma: madera con borde oscuro y flechas a los lados
      ctx.fillStyle = "#D9A066";
      ctx.strokeStyle = "#4A2A10";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#4A2A10";
      [p.x + 6, p.x + p.w - 6].forEach((ax, i) => {
        const s = i === 0 ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(ax + s * 3, p.y + ALTO / 2);
        ctx.lineTo(ax - s * 2, p.y + 2.5);
        ctx.lineTo(ax - s * 2, p.y + ALTO - 2.5);
        ctx.fill();
      });
    },
  });
})();

/*
 * MECÁNICA · Enemigo que patrulla (letra E)
 *
 * Camina por el suelo de un lado a otro. Se da la vuelta cuando llega a un
 * borde (no hay suelo delante) o a una pared.
 *
 *   - Si toca a la jugadora de lado, ella pierde una vida.
 *   - Si ella le cae encima desde arriba, el enemigo desaparece y ella rebota.
 *
 * Accesible: se reconoce por la forma (ojos enfadados y dientes), no solo por
 * el color. Si la persona pide menos movimiento, no se balancea al andar.
 */
(function () {
  const VELOCIDAD = 55; // píxeles por segundo: despacio, fácil de leer
  const ANCHO = 28;
  const ALTO = 24;
  const PISABLE = "#="; // casillas sobre las que puede andar

  // ¿Hay que reducir el movimiento? Mira primero el ajuste del juego (si
  // existe) y, si no, la preferencia del sistema.
  function movimientoReducido(J) {
    if (typeof J.ajustes.movimientoReducido === "boolean") return J.ajustes.movimientoReducido;
    return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  Juego.registrarElemento("E", {
    crear: (x, y) => ({ x: x + 2, y: y + 32 - ALTO, w: ANCHO, h: ALTO, dir: -1, paso: 0 }),

    actualizar(e, dt, J) {
      const T = J.T;
      const siguienteX = e.x + e.dir * VELOCIDAD * dt;
      // Punto de delante: el borde del cuerpo hacia donde camina
      const delante = e.dir > 0 ? siguienteX + e.w : siguienteX;
      const columna = Math.floor(delante / T);
      const filaCuerpo = Math.floor((e.y + e.h / 2) / T);
      const filaPies = Math.floor((e.y + e.h + 1) / T);
      const hayPared = J.casilla(columna, filaCuerpo) === "#";
      const haySuelo = PISABLE.includes(J.casilla(columna, filaPies));
      if (hayPared || !haySuelo) {
        e.dir = -e.dir; // media vuelta
      } else {
        e.x = siguienteX;
        e.paso += dt;
      }
    },

    tocar(e, jugadora, J) {
      // ¿Viene cayendo y sus pies están por encima de la mitad del enemigo?
      const pies = jugadora.y + jugadora.h;
      const margen = Math.min(e.h * 0.6, Math.max(10, jugadora.vy * 0.035));
      const desdeArriba = jugadora.vy > 0 && pies <= e.y + margen;
      if (desdeArriba) {
        e.viva = false;
        jugadora.y = e.y - jugadora.h;
        J.saltar(J.ajustes.salto * 0.7);
        J.sonido("golpe");
        J.particulas(e.x + e.w / 2, e.y + e.h / 2, "#F28C28", 16);
      } else {
        J.morir();
      }
    },

    dibujar(ctx, e, t, J) {
      // Al andar se balancea un poco, salvo si se pide menos movimiento
      const vaiven = movimientoReducido(J) ? 0 : Math.abs(Math.sin(e.paso * 10)) * 2;
      const x = e.x;
      const y = e.y - vaiven;
      const cx = x + e.w / 2;

      // Sombra
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.beginPath();
      ctx.ellipse(cx, e.y + e.h + 1, e.w / 2, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cuerpo: una seta-bicho redondeada con borde oscuro
      ctx.fillStyle = "#F28C28";
      ctx.strokeStyle = "#2B1400";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, e.w, e.h, [12, 12, 4, 4]);
      ctx.fill();
      ctx.stroke();

      // Pies
      ctx.fillStyle = "#2B1400";
      ctx.fillRect(x + 3, y + e.h - 3, 8, 4);
      ctx.fillRect(x + e.w - 11, y + e.h - 3, 8, 4);

      // Ojos blancos que miran hacia donde camina, con cejas enfadadas
      const ojoY = y + 9;
      [-6, 6].forEach((dx) => {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(cx + dx, ojoY, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#111111";
        ctx.beginPath();
        ctx.arc(cx + dx + e.dir * 1.8, ojoY + 0.5, 2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 10, ojoY - 6);
      ctx.lineTo(cx - 3, ojoY - 3);
      ctx.moveTo(cx + 10, ojoY - 6);
      ctx.lineTo(cx + 3, ojoY - 3);
      ctx.stroke();

      // Boca con dientes en zigzag
      const bocaY = y + 16;
      ctx.fillStyle = "#2B1400";
      ctx.fillRect(cx - 8, bocaY, 16, 5);
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        ctx.moveTo(cx - 8 + i * 4, bocaY);
        ctx.lineTo(cx - 6 + i * 4, bocaY + 4);
        ctx.lineTo(cx - 4 + i * 4, bocaY);
      }
      ctx.fill();
    },
  });
})();

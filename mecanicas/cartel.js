/*
 * MECÁNICA · Cartel (letra i)
 *
 * Un cartel de madera con una «i». Cuando la jugadora se acerca, sale un
 * recuadro con un texto breve, y el lector de pantalla lo lee.
 *
 * El texto va en el nivel, en una lista `carteles`, en el orden en que
 * aparecen los carteles en el mapa de izquierda a derecha:
 *
 *   Juego.registrarNivel({
 *     nombre: "Mi nivel",
 *     carteles: [
 *       "Salta con {saltar}.",          // el primer cartel (el de más a la izquierda)
 *       "Cuidado con los pinchos.",     // el segundo
 *     ],
 *     mapa: [ "..@..i......i....G.." , ... ],
 *   });
 *
 * {izquierda}, {derecha} y {saltar} se cambian por las teclas que tenga
 * elegidas la jugadora (por ejemplo «Flecha izquierda o A»).
 *
 * Accesible: texto grande, claro sobre oscuro, con borde amarillo. El recuadro
 * se pone arriba y, si la jugadora está debajo, se pasa abajo para no taparla.
 * Con movimiento reducido el cartel no se balancea y el recuadro aparece sin
 * fundido.
 */
(function () {
  const DISTANCIA_X = 3 * 32; // a cuántos píxeles de lado se lee el cartel
  const DISTANCIA_Y = 5 * 32; // y de alto (más que un salto, para que no se esconda al saltar)
  const marco = document.querySelector(".marco") || document.body;

  // --- Estilos del recuadro (así no tocamos estilos.css) --------------------
  const estilo = document.createElement("style");
  estilo.textContent = `
    .cartel-texto {
      position: absolute;
      left: 50%;
      top: 11%;
      transform: translateX(-50%);
      width: max-content;
      max-width: 78%;
      margin: 0;
      padding: 14px 22px;
      border: 3px solid #ffd23f;
      border-radius: 14px;
      background: rgba(12, 14, 32, 0.94);
      color: #ffffff;
      font-size: clamp(18px, 2.7vw, 26px);
      line-height: 1.4;
      text-align: center;
      pointer-events: none;
      opacity: 1;
      transition: opacity 0.2s ease;
    }
    .cartel-texto.abajo { top: auto; bottom: 4%; }
    .cartel-texto.oculto { opacity: 0; visibility: hidden; }
    .reducir-movimiento .cartel-texto { transition: none; }
    @media (prefers-reduced-motion: reduce) {
      .cartel-texto { transition: none; }
    }
  `;
  document.head.appendChild(estilo);

  // El recuadro que se ve. Es aria-hidden porque el texto se lee con
  // Juego.anunciar (así no se lee dos veces).
  const caja = document.createElement("p");
  caja.className = "cartel-texto oculto";
  caja.setAttribute("aria-hidden", "true");
  marco.appendChild(caja);

  // --- Nombres de las teclas que tiene elegidas la jugadora ----------------
  const NOMBRES = {
    ArrowLeft: "Flecha izquierda",
    ArrowRight: "Flecha derecha",
    ArrowUp: "Flecha arriba",
    ArrowDown: "Flecha abajo",
    Space: "Espacio",
    Enter: "Intro",
    ShiftLeft: "Mayúsculas izquierda",
    ShiftRight: "Mayúsculas derecha",
    ControlLeft: "Control izquierda",
    ControlRight: "Control derecha",
    AltLeft: "Alt",
    AltRight: "Alt Gr",
  };
  function nombreTecla(codigo) {
    if (NOMBRES[codigo]) return NOMBRES[codigo];
    try {
      // Las teclas de signos (Ñ, coma…) las guarda el menú de Opciones
      const vistos = (JSON.parse(localStorage.getItem("brinco.opciones")) || {}).nombresTeclas || {};
      if (vistos[codigo]) return vistos[codigo];
    } catch (e) {
      /* sin localStorage: seguimos */
    }
    if (codigo.startsWith("Key")) return codigo.slice(3);
    if (codigo.startsWith("Digit")) return codigo.slice(5);
    return codigo;
  }
  function teclas(accion) {
    const nombres = (Juego.ajustes.controles[accion] || []).map(nombreTecla);
    if (nombres.length < 2) return nombres[0] || accion;
    return nombres.slice(0, -1).join(", ") + " o " + nombres[nombres.length - 1];
  }
  // Cambia {saltar}, {izquierda} y {derecha} por las teclas de verdad
  function textoFinal(texto) {
    return texto.replace(/\{(izquierda|derecha|saltar)\}/g, (_, accion) => teclas(accion));
  }

  // --- El cartel en el mapa ------------------------------------------------
  Juego.registrarElemento("i", {
    crear: (x, y) => ({ x: x + 2, y: y + 2, w: 28, h: 30, texto: "" }),

    dibujar(ctx, c, t, J) {
      const cerca = c === activo;
      const balanceo = J.ajustes.reducirMovimiento || !cerca ? 0 : Math.sin(t * 3) * 1.5;
      // Poste
      ctx.fillStyle = "#5A3A1E";
      ctx.fillRect(c.x + 12, c.y + 14, 5, 16);
      // Tabla
      ctx.fillStyle = "#E8C07A";
      ctx.strokeStyle = cerca ? "#FFD23F" : "#4A2A10";
      ctx.lineWidth = cerca ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y + balanceo, 28, 18, 4);
      ctx.fill();
      ctx.stroke();
      // La «i» de información
      ctx.fillStyle = "#2B1400";
      ctx.fillRect(c.x + 12.5, c.y + 3 + balanceo, 3, 3);
      ctx.fillRect(c.x + 12.5, c.y + 7.5 + balanceo, 3, 8);
    },
  });

  // --- Dar a cada cartel su texto al empezar el nivel ----------------------
  let activo = null; // el cartel que se está leyendo ahora
  let ultimoAnunciado = null;
  let horaAnuncio = 0;

  Juego.al("nivel", (nivel) => {
    activo = null;
    ultimoAnunciado = null;
    esconder();
    const textos = nivel.carteles || [];
    const carteles = Juego.cosas.filter((c) => c.tipo === "i").sort((a, b) => a.x - b.x || a.y - b.y);
    carteles.forEach((c, n) => {
      c.texto = textos[n] || "";
      if (!c.texto) console.warn(`Al cartel número ${n + 1} de «${nivel.nombre}» le falta su texto en «carteles».`);
    });
  });

  function esconder() {
    caja.classList.add("oculto");
  }

  // ¿El recuadro taparía a la jugadora? Se mira con las medidas de verdad.
  function tapa(j) {
    const lienzo = document.getElementById("lienzo");
    const r = lienzo.getBoundingClientRect();
    const escala = r.height / Juego.ALTO;
    const arriba = r.top + (j.y - Juego.camara.y - 12) * escala;
    const abajo = r.top + (j.y + j.h - Juego.camara.y + 12) * escala;
    const c = caja.getBoundingClientRect();
    return arriba < c.bottom && abajo > c.top;
  }

  // Cada fotograma (también en la pausa, para esconderlo)
  function revisar() {
    requestAnimationFrame(revisar);
    const j = Juego.jugadora;
    if (Juego.estado !== "jugando" || !j) {
      esconder();
      return;
    }
    // El cartel más cercano que esté a tiro
    const cx = j.x + j.w / 2;
    const cy = j.y + j.h / 2;
    let mejor = null;
    let distanciaMejor = Infinity;
    Juego.cosas.forEach((c) => {
      if (c.tipo !== "i" || !c.viva || !c.texto) return;
      const dx = Math.abs(c.x + c.w / 2 - cx);
      const dy = Math.abs(c.y + c.h / 2 - cy);
      if (dx <= DISTANCIA_X && dy <= DISTANCIA_Y && dx < distanciaMejor) {
        mejor = c;
        distanciaMejor = dx;
      }
    });

    if (!mejor) {
      activo = null;
      esconder();
      return;
    }
    if (mejor !== activo) {
      activo = mejor;
      const texto = textoFinal(mejor.texto);
      caja.textContent = texto;
      caja.classList.remove("oculto");
      // No repetir el mismo cartel si se acaba de leer (por ejemplo, al ir y volver)
      if (mejor !== ultimoAnunciado || performance.now() - horaAnuncio > 8000) {
        Juego.anunciar(texto);
        ultimoAnunciado = mejor;
        horaAnuncio = performance.now();
      }
    }
    // Arriba, salvo que tape a la jugadora: entonces abajo
    caja.classList.remove("abajo");
    if (tapa(j)) caja.classList.add("abajo");
  }
  requestAnimationFrame(revisar);
})();

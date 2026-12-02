/*
 * PRESENTACIÓN DE CADA NIVEL
 *
 * Al empezar un nivel sale un cartel grande, por ejemplo «Nivel 2 · El bosque».
 * Dura unos 2,5 segundos, o menos si se pulsa Enter o Espacio.
 * Mientras se ve, el juego está quieto: la jugadora no se mueve y el reloj
 * no corre.
 *
 * Cómo se congela sin tocar el motor: el motor solo mueve las cosas cuando
 * `Juego.estado` vale "jugando". Mientras se ve el cartel lo ponemos en
 * "presentacion" y, al quitarlo, lo devolvemos a "jugando". El dibujo sigue,
 * así que el nivel se ve detrás del cartel.
 *
 * Accesible: texto grande con buen contraste, se anuncia al lector de
 * pantalla y, con movimiento reducido, aparece sin animación.
 */
(function () {
  const DURACION = 2500; // milisegundos
  const marco = document.querySelector(".marco") || document.body;

  // Estilos propios (así no tocamos estilos.css, que cambia otra rama)
  const estilo = document.createElement("style");
  estilo.textContent = `
    .presentacion-nivel {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 24px;
      text-align: center;
      border-radius: 16px;
      background: rgba(15, 18, 38, 0.78);
      color: #ffffff;
      pointer-events: none;
      opacity: 1;
      transform: scale(1);
      transition: opacity 0.35s ease, transform 0.35s ease;
    }
    .presentacion-nivel[hidden] { display: none; }
    .presentacion-nivel.entrando { opacity: 0; transform: scale(0.92); }
    .presentacion-nivel .numero {
      margin: 0;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 3px;
      text-transform: uppercase;
      color: #ffd23f;
    }
    .presentacion-nivel .nombre {
      margin: 0;
      font-size: clamp(40px, 8vw, 72px);
      font-weight: 700;
      text-shadow: 0 4px 0 rgba(0, 0, 0, 0.6);
    }
    .presentacion-nivel .pista {
      margin: 12px 0 0;
      font-size: 18px;
    }
    @media (prefers-reduced-motion: reduce) {
      .presentacion-nivel { transition: none; }
    }
  `;
  document.head.appendChild(estilo);

  // El cartel que se ve. Es decorativo para el lector de pantalla
  // (aria-hidden), porque el mismo texto se anuncia en la región de abajo.
  const cartel = document.createElement("div");
  cartel.className = "presentacion-nivel";
  cartel.hidden = true;
  cartel.setAttribute("aria-hidden", "true");
  cartel.innerHTML = '<p class="numero"></p><p class="nombre"></p><p class="pista">Enter o Espacio para empezar ya</p>';
  marco.appendChild(cartel);

  // Región que lee el lector de pantalla. Existe desde el principio para que
  // el anuncio se oiga cuando cambia su texto.
  const aviso = document.createElement("p");
  aviso.setAttribute("role", "status");
  aviso.setAttribute("aria-live", "polite");
  aviso.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;margin:0;";
  marco.appendChild(aviso);

  function movimientoReducido() {
    if (typeof Juego.ajustes.movimientoReducido === "boolean") return Juego.ajustes.movimientoReducido;
    return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function anunciar(texto) {
    if (typeof Juego.anunciar === "function") {
      Juego.anunciar(texto);
      return;
    }
    aviso.textContent = "";
    setTimeout(() => (aviso.textContent = texto), 50); // vaciar y volver a poner: así se repite el anuncio
  }

  let temporizador = null;

  function terminar() {
    clearTimeout(temporizador);
    temporizador = null;
    cartel.hidden = true;
    if (Juego.estado === "presentacion") {
      Juego.estado = "jugando";
      const lienzo = document.getElementById("lienzo");
      if (lienzo && document.activeElement === document.body) lienzo.focus();
    }
  }

  Juego.al("nivel", (nivel) => {
    const numero = Juego.nivelActual + 1;
    const texto = `Nivel ${numero} · ${nivel.nombre}`;
    cartel.querySelector(".numero").textContent = `Nivel ${numero}`;
    cartel.querySelector(".nombre").textContent = nivel.nombre;

    // Congelar el juego mientras se ve el cartel
    Juego.estado = "presentacion";

    // Mostrar: con animación suave, o de golpe si se pide menos movimiento
    cartel.hidden = false;
    if (!movimientoReducido()) {
      cartel.classList.add("entrando");
      cartel.getBoundingClientRect(); // fuerza al navegador a pintar el inicio
      cartel.classList.remove("entrando");
    }

    anunciar(texto);
    clearTimeout(temporizador);
    temporizador = setTimeout(terminar, DURACION);
  });

  // Enter o Espacio quitan el cartel antes de tiempo
  addEventListener("keydown", (e) => {
    if (Juego.estado !== "presentacion" || e.repeat) return;
    if (e.code === "Enter" || e.code === "NumpadEnter" || e.code === "Space") {
      e.preventDefault();
      terminar();
    }
  });
})();

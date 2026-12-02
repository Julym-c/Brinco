/*
 * BRINCO · Menú de Opciones de accesibilidad
 *
 * Se abre desde la pantalla de título, la pausa y la pantalla «sin vidas».
 * Cambia valores de Juego.ajustes y los guarda en el navegador (localStorage):
 *
 *   controles          teclas de izquierda, derecha y saltar
 *   ritmo              velocidad del juego (1, 0.7 o 0.5)
 *   vidasPorNivel      0 = sin límite, 5 o 3
 *   reducirMovimiento  por defecto, lo que pida el sistema (prefers-reduced-motion)
 *   subtitulos         texto en pantalla cuando suena algo
 */
(function () {
  const CLAVE = "brinco.opciones";
  const a = Juego.ajustes;
  const CONTROLES_BASE = JSON.parse(JSON.stringify(a.controles));
  const ACCIONES = { izquierda: "ir a la izquierda", derecha: "ir a la derecha", saltar: "saltar" };
  // Teclas que ya tienen otro uso y no se pueden asignar
  const RESERVADAS = {
    Escape: "pausar y cerrar menús",
    KeyP: "pausar",
    KeyR: "reintentar",
    Tab: "moverse por los menús",
  };

  const sistema = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  let movimientoAMano = false; // true si la jugadora lo ha cambiado en el menú

  // --- Cargar y guardar -----------------------------------------------------

  function cargar() {
    let g = {};
    try {
      g = JSON.parse(localStorage.getItem(CLAVE)) || {};
    } catch (e) {
      /* sin localStorage: valores de siempre */
    }
    if (g.controles) {
      Object.keys(ACCIONES).forEach((accion) => {
        const teclas = g.controles[accion];
        if (Array.isArray(teclas) && teclas.length) a.controles[accion] = teclas.slice();
      });
    }
    if ([1, 0.7, 0.5].includes(g.ritmo)) a.ritmo = g.ritmo;
    if ([0, 5, 3].includes(g.vidasPorNivel)) a.vidasPorNivel = g.vidasPorNivel;
    a.subtitulos = g.subtitulos === true;
    if (g.nombresTeclas && typeof g.nombresTeclas === "object") nombresVistos = g.nombresTeclas;
    movimientoAMano = typeof g.reducirMovimiento === "boolean";
    a.reducirMovimiento = movimientoAMano ? g.reducirMovimiento : !!(sistema && sistema.matches);
  }

  function guardar() {
    const datos = {
      controles: a.controles,
      ritmo: a.ritmo,
      vidasPorNivel: a.vidasPorNivel,
      subtitulos: a.subtitulos,
      nombresTeclas: nombresVistos,
    };
    if (movimientoAMano) datos.reducirMovimiento = a.reducirMovimiento;
    try {
      localStorage.setItem(CLAVE, JSON.stringify(datos));
    } catch (e) {
      /* no se puede guardar: las opciones valen hasta cerrar la pestaña */
    }
  }

  // Si nadie lo ha cambiado a mano, seguimos lo que diga el sistema
  if (sistema && sistema.addEventListener) {
    sistema.addEventListener("change", (e) => {
      if (movimientoAMano) return;
      a.reducirMovimiento = e.matches;
      aplicarMovimiento();
      pintar();
    });
  }

  // --- Nombres de las teclas -----------------------------------------------

  const NOMBRES = {
    ArrowLeft: "Flecha izquierda",
    ArrowRight: "Flecha derecha",
    ArrowUp: "Flecha arriba",
    ArrowDown: "Flecha abajo",
    Space: "Espacio",
    Enter: "Intro",
    NumpadEnter: "Intro del teclado numérico",
    ShiftLeft: "Mayúsculas izquierda",
    ShiftRight: "Mayúsculas derecha",
    ControlLeft: "Control izquierda",
    ControlRight: "Control derecha",
    AltLeft: "Alt",
    AltRight: "Alt Gr",
    MetaLeft: "Tecla de sistema",
    MetaRight: "Tecla de sistema derecha",
    Backspace: "Retroceso",
    CapsLock: "Bloq Mayús",
  };
  // Para las teclas de signos (Ñ, coma…) guardamos lo que escriben de verdad,
  // porque cambia según el idioma del teclado
  let nombresVistos = {};
  function nombreTecla(codigo) {
    if (NOMBRES[codigo]) return NOMBRES[codigo];
    if (nombresVistos[codigo]) return nombresVistos[codigo];
    if (codigo.startsWith("Key")) return codigo.slice(3);
    if (codigo.startsWith("Digit")) return codigo.slice(5);
    if (codigo.startsWith("Numpad")) return codigo.slice(6) + " del teclado numérico";
    return codigo;
  }
  function listaTeclas(codigos) {
    const nombres = codigos.map(nombreTecla);
    return nombres.length > 1 ? nombres.slice(0, -1).join(", ") + " o " + nombres[nombres.length - 1] : nombres[0];
  }

  // --- La interfaz ------------------------------------------------------------

  const $ = (id) => document.getElementById(id);
  const dialogo = $("opciones");
  const estadoControles = $("controles-estado");
  let abridor = null; // botón que abrió el menú, para devolverle el foco
  let capturando = null; // acción a la que estamos cambiando la tecla
  let acabaDeCancelar = false;

  function aplicarMovimiento() {
    document.documentElement.classList.toggle("reducir-movimiento", a.reducirMovimiento);
  }

  function pintarAyuda() {
    const c = a.controles;
    $("ayuda-controles").textContent =
      `Moverte: ${listaTeclas(c.izquierda)} / ${listaTeclas(c.derecha)} · ` +
      `Saltar: ${listaTeclas(c.saltar)} · R para reintentar · Esc para pausar`;
  }

  function pintar() {
    Object.keys(ACCIONES).forEach((accion) => {
      $("tecla-" + accion).textContent = listaTeclas(a.controles[accion]);
      const boton = dialogo.querySelector(`[data-cambiar="${accion}"]`);
      boton.querySelector(".texto").textContent = capturando === accion ? "Pulsa una tecla…" : "Cambiar tecla";
      boton.setAttribute("aria-pressed", capturando === accion ? "true" : "false");
    });
    dialogo.querySelectorAll('input[name="ritmo"]').forEach((r) => (r.checked = Number(r.value) === a.ritmo));
    dialogo.querySelectorAll('input[name="vidas"]').forEach((r) => (r.checked = Number(r.value) === a.vidasPorNivel));
    $("opcion-movimiento").checked = a.reducirMovimiento;
    $("opcion-subtitulos").checked = a.subtitulos;
    $("pista-movimiento-sistema").textContent = movimientoAMano
      ? "Lo has elegido tú."
      : sistema && sistema.matches
        ? "Está activado porque tu sistema pide menos movimiento."
        : "Sigue lo que diga tu sistema.";
    pintarAyuda();
  }

  function decir(texto) {
    // Este párrafo es una zona role="status": lo ven y lo oyen
    estadoControles.textContent = texto;
  }

  // --- Abrir y cerrar ---------------------------------------------------------------

  function abrir(e) {
    abridor = e.currentTarget;
    decir("");
    pintar();
    Juego.opcionesAbiertas = true;
    Juego.teclas = {};
    dialogo.showModal();
    dialogo.querySelector("button, input").focus();
  }

  function alCerrar() {
    capturando = null;
    Juego.opcionesAbiertas = false;
    Juego.teclas = {};
    // Devolvemos el foco al botón que abrió el menú (si sigue a la vista)
    if (abridor && abridor.offsetParent !== null) abridor.focus();
    else {
      const visible = document.querySelector(".pantalla:not([hidden]) button");
      if (visible) visible.focus();
    }
  }

  dialogo.addEventListener("close", alCerrar);
  dialogo.addEventListener("cancel", (e) => {
    // Esc mientras se elige tecla: cancela la tecla, no cierra el menú
    if (acabaDeCancelar) e.preventDefault();
  });
  $("cerrar-opciones").addEventListener("click", () => dialogo.close());
  document.querySelectorAll(".abrir-opciones").forEach((b) => b.addEventListener("click", abrir));

  // --- Cambiar controles --------------------------------------------------------------

  dialogo.querySelectorAll("[data-cambiar]").forEach((boton) => {
    boton.addEventListener("click", () => {
      const accion = boton.dataset.cambiar;
      capturando = capturando === accion ? null : accion;
      decir(capturando ? `Pulsa la tecla nueva para ${ACCIONES[accion]}. Esc para cancelar.` : "Cambio cancelado.");
      pintar();
    });
    boton.addEventListener("blur", () => {
      if (capturando !== boton.dataset.cambiar) return;
      capturando = null;
      pintar();
    });
  });

  // Se escucha antes que nadie (fase de captura) para quedarnos con la tecla
  document.addEventListener(
    "keydown",
    (e) => {
      if (!capturando || !dialogo.open) return;
      const accion = capturando;
      if (e.code === "Tab") {
        // Tab sigue sirviendo para moverse: cancela el cambio
        capturando = null;
        decir("Cambio cancelado.");
        pintar();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      if (e.code === "Escape") {
        acabaDeCancelar = true;
        setTimeout(() => (acabaDeCancelar = false), 0);
        capturando = null;
        decir("Cambio cancelado.");
        pintar();
        return;
      }
      if (RESERVADAS[e.code]) {
        decir(`${nombreTecla(e.code)} ya sirve para ${RESERVADAS[e.code]}. Pulsa otra tecla.`);
        return;
      }
      // Si la tecla ya la usaba otra acción, se la quitamos (sin dejarla sin teclas)
      for (const otra of Object.keys(ACCIONES)) {
        if (otra === accion) continue;
        const teclas = a.controles[otra];
        if (!teclas.includes(e.code)) continue;
        if (teclas.length === 1) {
          decir(`${nombreTecla(e.code)} es la única tecla para ${ACCIONES[otra]}. Cambia antes esa. Pulsa otra tecla.`);
          return;
        }
        a.controles[otra] = teclas.filter((t) => t !== e.code);
      }
      if (e.key && e.key.length === 1 && e.key !== " ") nombresVistos[e.code] = e.key.toUpperCase();
      a.controles[accion] = [e.code];
      capturando = null;
      guardar();
      pintar();
      decir(`Listo: ahora ${ACCIONES[accion]} es ${nombreTecla(e.code)}.`);
    },
    true
  );

  $("restaurar-controles").addEventListener("click", () => {
    a.controles = JSON.parse(JSON.stringify(CONTROLES_BASE));
    capturando = null;
    guardar();
    pintar();
    decir("Controles de siempre: " + $("ayuda-controles").textContent);
  });

  // --- Velocidad, vidas, movimiento y subtítulos ------------------------------------

  dialogo.querySelectorAll('input[name="ritmo"]').forEach((r) =>
    r.addEventListener("change", () => {
      a.ritmo = Number(r.value);
      guardar();
    })
  );

  dialogo.querySelectorAll('input[name="vidas"]').forEach((r) =>
    r.addEventListener("change", () => {
      a.vidasPorNivel = Number(r.value);
      // Si estás a mitad de nivel, empiezas con las vidas nuevas
      if (Juego.estado === "pausa") Juego.vidas = a.vidasPorNivel || Infinity;
      Juego.actualizarHud();
      guardar();
    })
  );

  $("opcion-movimiento").addEventListener("change", (e) => {
    a.reducirMovimiento = e.target.checked;
    movimientoAMano = true;
    aplicarMovimiento();
    guardar();
    pintar();
  });

  $("opcion-subtitulos").addEventListener("change", (e) => {
    a.subtitulos = e.target.checked;
    if (!a.subtitulos) $("subtitulos").textContent = "";
    guardar();
  });

  $("restaurar-opciones").addEventListener("click", () => {
    try {
      localStorage.removeItem(CLAVE);
    } catch (e) {
      /* nada que borrar */
    }
    a.controles = JSON.parse(JSON.stringify(CONTROLES_BASE));
    a.ritmo = 1;
    a.vidasPorNivel = 0;
    a.subtitulos = false;
    movimientoAMano = false;
    a.reducirMovimiento = !!(sistema && sistema.matches);
    if (Juego.estado === "pausa") Juego.vidas = Infinity;
    capturando = null;
    aplicarMovimiento();
    Juego.actualizarHud();
    pintar();
    decir("Todas las opciones han vuelto a como estaban al principio.");
  });

  // --- Al cargar la página -------------------------------------------------------------

  cargar();
  aplicarMovimiento();
  pintar();
})();

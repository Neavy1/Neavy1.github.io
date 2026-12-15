// Rebobinado de una secuencia de fotogramas con el desplazamiento, en un <canvas>.
// Técnica de amcperfumes.pages.dev (inspeccionada el 2026-12-14), reescrita para MiIA:
//   1. Carga primero una hoja de sprites pequeña: el rebobinado funciona al instante, aunque borroso.
//   2. Después baja los cuadros nítidos de grueso a fino (cada 16, 8, 4, 2, 1) y dibuja el más cercano ya cargado.
//   3. Mezcla dos cuadros vecinos con globalAlpha: no hay saltos aunque haya pocos cuadros.
//   4. Usa el juego vertical en pantallas altas (celular) y el horizontal en las anchas.
//   5. Solo carga cuando la sección se acerca a la pantalla, y no dibuja si nada cambió.
// La secuencia la fabrica herramientas/paginas/secuencia.py.

export class Secuencia {
  constructor(canvas, base, { paralelo = 4 } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.base = base.replace(/\/$/, "");
    this.paralelo = paralelo;
    this.avance = 0;
    this.clave = "";
    this.cuadros = [];
    this.hoja = null;
    this.listo = this.#iniciar();
  }

  async #iniciar() {
    this.info = await (await fetch(`${this.base}/secuencia.json`)).json();
    this.n = this.info.cuadros;
    this.#medir();
    new ResizeObserver(() => { this.#medir(); this.dibujar(this.avance, true); }).observe(this.canvas);
    // Carga perezosa: empieza cuando la sección asoma (aún falta una pantalla para que se fije).
    await new Promise((listo) => {
      const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting && x.intersectionRatio > 0)) { io.disconnect(); listo(); } },
        { threshold: 0.01 }); // la sección empieza justo en el borde de la pantalla: "tocar" el borde cuenta como visible, por eso se exige que asome
      io.observe(this.canvas);
    });
    await this.#cargarJuego();
  }

  #medir() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(r.width * dpr);
    this.canvas.height = Math.round(r.height * dpr);
    const juego = this.info.v && r.height / r.width > 1.2 ? "v" : "h";
    if (juego !== this.juego) {
      this.juego = juego;
      if (this.hoja || this.cuadros.length) this.#cargarJuego();
    }
  }

  async #cargarJuego() {
    const juego = this.juego;
    this.cuadros = new Array(this.n).fill(null);
    this.hoja = null;
    const bits = async (url) => createImageBitmap(await (await fetch(url)).blob());
    this.hoja = await bits(`${this.base}/hoja-${juego}.webp`);
    if (juego !== this.juego) return;
    this.fondo = this.#colorDeEsquina(this.hoja);
    this.canvas.dispatchEvent(new CustomEvent("secuencia:fondo", { detail: this.fondo }));
    this.dibujar(this.avance, true);
    // Orden de grueso a fino: con pocos cuadros ya se cubre todo el recorrido.
    const orden = [], visto = new Set();
    for (const paso of [16, 8, 4, 2, 1]) for (let i = 0; i < this.n; i += paso) if (!visto.has(i)) { visto.add(i); orden.push(i); }
    if (!visto.has(this.n - 1)) orden.splice(1, 0, this.n - 1);
    let k = 0;
    const trabajador = async () => {
      while (k < orden.length && juego === this.juego) {
        const i = orden[k++];
        try {
          this.cuadros[i] = await bits(`${this.base}/${juego}/${String(i).padStart(3, "0")}.webp`);
          if (Math.abs(i - this.avance * (this.n - 1)) < 20) this.dibujar(this.avance, true);
        } catch { /* un cuadro que falla se cubre con la hoja */ }
      }
    };
    await Promise.all(Array.from({ length: this.paralelo }, trabajador));
  }

  #colorDeEsquina(img) {
    const c = new OffscreenCanvas(4, 4).getContext("2d");
    c.drawImage(img, 0, 0, 4, 4, 0, 0, 4, 4);
    const [r, g, b] = c.getImageData(1, 1, 1, 1).data;
    return `rgb(${r} ${g} ${b})`;
  }

  #cercano(i) {
    for (let d = 0; d < 24; d++) {
      if (this.cuadros[i - d]) return this.cuadros[i - d];
      if (this.cuadros[i + d]) return this.cuadros[i + d];
    }
    return null;
  }

  #pintar(i, alfa) {
    const { ctx, canvas } = this;
    i = Math.max(0, Math.min(this.n - 1, i));
    const nitido = this.#cercano(i);
    let fuente, sx = 0, sy = 0, sw, sh;
    if (nitido) { fuente = nitido; sw = nitido.width; sh = nitido.height; }
    else {
      const { tesela: [tw, th], columnas } = this.info[this.juego];
      fuente = this.hoja; sw = tw; sh = th; sx = (i % columnas) * tw; sy = Math.floor(i / columnas) * th;
    }
    // Cubrir el lienzo sin deformar (como object-fit: cover).
    const escala = Math.max(canvas.width / sw, canvas.height / sh);
    const w = sw * escala, h = sh * escala;
    ctx.globalAlpha = alfa;
    ctx.drawImage(fuente, sx, sy, sw, sh, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    ctx.globalAlpha = 1;
  }

  dibujar(avance, forzar = false) {
    this.avance = Math.max(0, Math.min(1, avance));
    if (!this.hoja) return;
    const f = this.avance * (this.n - 1), i = Math.floor(f), frac = f - i;
    const clave = `${this.juego}:${i}:${frac.toFixed(2)}`;
    if (clave === this.clave && !forzar) return;
    this.clave = clave;
    this.ctx.imageSmoothingQuality = "high";
    this.#pintar(i, 1);
    if (frac > 0.01) this.#pintar(i + 1, frac);
  }
}

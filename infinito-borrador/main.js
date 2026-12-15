// Infinito, demo de catálogo animado (MiIA, 2026-12-14). Sin librerías.
import { Secuencia } from "./scrub.js";

const quieto = matchMedia("(prefers-reduced-motion: reduce)");
const sujetar = (v, a, b) => Math.min(b, Math.max(a, v));

// Las 36 burbujas del logo de Infinito, [x, y, radio, color] en un cuadro de 960. Reconstruidas de la imagen del logo.
const CIRCULOS = [[451.6,112.6,64.7,"g"],[632.9,148.1,64.4,"n"],[275.2,178.1,63.8,"o"],[534.1,223.3,46.5,"n"],[401.1,228.3,46.7,"g"],[790.4,271.9,63.7,"o"],[665.1,284.8,45.8,"o"],[287.7,303.4,45.7,"o"],[476.0,292.0,33.7,"n"],[156.2,326.9,64.4,"n"],[578.7,313.1,32.8,"o"],[383.1,317.9,33.9,"g"],[651.0,384.5,33.9,"g"],[315.9,389.9,33.0,"o"],[739.0,404.3,46.7,"g"],[228.6,427.7,46.4,"n"],[852.3,457.1,64.6,"g"],[676.8,482.2,33.7,"n"],[116.0,516.2,64.7,"g"],[295.5,487.6,33.7,"n"],[741.9,543.8,46.5,"n"],[231.8,567.4,46.6,"g"],[656.0,575.4,32.6,"o"],[321.2,585.6,34.0,"g"],[812.0,646.1,64.5,"n"],[584.0,647.7,33.9,"g"],[684.4,661.8,45.7,"o"],[393.5,652.5,33.0,"o"],[181.2,693.2,63.6,"o"],[306.7,680.6,45.8,"o"],[485.9,673.5,33.7,"n"],[564.4,735.7,46.6,"g"],[424.6,738.4,46.5,"n"],[696.7,787.9,63.7,"o"],[321.7,808.3,64.4,"n"],[511.4,848.8,64.6,"g"]];
const TINTE = { g: "#95b200", n: "#070566", o: "#ff7f02" };

document.getElementById("logo-mini").innerHTML =
  CIRCULOS.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${TINTE[c]}"/>`).join("");

/* ---------- 1. Inicio: las burbujas se juntan y arman el logo ---------- */
function iniciarBurbujas() {
  const lienzo = document.querySelector(".burbujas");
  const ctx = lienzo.getContext("2d");
  const seccion = document.querySelector(".inicio");
  let ancho = 0, alto = 0, dpr = 1, visible = true, raf = 0;
  const puntero = { x: -9999, y: -9999, activo: false };
  const t0 = performance.now();
  const burbujas = CIRCULOS.map(([x, y, r, c], i) => {
    const s = Math.sin(i * 12.9898) * 43758.5453, azar = s - Math.floor(s);
    return { hx: x, hy: y, r, color: TINTE[c], x: 0, y: 0, vx: 0, vy: 0, demora: 120 + azar * 520, fase: azar * 6.28, ang: azar * 6.28 };
  });

  function colocar() {
    const r = lienzo.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    ancho = r.width; alto = r.height;
    lienzo.width = Math.round(ancho * dpr); lienzo.height = Math.round(alto * dpr);
    // Celular: logo arriba y centrado. Escritorio: a la derecha, del alto de la pantalla.
    const celular = ancho < 760;
    const lado = celular ? Math.min(ancho * 0.72, alto * 0.34) : Math.min(alto * 0.72, ancho * 0.4);
    const cx = celular ? ancho / 2 : ancho * 0.73, cy = celular ? alto * 0.27 : alto * 0.5;
    for (const b of burbujas) {
      b.tx = cx + (b.hx / 960 - 0.5) * lado;
      b.ty = cy + (b.hy / 960 - 0.5) * lado;
      b.tr = (b.r / 960) * lado;
      if (!b.x) { // posición de salida: repartidas fuera del logo
        b.x = cx + Math.cos(b.ang) * lado * (0.9 + b.fase / 9);
        b.y = alto + b.tr * 2 + Math.sin(b.ang) * lado * 0.3;
      }
    }
  }

  function paso(ahora) {
    const t = ahora - t0;
    const avance = sujetar(window.scrollY / (seccion.offsetHeight * 0.9), 0, 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, ancho, alto);
    for (const b of burbujas) {
      // Al bajar, las burbujas suben y se abren; las grandes más rápido (profundidad).
      const deriva = avance * avance;
      const destinoX = b.tx + (b.tx - ancho * 0.6) * deriva * 0.5;
      const destinoY = b.ty - deriva * (alto * 0.35 + b.tr * 6) + Math.sin(t / 1400 + b.fase) * 3;
      if (t > b.demora) {
        let fx = (destinoX - b.x) * 0.075, fy = (destinoY - b.y) * 0.075;
        if (puntero.activo) { // el dedo o el mouse las aparta
          const dx = b.x - puntero.x, dy = b.y - puntero.y, d2 = dx * dx + dy * dy, radio = 140;
          if (d2 < radio * radio) { const d = Math.sqrt(d2) || 1, f = (1 - d / radio) * 2.4; fx += (dx / d) * f; fy += (dy / d) * f; }
        }
        b.vx = (b.vx + fx) * 0.8; b.vy = (b.vy + fy) * 0.8;
        b.x += b.vx; b.y += b.vy;
      }
      const aparece = sujetar((t - b.demora) / 380, 0, 1);
      ctx.globalAlpha = aparece * (1 - avance * 0.85);
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.tr * (0.6 + 0.4 * aparece), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    raf = visible && !document.hidden ? requestAnimationFrame(paso) : 0;
  }

  function quietas() { // sin movimiento: el logo armado y listo
    colocar();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, ancho, alto);
    for (const b of burbujas) { ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.tx, b.ty, b.tr, 0, Math.PI * 2); ctx.fill(); }
  }

  if (quieto.matches) { quietas(); addEventListener("resize", quietas); return; }
  colocar();
  addEventListener("resize", colocar);
  const seguir = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(paso); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; seguir(); }).observe(seccion);
  document.addEventListener("visibilitychange", seguir);
  lienzo.addEventListener("pointermove", (e) => { puntero.x = e.offsetX; puntero.y = e.offsetY; puntero.activo = true; });
  lienzo.addEventListener("pointerleave", () => { puntero.activo = false; });
  seguir();
}

/* ---------- 2. Escenario: la bolsa se rebobina con el desplazamiento ---------- */
function iniciarEscenario() {
  const seccion = document.querySelector(".escenario");
  const lienzo = seccion.querySelector(".escenario__lienzo");
  const pasos = [...seccion.querySelectorAll(".paso")];
  const puntos = [...seccion.querySelectorAll(".progreso i")];
  const secuencia = new Secuencia(lienzo, "media/bolsa");
  lienzo.addEventListener("secuencia:fondo", (e) => seccion.style.setProperty("--fondo-escenario", e.detail));
  let pendiente = false;
  const actualizar = () => {
    pendiente = false;
    const r = seccion.getBoundingClientRect();
    const recorrido = seccion.offsetHeight - innerHeight;
    const avance = quieto.matches ? 1 : sujetar(-r.top / recorrido, 0, 1);
    // La bolsa termina un poco antes del final, para que el logo armado se quede a la vista.
    secuencia.dibujar(sujetar(avance / 0.86, 0, 1));
    const cual = Math.min(2, Math.floor(avance * 3));
    pasos.forEach((p, i) => p.classList.toggle("activo", quieto.matches || i === cual));
    puntos.forEach((p, i) => p.classList.toggle("activo", i <= cual));
  };
  addEventListener("scroll", () => { if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); } }, { passive: true });
  secuencia.listo.then(actualizar);
  actualizar();
}

/* ---------- Datos: catalogo.json (productos reales de las fotos públicas de Tiendas Infinito, sin precios) ---------- */
const CAT = await (await fetch("catalogo.json")).json();
const M = "media/productos/";
const PRODUCTOS = CAT.productos;
const SEDES = CAT.sedes;
const porId = (id) => PRODUCTOS.find((p) => p.id === id);
const SACO = porId("saco");
const SACOS = SACO.variantes;
const EXTRAS = PRODUCTOS.filter((p) => !p.foto && !p.variantes).map((p) => p.img);
const PINTAS = CAT.pintas.map(porId).filter(Boolean);
const SECCIONES = ["Todo", ...new Set(PRODUCTOS.map((p) => p.seccion))];
const suave = (t) => t * t * (3 - 2 * t);
const tramo = (p, a, b) => suave(sujetar((p - a) / (b - a), 0, 1));
const mezclar = (a, b, t) => a + (b - a) * t;
const varianteDe = new Map(PRODUCTOS.filter((p) => p.variantes).map((p) => [p.id, 0]));
const imagenDe = (p) => M + (p.variantes ? p.variantes[varianteDe.get(p.id)].img : p.img);

// Cambia con transición de vista si se puede; si no, directo.
// En el celular el detalle es una hoja que sube desde abajo: ahí la transición compartida estorba.
const angosta = matchMedia("(max-width: 760px)");
function transicion(cambio, { tambienEnCelular = true } = {}) {
  if (!document.startViewTransition || quieto.matches || (!tambienEnCelular && angosta.matches)) { cambio(); return Promise.resolve(); }
  return document.startViewTransition(cambio).finished;
}

/* ---------- Pedido: se arma en la página y se envía al WhatsApp de la tienda ---------- */
const CLAVE = "infinito-pedido-v1";
const botonesPedido = () => [...document.querySelectorAll(".abrir-pedido[aria-label]")];
// El contador visible: el de la barra inferior en el celular, el de arriba en el computador.
const cuentaVisible = () => [...document.querySelectorAll(".carrito-cuenta")].find((c) => c.getClientRects().length && c.offsetParent) || document.querySelector(".carrito-cuenta");
const panel = document.querySelector(".pedido");
let pedido = (() => {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) || "{}");
    return { codigo: g.codigo, sede: g.sede, lineas: (g.lineas || []).filter((l) => porId(l.pid) && l.cant > 0) };
  } catch { return { lineas: [] }; }
})();
const nuevoCodigo = () => {
  const d = new Date(), dd = (n) => String(n).padStart(2, "0");
  return `W${String(d.getFullYear()).slice(2)}${dd(d.getMonth() + 1)}${dd(d.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
};
if (!pedido.codigo) pedido.codigo = nuevoCodigo();

function datosDe(l) {
  const p = porId(l.pid), v = p.variantes ? p.variantes.find((x) => x.id === l.vid) : null;
  return { p, v, ref: v?.ref || p.ref, img: M + (v?.img || p.img), color: v ? v.nombre.toLowerCase() + (v.detalle ? " " + v.detalle : "") : "" };
}

function textoPedido() {
  const nombre = panel.querySelector(".pedido__nombre").value.trim();
  const nota = panel.querySelector(".pedido__nota").value.trim();
  const sede = panel.querySelector(".pedido__sede").value;
  const pago = panel.querySelector(".pedido__pago input:checked")?.value || "En la tienda";
  const lineas = pedido.lineas.map((l, i) => {
    const { p, ref, color } = datosDe(l);
    return `${i + 1}. ${p.nombre}${p.nombre.includes(ref) ? "" : ` (Ref. ${ref})`}${color ? ", color " + color : ""}${l.talla ? ", talla " + l.talla : ""}, cantidad ${l.cant}`;
  });
  return [`Hola, Tiendas Infinito. Quiero hacer este pedido (código ${pedido.codigo}):`, "", ...lineas, "",
    `Recojo en: ${sede}`, `Forma de pago: ${pago}`, nombre ? `Mi nombre: ${nombre}` : "", nota ? `Nota: ${nota}` : "", "",
    "¿Me confirman precio y disponibilidad? Gracias."].filter((x, i, a) => x !== "" || (a[i - 1] !== "" && i > 0)).join("\n");
}

function pintarPedido() {
  const total = pedido.lineas.reduce((s, l) => s + l.cant, 0);
  document.querySelectorAll(".carrito-cuenta").forEach((c) => { c.textContent = total; });
  botonesPedido().forEach((b) => b.setAttribute("aria-label", `Ver mi pedido, ${total} ${total === 1 ? "producto" : "productos"}`));
  panel.querySelector(".pedido__vaciar").hidden = pedido.lineas.length === 0;
  panel.querySelector(".pedido__lista").innerHTML = pedido.lineas.map((l, i) => {
    const { p, ref, img, color } = datosDe(l);
    return `<li class="linea" data-i="${i}">
      <img src="${img}" alt="">
      <div><div class="linea__nombre">${p.nombre}</div>
        <div class="linea__det">Ref. ${ref}${color ? " · " + color : ""}${l.talla ? " · talla " + l.talla : ""}</div></div>
      <div class="linea__cant"><button type="button" data-d="-1" aria-label="Quitar uno">−</button><span>${l.cant}</span><button type="button" data-d="1" aria-label="Agregar uno">+</button></div>
    </li>`;
  }).join("");
  panel.querySelector(".pedido__vacio").hidden = pedido.lineas.length > 0;
  panel.querySelector(".pedido__datos").hidden = pedido.lineas.length === 0;
  const enviar = panel.querySelector(".pedido__enviar");
  enviar.setAttribute("aria-disabled", String(pedido.lineas.length === 0));
  enviar.href = `https://wa.me/${CAT.whatsapp}?text=${encodeURIComponent(textoPedido())}`;
  localStorage.setItem(CLAVE, JSON.stringify(pedido));
}

// La foto "vuela" al botón del pedido y el número salta.
function volar(img) {
  const cuenta = cuentaVisible();
  const saltar = () => { cuenta.classList.remove("salta"); void cuenta.offsetWidth; cuenta.classList.add("salta"); };
  if (!img || quieto.matches || !img.animate) return saltar();
  const a = img.getBoundingClientRect(), b = cuenta.getBoundingClientRect();
  if (!a.width) return saltar();
  const c = document.createElement("img");
  c.src = img.currentSrc || img.src; c.className = "vuela";
  Object.assign(c.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px" });
  document.body.appendChild(c);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  c.animate([
    { transform: "translate(0,0) scale(1)", opacity: 1 },
    { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 80}px) scale(.45)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${dx}px, ${dy}px) scale(.06)`, opacity: 0.3 },
  ], { duration: 750, easing: "cubic-bezier(.5,0,.2,1)" }).onfinish = () => { c.remove(); saltar(); };
}

// Aviso flotante sobre la barra inferior: "Agregado …" con un botón para ver el pedido.
let esperaAviso = 0;
function avisar(texto) {
  const a = document.querySelector(".aviso-pedido");
  a.querySelector(".aviso-pedido__texto").textContent = texto;
  a.hidden = false;
  clearTimeout(esperaAviso);
  const ocultar = () => { esperaAviso = setTimeout(() => { a.hidden = true; }, 7000); };
  a.onpointerenter = () => clearTimeout(esperaAviso); // no se va mientras el dedo o el mouse están encima
  a.onpointerleave = ocultar;
  ocultar();
}
const faltaTalla = (p, talla) => !!(p.tallas && p.tallas.length > 1 && !talla);
// Señala el grupo de tallas (se sacude y se resalta) en vez de mostrar un texto que empuja el botón.
function pedirTalla(grupo) {
  grupo.classList.remove("falta-talla"); void grupo.offsetWidth; grupo.classList.add("falta-talla");
  grupo.scrollIntoView({ block: "center", behavior: quieto.matches ? "auto" : "smooth" });
  setTimeout(() => grupo.classList.remove("falta-talla"), 1600);
}

function agregar({ pid, vid, talla }, img) {
  const p = porId(pid);
  if (faltaTalla(p, talla)) return { error: true, texto: "Elige una talla primero." };
  if (p.tallas && p.tallas.length === 1) talla = talla || p.tallas[0];
  const igual = pedido.lineas.find((l) => l.pid === pid && l.vid === vid && l.talla === talla);
  if (igual) igual.cant += 1; else pedido.lineas.push({ pid, vid, talla, cant: 1 });
  pintarPedido();
  volar(img);
  const { color } = datosDe({ pid, vid, talla, cant: 1 });
  const texto = `Agregado: ${p.nombre}${color ? " " + color : ""}${talla ? ", talla " + talla : ""}.`;
  avisar(texto);
  return { texto };
}

function iniciarPedido() {
  panel.querySelector(".pedido__sede").innerHTML = SEDES.map((s) => `<option value="${s.ciudad}, ${s.direccion}">${s.ciudad}, ${s.direccion}</option>`).join("");
  if (pedido.sede) panel.querySelector(".pedido__sede").value = pedido.sede;
  document.querySelectorAll(".abrir-pedido").forEach((b) => b.addEventListener("click", () => {
    document.querySelector(".aviso-pedido").hidden = true;
    if (dialogo.open) dialogo.close();
    pintarPedido(); panel.showModal();
  }));
  panel.querySelector(".pedido__vaciar").addEventListener("click", () => {
    if (!confirm("¿Vaciar tu pedido?")) return;
    pedido.lineas = []; pintarPedido();
  });
  panel.addEventListener("click", (e) => {
    if (e.target === panel) return panel.close();
    const b = e.target.closest(".linea__cant button");
    if (b) {
      const l = pedido.lineas[Number(b.closest(".linea").dataset.i)];
      l.cant += Number(b.dataset.d);
      if (l.cant <= 0) pedido.lineas.splice(pedido.lineas.indexOf(l), 1);
      pintarPedido();
    }
    if (e.target.closest(".pedido__enviar") && pedido.lineas.length) {
      // El enlace abre WhatsApp; el pedido queda guardado por si la persona vuelve. Uno nuevo lleva otro código.
      const codigo = pedido.codigo;
      setTimeout(() => {
        pedido = { codigo: nuevoCodigo(), sede: pedido.sede, lineas: [] }; pintarPedido(); panel.close();
        avisar(`Listo: tu pedido ${codigo} quedó escrito en WhatsApp. Solo toca Enviar allá.`);
      }, 400);
    }
  });
  panel.querySelector(".pedido__sede").addEventListener("change", (e) => { pedido.sede = e.target.value; pintarPedido(); });
  panel.querySelectorAll(".pedido__nombre, .pedido__nota, .pedido__pago input").forEach((x) => x.addEventListener("input", pintarPedido));
  pintarPedido();
}

/* ---------- 3. Vitrina: flotan, la cámara entra, los sacos se alinean y queda la ficha ---------- */
function iniciarVitrina() {
  const seccion = document.querySelector(".vitrina");
  const escena = seccion.querySelector(".vitrina__escena");
  const fondo = seccion.querySelector(".vitrina__fondo span");
  const palabra = seccion.querySelector(".vitrina__color");
  const intro = seccion.querySelector(".vitrina__intro");
  const ficha = seccion.querySelector(".vitrina__ficha");
  let elegido = 0, talla = null, visible = false, raf = 0;
  // Posición en la nube: [x, y, profundidad]; el primero (celeste) es el protagonista.
  const NUBE = [[.5, .48, 1], [.2, .24, .55], [.8, .26, .65], [.64, .84, .45], [.86, .7, .5], [.36, .12, .3], [.95, .45, .35], [.07, .36, .28]];
  const piezas = [...SACOS.map((s) => s.img), ...EXTRAS].slice(0, NUBE.length).map((src, i) => {
    const img = new Image();
    img.dataset.src = M + src; img.alt = ""; img.className = "prenda-v"; img.decoding = "async"; img.draggable = false;
    escena.appendChild(img);
    return { img, i, saco: i < SACOS.length, nube: NUBE[i], cur: null, aspecto: 1.1 };
  });
  piezas.forEach((p) => p.img.addEventListener("load", () => { p.aspecto = p.img.naturalHeight / p.img.naturalWidth; }, { once: true }));

  let W = 0, H = 0, base = 0, celular = false;
  const medir = () => {
    const r = escena.getBoundingClientRect(); W = r.width; H = r.height; celular = W < 760;
    base = celular ? Math.min(W * 0.4, H * 0.24) : Math.min(W * 0.2, H * 0.36);
    for (const p of piezas) p.img.style.setProperty("--w", base + "px");
  };

  function destino(p, avance, t) {
    const [fx, fy, z] = p.nube;
    const deriva = quieto.matches ? 0 : Math.sin(t / 1700 + p.i * 1.7);
    // A. Nube: más grande y nítido lo cercano.
    let x = W * fx, y = H * fy + deriva * 10 * z, s = 0.45 + 0.75 * z, b = (1 - z) * 6, o = 1, r = deriva * 3;
    // B. La cámara entra: todo se abre y lo que pasa cerca se desenfoca y se va.
    const d = tramo(avance, 0.1, 0.4);
    if (d > 0) {
      const z2 = z + d * (celular ? 0.5 : 0.95), abre = 1 + d * (celular ? 0.45 : 1.4);
      x = W / 2 + (x - W / 2) * abre; y = H / 2 + (y - H / 2) * abre;
      s = 0.45 + 0.75 * z2; b = Math.abs(z2 - 1) * 9; o = 1 - tramo(z2, 1.25, 1.75);
    }
    // C. Los sacos vuelven en fila; lo demás ya se fue.
    const c = tramo(avance, 0.4, 0.62);
    if (p.saco) {
      const n = SACOS.length;
      const hueco = celular ? W / (n + 0.2) : Math.min(W * 0.17, 250);
      const fila = { x: W / 2 + (p.i - (n - 1) / 2) * hueco, y: H * (celular ? 0.42 : 0.5), s: (hueco * 0.92) / base, b: 0, o: 1, r: 0 };
      x = mezclar(x, fila.x, c); y = mezclar(y, fila.y, c); s = mezclar(s, fila.s, c); b = mezclar(b, 0, c); o = mezclar(o, 1, c); r = mezclar(r, 0, c);
      // D. Ficha: el elegido al frente; los demás se apartan a su lado y desaparecen.
      const f = tramo(avance, 0.64, 0.84);
      const heroeX = celular ? W / 2 : W * 0.36, heroeY = H * (celular ? 0.36 : 0.5);
      const heroeS = (celular ? Math.min(W * 0.74, H * 0.42) : Math.min(W * 0.36, H * 0.66)) / base;
      const lado = p.i - elegido;
      const fin = lado === 0
        ? { x: heroeX, y: heroeY, s: heroeS, b: 0, o: 1, r: 0 }
        : { x: heroeX + lado * W * 0.22, y: heroeY + 30, s: heroeS * 0.55, b: 6, o: 0, r: lado * 4 };
      x = mezclar(x, fin.x, f); y = mezclar(y, fin.y, f); s = mezclar(s, fin.s, f); b = mezclar(b, fin.b, f); o = mezclar(o, fin.o, f); r = mezclar(r, fin.r, f);
    } else {
      o *= 1 - c;
    }
    return { x, y, s, b, o, r };
  }

  function pintar(t, inmediato) {
    const recorrido = seccion.offsetHeight - innerHeight;
    const avance = quieto.matches ? 1 : sujetar(-seccion.getBoundingClientRect().top / recorrido, 0, 1);
    for (const p of piezas) {
      const d = destino(p, avance, t);
      if (!p.cur || inmediato) p.cur = { ...d };
      else for (const k in d) p.cur[k] += (d[k] - p.cur[k]) * 0.16; // suaviza el desplazamiento y los cambios de color
      const { x, y, s, b, o, r } = p.cur, w = base, h = base * p.aspecto;
      const st = p.img.style;
      st.transform = `translate3d(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px, 0) scale(${s.toFixed(3)}) rotate(${r.toFixed(2)}deg)`;
      st.filter = b > 0.3 ? `blur(${b.toFixed(1)}px) drop-shadow(0 30px 30px rgb(7 5 102 / .16))` : "";
      st.opacity = o.toFixed(3);
      st.visibility = o < 0.01 ? "hidden" : "visible";
    }
    fondo.style.transform = `translateX(${(10 - avance * 55).toFixed(2)}%)`;
    fondo.style.opacity = ((celular ? 0.45 : 1) * (1 - tramo(avance, 0.62, 0.78))).toFixed(3);
    intro.style.opacity = (1 - tramo(avance, 0.06, 0.16)).toFixed(3);
    palabra.style.opacity = tramo(avance, 0.7, 0.86).toFixed(3);
    ficha.classList.toggle("visible", avance > 0.78);
  }

  function bucle(t) { pintar(t, false); raf = visible && !document.hidden ? requestAnimationFrame(bucle) : 0; }
  const seguir = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(bucle); };

  // Ficha: colores, tallas y agregar al pedido.
  const colores = ficha.querySelector(".ficha__colores"), tallas = ficha.querySelector(".ficha__tallas");
  const aviso = ficha.querySelector(".ficha__mensaje");
  ficha.querySelector(".ficha__nombre").textContent = SACO.nombre;
  colores.innerHTML = SACOS.map((s, i) => `<button class="muestra" type="button" data-bg="${M + s.img}"
    aria-label="${s.nombre}${s.detalle ? ", " + s.detalle : ""}" aria-pressed="${i === 0}"></button>`).join("");
  tallas.innerHTML = SACO.tallas.map((t) => `<button class="talla" type="button" aria-pressed="false">${t}</button>`).join("");
  const mostrarColor = () => {
    const s = SACOS[elegido];
    ficha.querySelector(".ficha__color").textContent = `${s.nombre}${s.detalle ? ", " + s.detalle : ""} (Ref. ${s.ref})`;
    palabra.textContent = s.nombre;
    palabra.style.setProperty("--tinte", s.tinte);
    colores.querySelectorAll(".muestra").forEach((b, i) => b.setAttribute("aria-pressed", i === elegido));
    if (quieto.matches) pintar(0, true);
  };
  colores.addEventListener("click", (e) => {
    const b = e.target.closest(".muestra"); if (!b) return;
    elegido = [...colores.children].indexOf(b); aviso.textContent = ""; mostrarColor();
  });
  tallas.addEventListener("click", (e) => {
    const b = e.target.closest(".talla"); if (!b) return;
    talla = b.textContent; tallas.querySelectorAll(".talla").forEach((x) => x.setAttribute("aria-pressed", x === b));
    aviso.textContent = ""; aviso.classList.remove("error");
  });
  ficha.querySelector(".ficha__pedir").addEventListener("click", () => {
    if (faltaTalla(SACO, talla)) return pedirTalla(tallas);
    agregar({ pid: SACO.id, vid: SACOS[elegido].id, talla }, piezas[elegido].img);
  });
  mostrarColor();

  // Las fotos se piden cuando la vitrina está a una pantalla de distancia, no al abrir la página.
  const cargar = () => {
    piezas.forEach((p) => { if (!p.img.src) p.img.src = p.img.dataset.src; });
    colores.querySelectorAll(".muestra").forEach((b) => { b.style.backgroundImage = `url(${b.dataset.bg})`; });
  };
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { cargar(); io.disconnect(); } }, { rootMargin: "100% 0px" }).observe(seccion);
  medir();
  addEventListener("resize", () => { medir(); pintar(performance.now(), true); });
  if (quieto.matches) { cargar(); Promise.all(piezas.map((p) => p.img.decode().catch(() => {}))).then(() => pintar(0, true)); return; }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; seguir(); }, { rootMargin: "20% 0px" }).observe(seccion);
  document.addEventListener("visibilitychange", seguir);
  pintar(performance.now(), true);
}

/* ---------- 4. Pruébate la pinta: carrusel 3D en bucle, con inercia, color de ambiente y piso ---------- */
// Color dominante de una foto (promedio de lo que no es casi blanco ni transparente), para el brillo de fondo.
function colorDominante(src) {
  return new Promise((listo) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = c.height = 24;
      const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, 24, 24);
      const d = x.getImageData(0, 0, 24, 24).data; let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 200 || d[i] + d[i + 1] + d[i + 2] > 700) continue;
        r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
      }
      listo(n ? `rgb(${Math.round(r / n)} ${Math.round(g / n)} ${Math.round(b / n)})` : "#c9cbe0");
    };
    img.onerror = () => listo("#c9cbe0");
    img.src = src;
  });
}

function iniciarPinta() {
  const seccion = document.querySelector(".pinta");
  const caja = seccion.querySelector(".pinta__carrusel");
  const pista = caja.querySelector(".pinta__pista");
  const info = seccion.querySelector(".pinta__info");
  const puntos = seccion.querySelector(".pinta__puntos");
  const espalda = seccion.querySelector(".pinta__espalda");
  const n = PINTAS.length;
  const mod = (a) => ((a % n) + n) % n;
  const fina = matchMedia("(hover: hover) and (pointer: fine)");
  pista.innerHTML = PINTAS.map((p, i) => `
    <li class="pinta__carta${p.foto ? "" : " recorte"}" data-i="${i}" aria-label="${p.nombre}">
      <div class="marco">
        <img src="${M + (p.variantes ? p.variantes[0].img : p.img)}" alt="${p.nombre}" loading="lazy" draggable="false">
        ${p.vuelta ? `<img class="vuelta" src="${M + p.vuelta}" alt="${p.nombre}, de espaldas" loading="lazy" draggable="false">` : ""}
        <div class="rotulo"><span>${p.nombre}</span><small>Ref. ${p.ref}</small></div>
      </div>
      <div class="piso" aria-hidden="true"></div>
    </li>`).join("");
  puntos.innerHTML = PINTAS.map((p, i) => `<button type="button" aria-label="${p.nombre}"></button>`).join("");
  const cartas = [...pista.children];
  const tonos = new Array(n).fill("#c9cbe0");
  // El color de ambiente se calcula cuando el carrusel está a una pantalla: así sus fotos no se bajan al abrir la página.
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    PINTAS.forEach((p, i) => colorDominante(M + (p.variantes ? p.variantes[0].img : p.img)).then((c) => {
      tonos[i] = c; cartas[i].querySelector(".marco").style.setProperty("--c", c);
      if (i === mod(Math.round(objetivo))) seccion.style.setProperty("--tono", c);
    }));
  }, { rootMargin: "100% 0px" }).observe(seccion);

  let pos = 0, vel = 0, objetivo = 0, raf = 0, arrastre = null, actual = -1;
  const separacion = () => cartas[0].offsetWidth * (caja.clientWidth < 760 ? 0.66 : 0.8);
  const distancia = (i, p) => { let d = mod(i - p + n / 2) - n / 2; return d; }; // en bucle: la más corta

  function anunciar() {
    const i = mod(Math.round(objetivo));
    if (i === actual) return;
    actual = i;
    const p = PINTAS[i];
    const extra = [p.detalle, p.tallas ? "talla " + p.tallas.join(", ") : ""].filter(Boolean).join("; ");
    info.querySelector("strong").textContent = p.nombre;
    info.querySelector("span").textContent = `${extra ? extra + ". " : ""}${i + 1} de ${n}.`;
    puntos.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
    cartas.forEach((c, k) => c.classList.toggle("activa", k === i));
    seccion.style.setProperty("--tono", tonos[i]);
    espalda.hidden = !p.vuelta;
    espalda.textContent = cartas[i].classList.contains("de-espaldas") ? "Ver de frente" : "Ver de espaldas";
  }

  function colocar() {
    const sep = separacion();
    cartas.forEach((c, i) => {
      const d = distancia(i, pos), a = Math.abs(d);
      c.style.transform = `translate(-50%, -50%) translateX(${(d * sep).toFixed(1)}px) translateZ(${(-a * 190).toFixed(1)}px) rotateY(${(-d * 24).toFixed(2)}deg) scale(${(1 - Math.min(a, 3) * 0.04).toFixed(3)})`;
      c.style.filter = a > 0.05 ? `blur(${Math.min(a * 2.4, 6).toFixed(2)}px) saturate(${(1 - Math.min(a, 1) * 0.35).toFixed(2)})` : "";
      c.style.opacity = sujetar(1.3 - a * 0.32, 0, 1).toFixed(3);
      c.style.zIndex = String(100 - Math.round(a * 10));
      c.style.visibility = a > 2.9 ? "hidden" : "visible";
      c.style.setProperty("--rotulo", sujetar(1 - a * 2.2, 0, 1).toFixed(3));
    });
  }

  // Resorte: llega al objetivo con un leve rebote, como algo con peso.
  function animar() {
    if (!arrastre) {
      vel = vel * 0.74 + (objetivo - pos) * 0.085;
      pos += vel;
      if (Math.abs(objetivo - pos) < 0.0008 && Math.abs(vel) < 0.0008) { pos = objetivo; vel = 0; }
    }
    colocar();
    raf = arrastre || pos !== objetivo || vel ? requestAnimationFrame(animar) : 0;
  }
  const mover = () => { if (quieto.matches) { pos = objetivo; vel = 0; colocar(); } else if (!raf) raf = requestAnimationFrame(animar); };
  const ir = (destino) => { objetivo = destino; anunciar(); mover(); };
  const irA = (i) => ir(Math.round(objetivo) + distancia(i, Math.round(objetivo)));
  const paso = (k) => ir(Math.round(objetivo) + k);

  seccion.querySelectorAll(".pinta__flecha").forEach((b) => b.addEventListener("click", () => paso(Number(b.dataset.dir))));
  puntos.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) irA([...puntos.children].indexOf(b)); });
  seccion.querySelector(".pinta__quiero").addEventListener("click", () => { const i = mod(Math.round(objetivo)); abrirDetalle(PINTAS[i], cartas[i].querySelector(".marco")); });
  espalda.addEventListener("click", () => { cartas[mod(Math.round(objetivo))].classList.toggle("de-espaldas"); actual = -1; anunciar(); });
  caja.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { paso(1); e.preventDefault(); }
    if (e.key === "ArrowLeft") { paso(-1); e.preventDefault(); }
    if (e.key === "Enter") seccion.querySelector(".pinta__quiero").click();
  });

  // Arrastre con inercia: al soltar, la velocidad decide cuántas tarjetas avanza.
  caja.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    arrastre = { x: e.clientX, inicio: pos, movio: false, carta: e.target.closest(".pinta__carta"), muestras: [{ t: e.timeStamp, x: e.clientX }] };
    caja.setPointerCapture(e.pointerId); caja.classList.add("arrastrando"); vel = 0;
    if (!raf) raf = requestAnimationFrame(animar);
  });
  caja.addEventListener("pointermove", (e) => {
    if (arrastre) {
      const dx = e.clientX - arrastre.x;
      if (Math.abs(dx) > 6) arrastre.movio = true;
      pos = arrastre.inicio - dx / separacion();
      arrastre.muestras.push({ t: e.timeStamp, x: e.clientX });
      if (arrastre.muestras.length > 6) arrastre.muestras.shift();
      return;
    }
    // Inclinación y brillo de la tarjeta activa con el puntero (solo con mouse).
    const carta = e.target.closest?.(".pinta__carta.activa");
    if (!fina.matches || quieto.matches) return;
    cartas.forEach((c) => { if (c !== carta) limpiarInclinacion(c); });
    if (!carta) return;
    const r = carta.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    const m = carta.querySelector(".marco").style;
    m.setProperty("--ry", ((px - 0.5) * 12).toFixed(2) + "deg");
    m.setProperty("--rx", ((0.5 - py) * 10).toFixed(2) + "deg");
    m.setProperty("--gx", (px * 100).toFixed(1) + "%"); m.setProperty("--gy", (py * 100).toFixed(1) + "%");
    m.setProperty("--brillo", "1");
  });
  const limpiarInclinacion = (c) => { const m = c.querySelector(".marco").style; m.setProperty("--rx", "0deg"); m.setProperty("--ry", "0deg"); m.setProperty("--brillo", "0"); };
  caja.addEventListener("pointerleave", () => cartas.forEach(limpiarInclinacion));
  const soltar = (e) => {
    if (!arrastre) return;
    const { movio, muestras, carta } = arrastre;
    arrastre = null; caja.classList.remove("arrastrando");
    if (!movio) {
      // Con el puntero capturado, e.target es el carrusel: la tarjeta tocada se guardó al empezar.
      const c = carta;
      if (!c) return ir(Math.round(objetivo));
      const i = Number(c.dataset.i);
      if (i === mod(Math.round(objetivo))) return abrirDetalle(PINTAS[i], c.querySelector(".marco"));
      return irA(i);
    }
    const a = muestras[0], b = muestras[muestras.length - 1];
    // Velocidad en tarjetas por milisegundo; con menos de 16 ms de muestra no es confiable y no se lanza.
    const v = b.t - a.t >= 16 ? (b.x - a.x) / (b.t - a.t) / separacion() : 0;
    vel = sujetar(-v * 16, -0.25, 0.25);
    const lanza = sujetar(-v * 220, -2, 2);
    ir(Math.round(pos + lanza));
  };
  caja.addEventListener("pointerup", soltar);
  caja.addEventListener("pointercancel", soltar);
  // Rueda o panel táctil en horizontal (sin secuestrar el desplazamiento vertical).
  let acumulado = 0, espera = 0;
  caja.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    acumulado += e.deltaX;
    if (Math.abs(acumulado) > 50 && performance.now() > espera) { paso(Math.sign(acumulado)); acumulado = 0; espera = performance.now() + 260; }
  }, { passive: false });
  addEventListener("resize", colocar);

  // Una sola pista la primera vez que se ve: las tarjetas "respiran" hacia la izquierda para invitar a deslizar.
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    if (!quieto.matches) setTimeout(() => { vel = 0.11; mover(); }, 350);
  }, { threshold: 0.6 }).observe(caja);

  colocar(); anunciar();
}

/* ---------- 5. Catálogo con fotos reales ---------- */
function iniciarCatalogo() {
  const rejilla = document.querySelector(".rejilla");
  const filtros = document.querySelector(".filtros");
  rejilla.innerHTML = PRODUCTOS.map((p) => `
    <li class="tarjeta" data-seccion="${p.seccion}" style="view-transition-name: t-${p.id}">
      <button class="tarjeta__boton" type="button" data-id="${p.id}" aria-label="Ver ${p.nombre}">
        <div class="tarjeta__arte${p.foto ? " foto" : ""}" style="--burbuja:${p.seccion === "Hombre" ? "#070566" : "#ff7f02"}">
          <img src="${imagenDe(p)}" alt="${p.nombre}" loading="lazy">
        </div>
        <div class="tarjeta__pie">
          <div><div class="tarjeta__nombre">${p.nombre}</div><div class="tarjeta__seccion">${p.seccion}, Ref. ${p.ref}</div></div>
          <div class="tarjeta__precio">En tienda</div>
        </div>
      </button>
      ${p.variantes ? `<div class="colores" role="group" aria-label="Colores de ${p.nombre}">
        ${p.variantes.map((v, i) => `<button class="muestra-chica" type="button" style="--c:${v.c}" data-id="${p.id}" data-v="${i}" aria-label="${v.nombre}" aria-pressed="${i === 0}"></button>`).join("")}
      </div>` : ""}
    </li>`).join("");

  filtros.innerHTML = SECCIONES.map((s, i) => `<button class="filtro" type="button" aria-pressed="${i === 0}">${s}</button>`).join("");
  filtros.addEventListener("click", (e) => {
    const b = e.target.closest(".filtro");
    if (!b || b.getAttribute("aria-pressed") === "true") return;
    transicion(() => {
      filtros.querySelectorAll(".filtro").forEach((x) => x.setAttribute("aria-pressed", x === b));
      for (const t of rejilla.children) t.hidden = b.textContent !== "Todo" && t.dataset.seccion !== b.textContent;
    });
  });
  rejilla.addEventListener("click", (e) => {
    const m = e.target.closest(".muestra-chica");
    if (m) {
      varianteDe.set(m.dataset.id, Number(m.dataset.v));
      m.parentElement.querySelectorAll(".muestra-chica").forEach((x) => x.setAttribute("aria-pressed", x === m));
      const img = m.closest(".tarjeta").querySelector(".tarjeta__arte img");
      img.style.opacity = 0;
      setTimeout(() => { img.src = imagenDe(porId(m.dataset.id)); img.onload = () => { img.style.opacity = 1; }; }, 180);
      return;
    }
    const boton = e.target.closest(".tarjeta__boton");
    if (boton) abrirDetalle(porId(boton.dataset.id), boton.querySelector(".tarjeta__arte"));
  });
}

/* ---------- Detalle: la prenda "vuela" de la tarjeta al detalle ---------- */
const dialogo = document.querySelector(".detalle");
let actual = null, arteOrigen = null, talla = null;

function pintarDetalleArte() {
  const arte = dialogo.querySelector(".detalle__arte");
  arte.classList.toggle("foto", !!actual.foto);
  arte.innerHTML = `<img src="${imagenDe(actual)}" alt="${actual.nombre}">`;
}

function abrirDetalle(p, arte) {
  actual = p; arteOrigen = arte; talla = p.tallas && p.tallas.length === 1 ? p.tallas[0] : null;
  dialogo.querySelector(".detalle__seccion").textContent = `${p.seccion}, Ref. ${p.variantes ? p.variantes[varianteDe.get(p.id)].ref : p.ref}`;
  dialogo.querySelector("#detalle-nombre").textContent = p.nombre;
  dialogo.querySelector(".detalle__precio").textContent = "Precio: te lo confirman por WhatsApp. Separado o Sistecrédito.";
  pintarDetalleArte();
  const colores = dialogo.querySelector(".detalle__colores");
  colores.hidden = !p.variantes;
  colores.querySelector("div").innerHTML = (p.variantes || []).map((v, i) =>
    `<button class="muestra-chica" type="button" style="--c:${v.c}" data-v="${i}" aria-label="${v.nombre}" aria-pressed="${i === varianteDe.get(p.id)}"></button>`).join("");
  const tallas = dialogo.querySelector(".detalle__tallas");
  tallas.querySelector("legend").textContent = p.tallas ? "Talla" : "Talla: la confirmas con la tienda";
  tallas.querySelector("div").innerHTML = (p.tallas || []).map((t) =>
    `<button class="talla" type="button" aria-pressed="${t === talla}">${t}</button>`).join("");
  const aviso = dialogo.querySelector(".detalle__mensaje");
  aviso.textContent = ""; aviso.classList.remove("error");
  arte.style.viewTransitionName = "arte-activo";
  transicion(() => {
    arte.style.viewTransitionName = "";
    dialogo.querySelector(".detalle__arte").style.viewTransitionName = "arte-activo";
    dialogo.showModal();
  }, { tambienEnCelular: false });
}

function cerrarDetalle() {
  const arteDetalle = dialogo.querySelector(".detalle__arte");
  return transicion(() => {
    arteDetalle.style.viewTransitionName = "";
    dialogo.close();
    if (arteOrigen) {
      // Lleva a la tarjeta el color elegido en el detalle.
      const li = arteOrigen.closest(".tarjeta");
      if (li) {
        arteOrigen.querySelector("img").src = imagenDe(actual);
        li.querySelectorAll(".muestra-chica").forEach((x) => x.setAttribute("aria-pressed", Number(x.dataset.v) === varianteDe.get(actual.id)));
      }
      arteOrigen.style.viewTransitionName = "arte-activo";
    }
  }, { tambienEnCelular: false }).then(() => { if (arteOrigen) arteOrigen.style.viewTransitionName = ""; });
}

dialogo.addEventListener("click", (e) => {
  if (e.target === dialogo) return cerrarDetalle();
  const aviso = dialogo.querySelector(".detalle__mensaje");
  const m = e.target.closest(".muestra-chica");
  if (m) {
    varianteDe.set(actual.id, Number(m.dataset.v));
    dialogo.querySelectorAll(".detalle__colores .muestra-chica").forEach((x) => x.setAttribute("aria-pressed", x === m));
    dialogo.querySelector(".detalle__seccion").textContent = `${actual.seccion}, Ref. ${actual.variantes[varianteDe.get(actual.id)].ref}`;
    transicion(pintarDetalleArte);
  }
  const t = e.target.closest(".talla");
  if (t) {
    talla = t.textContent; aviso.textContent = ""; aviso.classList.remove("error");
    dialogo.querySelectorAll(".detalle__tallas .talla").forEach((x) => x.setAttribute("aria-pressed", x === t));
  }
  if (e.target.closest(".detalle__pedir")) {
    if (faltaTalla(actual, talla)) return pedirTalla(dialogo.querySelector(".detalle__tallas"));
    const v = actual.variantes ? actual.variantes[varianteDe.get(actual.id)].id : undefined;
    const datos = { pid: actual.id, vid: v, talla }, origen = arteOrigen;
    cerrarDetalle().then(() => agregar(datos, origen?.querySelector("img")));
  }
});
dialogo.querySelector(".detalle__cerrar").addEventListener("submit", (e) => { e.preventDefault(); cerrarDetalle(); });
dialogo.addEventListener("cancel", (e) => { e.preventDefault(); cerrarDetalle(); });

/* ---------- 6. Tiendas ---------- */
document.querySelector(".sedes").innerHTML = SEDES.map((s) =>
  `<li class="sede" style="--c:${s.c}"><strong>${s.ciudad}</strong><span>${s.direccion}</span></li>`).join("");

iniciarBurbujas();
iniciarEscenario();
iniciarPedido();
iniciarVitrina();
iniciarPinta();
iniciarCatalogo();
requestAnimationFrame(() => document.documentElement.classList.add("listo"));

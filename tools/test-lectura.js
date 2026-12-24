#!/usr/bin/env node
/* Prueba de la lectura por color y posición (bloque //<LECTURA>) con pantallas dibujadas a 540 × 1212 con las medidas y los
   colores del juego. Uso: node tools/test-lectura.js */
const S = require('./cargar.js')(), {LEC} = S, W = LEC.W, H = LEC.H;
const NOCHE = [25, 40, 70], DIA = [150, 205, 235], ROSA = [225, 150, 240], GASTADO = [75, 55, 95], ROJO = [225, 50, 45], CAIDA = [70, 55, 55], PANEL = [205, 210, 220];
function pantalla(fondo){
  const data = new Uint8ClampedArray(W * H * 4), im = {data, width:W, height:H};
  im.caja = (x0, y0, x1, y1, c) => { for(let y = Math.max(0, Math.round(y0)); y < Math.min(H, y1); y++) for(let x = Math.max(0, Math.round(x0)); x < Math.min(W, x1); x++){ const k = (y * W + x) * 4; data[k] = c[0]; data[k+1] = c[1]; data[k+2] = c[2]; data[k+3] = 255; } return im; };
  im.disco = (cx, cy, r, f) => { for(let y = Math.ceil(cy - r); y <= cy + r; y++) for(let x = Math.ceil(cx - r); x <= cx + r; x++) if((x - cx) ** 2 + (y - cy) ** 2 <= r * r) im.caja(x, y, x + 1, y + 1, f(y)); return im; };
  im.panel = (lado, y, bolas, esc) => { const yo = lado === 'yo'; im.caja(yo ? 11 : 321, y - 44, yo ? 219 : 529, y + 16, PANEL);
    LEC.BOLAS[lado].forEach((x, i) => im.disco(x, y, 10, () => (yo ? i >= 3 - bolas : i >= 3 - bolas) ? ROJO : CAIDA));
    LEC.ESC[lado].forEach((x, i) => im.disco(x, y, 9, () => (i < esc) ? ROSA : GASTADO)); return im; };
  im.barra = (x, y, v, c, naranja) => { im.caja(x - 3, y - 3, x + LEC.BARRA + 3, y + 11, [235, 235, 235]); im.caja(x, y, x + LEC.BARRA, y + 8, [20, 25, 30]);
    im.caja(x, y, x + LEC.BARRA * v, y + 8, c); if(naranja) im.caja(x + LEC.BARRA * v, y, x + LEC.BARRA * (v + naranja), y + 8, [240, 150, 40]); return im; };
  im.boton = (x, v) => im.disco(x, LEC.BOTON_Y, LEC.BOTON_R, y => y > LEC.BOTON_Y + LEC.BOTON_R - 2 * LEC.BOTON_R * v ? [130, 205, 230] : [38, 48, 58]);
  return im.caja(0, 0, W, H, fondo);
}
const VERDE = [28, 255, 189], AMARILLO = [255, 252, 115], SALMON = [240, 100, 100], cerca = (a, b, t = 0.03) => a != null && Math.abs(a - b) <= t;
const casos = [];
for(const [nf, fondo] of [['noche', NOCHE], ['día', DIA]]) for(const [b, e] of [[3, 2], [2, 1], [1, 0]])
  casos.push([`Recuadros de ${nf}: ${b} Poké Balls y ${e} escudos en los dos lados`, () => { const im = pantalla(fondo).panel('yo', 143, b, e).panel('riv', 143, b, e);
    return ['yo', 'riv'].every(l => { const p = S.lecPanel(im, l); return p && p.bolas === b && p.esc === e; }); }]);
casos.push(
  ['Los recuadros más arriba (otro móvil) también se leen', () => { const p = S.lecPanel(pantalla(NOCHE).panel('yo', 115, 3, 2), 'yo'); return p && p.bolas === 3 && p.esc === 2; }],
  ['Sin recuadros no se inventa nada, ni de noche ni con cielo claro', () => [NOCHE, DIA, PANEL].every(f => !S.lecPanel(pantalla(f), 'yo') && !S.lecPanel(pantalla(f), 'riv'))],
  ['Barras de vida: verde, amarilla y roja, cada una en su lado', () => { const r = S.lecBarras(pantalla(NOCHE).barra(40, 520, 0.8, VERDE).barra(340, 430, 0.4, AMARILLO)), s = S.lecBarras(pantalla(NOCHE).barra(340, 430, 0.15, SALMON));
    return cerca(r.yo, 0.8) && cerca(r.riv, 0.4) && cerca(s.riv, 0.15) && s.yo === null; }],
  ['Con el trozo naranja del golpe cuenta solo lo que queda', () => cerca(S.lecBarras(pantalla(NOCHE).barra(40, 520, 0.5, VERDE, 0.2)).yo, 0.5)],
  ['Barra con el marco apagado y la parte vacía medio transparente (así parpadea en el juego)', () => { const im = pantalla(DIA);
    im.caja(36, 516, 40 + LEC.BARRA + 4, 532, [110, 150, 195]).caja(40, 520, 40 + LEC.BARRA, 528, [70, 85, 110]).caja(40, 520, 40 + LEC.BARRA * 0.3, 528, AMARILLO); return cerca(S.lecBarras(im).yo, 0.3); }],
  ['El color tiene que cuadrar con lo llena que está: un efecto amarillo no es una barra llena', () => S.lecBarras(pantalla(NOCHE).barra(340, 430, 1, AMARILLO)).riv === null],
  ['Una Poké Ball oscura detrás de una roja es una animación por encima: esa lectura no vale', () => { const im = pantalla(NOCHE).panel('riv', 143, 3, 2); im.disco(LEC.BOLAS.riv[2], 143, 10, () => CAIDA); return S.lecPanel(im, 'riv') === null; }],
  ['Un botón: la energía según lo lleno que está', () => [0.25, 0.5, 0.75].every(v => { const b = S.lecBotones(pantalla(NOCHE).boton(270, v)); return b.n === 1 && cerca(b.f[0], v, 0.05); })],
  ['Un botón lleno', () => { const b = S.lecBotones(pantalla(NOCHE).boton(270, 1)); return b.n === 1 ? b.f[0] === 1 : b.c === 1 || b.c == null; }],
  ['Un botón vacío no es energía', () => { const b = S.lecBotones(pantalla([12, 25, 28]).boton(270, 0)); return b.n === 0 && !b.c; }],
  ['Dos botones, cada uno con lo suyo', () => { const b = S.lecBotones(pantalla(NOCHE).boton(167, 0.55).boton(373, 0.7)); return b.n === 2 && cerca(b.f[0], 0.55, 0.05) && cerca(b.f[1], 0.7, 0.05); }],
  ['La pregunta del escudo se reconoce, y la pantalla normal no', () => { const p = pantalla(NOCHE).caja(0, 700, W, H, [15, 22, 30]).caja(212, 958, 330, 1092, [215, 150, 225]); return S.lecPregunta(p) && !S.lecPregunta(pantalla(NOCHE)) && !S.lecPregunta(pantalla(DIA)); }]
);
let ok = 0; for(const [n, f] of casos){ let b = false, x = ''; try{ b = f(); }catch(e){ x = ' · ' + e.message; } if(b) ok++; console.log(`${b ? '✓' : '✗'} ${n}${x}`); }
console.log(`\n${ok} de ${casos.length} correctos.`);
process.exit(ok === casos.length ? 0 : 1);

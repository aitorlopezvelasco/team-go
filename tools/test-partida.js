#!/usr/bin/env node
/* Prueba de la partida de hito a hito (bloque //<PARTIDA> de la plantilla) con secuencias de lecturas.
   Uso: node tools/test-partida.js   (no necesita datos/) */
const fs = require('fs'), path = require('path');
const plantilla = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8');
const {partidaNueva, partidaPaso} = new Function(plantilla.split('//<PARTIDA>')[1].split('//</PARTIDA>')[0] + '; return {partidaNueva, partidaPaso};')();

/* Una lectura: [nombre tuyo, bolas tuyas, escudos], [nombre rival, bolas, escudos], {barras, aviso}. */
let T = 0;
const L = (yo, riv, extra = {}) => Object.assign({t:(T += 300),
  yo:yo ? {k:yo[0], id:yo[0], exacto:true, bolas:yo[1], esc:yo[2]} : null,
  riv:riv ? {k:riv[0], id:riv[0], exacto:!(extra.aprox), bolas:riv[1], esc:riv[2]} : null, barras:{}, aviso:false}, extra);
const corre = (P, lecturas) => lecturas.flatMap(o => partidaPaso(P, o));
const rep = (n, f) => Array.from({length:n}, f);
const inicio = () => rep(4, () => L(['medicham', 3, 2], ['swampert', 3, 2]));

const casos = [
  ['Empieza la partida al ver los dos recuadros con 3 Poké Balls y apunta al primer rival', () => {
    const P = partidaNueva(), ev = corre(P, inicio());
    return ev[0].e === 'inicio' && ev.some(e => e.e === 'nuevo' && e.k === 'swampert' && e.i === 0) && P.rivs.length === 1; }],
  ['Sin recuadros (pantalla de carga, «¡Adelante!») no empieza nada', () => {
    const P = partidaNueva(); return corre(P, rep(10, () => L(null, null, {aviso:true}))).length === 0 && P.fase === 'fuera'; }],
  ['Un nombre leído una sola vez no entra', () => {
    const P = partidaNueva(); corre(P, inicio());
    corre(P, [L(['medicham', 3, 2], ['skarmory', 3, 2]), L(['medicham', 3, 2], ['swampert', 3, 2])]);
    return P.rivs.join() === 'swampert'; }],
  ['Un nombre aproximado necesita 3 lecturas', () => {
    const P = partidaNueva(); corre(P, inicio());
    corre(P, rep(2, () => L(['medicham', 3, 2], ['skarmory', 3, 2], {aprox:true})));
    const a = P.rivs.length; corre(P, [L(['medicham', 3, 2], ['skarmory', 3, 2], {aprox:true})]);
    return a === 1 && P.rivs.length === 2; }],
  ['Nunca más de 3 rivales: un cuarto nombre se ignora y no borra a nadie', () => {
    const P = partidaNueva(); corre(P, inicio());
    for(const k of ['skarmory', 'galvantula', 'azumarill']) corre(P, rep(3, () => L(['medicham', 3, 2], [k, 3, 2])));
    return P.rivs.join() === 'swampert,skarmory,galvantula' && P.fase === 'juego'; }],
  ['Cambiar y volver no añade rivales: solo cambia el que está en juego', () => {
    const P = partidaNueva(); corre(P, inicio());
    corre(P, rep(3, () => L(['medicham', 3, 2], ['skarmory', 3, 2])));
    const ev = corre(P, rep(3, () => L(['medicham', 3, 2], ['swampert', 3, 2])));
    return P.rivs.length === 2 && ev.some(e => e.e === 'entra' && e.k === 'swampert' && e.i === 0) && P.lados.riv.act === 'swampert'; }],
  ['Una Poké Ball menos (3 lecturas) = cae el que estaba en juego', () => {
    const P = partidaNueva(); corre(P, inicio());
    const ev = corre(P, rep(3, () => L(['medicham', 3, 2], ['swampert', 2, 2])));
    return ev.some(e => e.e === 'cae' && e.lado === 'riv' && e.k === 'swampert' && e.quedan === 2); }],
  ['Una lectura suelta con menos Poké Balls no tumba a nadie', () => {
    const P = partidaNueva(); corre(P, inicio());
    const ev = corre(P, [L(['medicham', 3, 2], ['swampert', 1, 2]), L(['medicham', 3, 2], ['swampert', 3, 2]), L(['medicham', 3, 2], ['swampert', 3, 2])]);
    return !ev.some(e => e.e === 'cae'); }],
  ['Las Poké Balls no vuelven a subir dentro de la partida', () => {
    const P = partidaNueva(); corre(P, inicio());
    corre(P, rep(3, () => L(['medicham', 3, 2], ['skarmory', 2, 2])));
    corre(P, rep(3, () => L(['medicham', 3, 2], ['skarmory', 3, 2])).slice(0, 2));
    return P.lados.riv.bolas === 2; }],
  ['Cae tu Pokémon: el que estaba, aunque el nuevo nombre ya se lea', () => {
    const P = partidaNueva(); corre(P, inicio());
    const ev = corre(P, [L(['medicham', 2, 2], ['swampert', 3, 2]), L(['azumarill', 2, 2], ['swampert', 3, 2]), L(['azumarill', 2, 2], ['swampert', 3, 2])]);
    return ev.some(e => e.e === 'cae' && e.lado === 'yo' && e.k === 'medicham') && P.lados.yo.act === 'azumarill'; }],
  ['Sin Poké Balls a un lado: fin de la partida, y no se empieza otra con lo que queda', () => {
    const P = partidaNueva(); corre(P, inicio());
    corre(P, rep(3, () => L(['medicham', 3, 2], ['swampert', 1, 0])));
    const ev = corre(P, rep(3, () => L(['medicham', 3, 2], ['swampert', 0, 0])));
    const ev2 = corre(P, rep(3, () => L(['medicham', 3, 2], ['swampert', 0, 0])));
    return ev.some(e => e.e === 'fin' && e.gana === 'yo') && P.fase === 'fuera' && !ev2.some(e => e.e === 'inicio'); }],
  ['Otra partida seguida: los dos con 3 Poké Balls otra vez = rivales nuevos desde cero', () => {
    const P = partidaNueva(); corre(P, inicio());
    for(const k of ['skarmory', 'galvantula']) corre(P, rep(3, () => L(['medicham', 2, 1], [k, 2, 1])));
    const ev = corre(P, rep(4, () => L(['registeel', 3, 2], ['lanturn', 3, 2])));
    return ev.some(e => e.e === 'fin') && ev.some(e => e.e === 'inicio') && P.rivs.join() === 'lanturn'; }],
  ['Más de 8 s sin recuadros: se da la partida por terminada', () => {
    const P = partidaNueva(); corre(P, inicio()); T += 9000;
    return corre(P, [L(null, null)]).some(e => e.e === 'fin') && P.fase === 'fuera'; }],
  ['Escudos: dos lecturas iguales y solo bajan', () => {
    const P = partidaNueva(); corre(P, inicio());
    const a = corre(P, [L(['medicham', 3, 2], ['swampert', 3, 1])]).some(e => e.e === 'esc');
    const b = corre(P, [L(['medicham', 3, 2], ['swampert', 3, 1])]).some(e => e.e === 'esc' && e.lado === 'riv' && e.n === 1);
    corre(P, rep(3, () => L(['medicham', 3, 2], ['swampert', 3, 2])));
    return !a && b && P.lados.riv.esc === 1; }],
  ['Vida: 3 lecturas parecidas bajan la vida; una sola rara no', () => {
    const P = partidaNueva(); corre(P, inicio()); T += 2000;
    const y = (v, extra) => L(['medicham', 3, 2], ['swampert', 3, 2], Object.assign({barras:{riv:v}}, extra));
    const a = corre(P, [y(0.7), y(0.69), y(0.7)]).find(e => e.e === 'vida');
    const b = corre(P, [y(0.05), y(0.7), y(0.69)]).find(e => e.e === 'vida');
    return a && Math.abs(a.v - 0.7) < 0.011 && !b; }],
  ['Vida: nunca sube (una barra más alta se ignora)', () => {
    const P = partidaNueva(); corre(P, inicio()); T += 2000;
    const y = v => L(['medicham', 3, 2], ['swampert', 3, 2], {barras:{riv:v}});
    corre(P, [y(0.5), y(0.5), y(0.5)]); const ev = corre(P, [y(0.8), y(0.8), y(0.8), y(0.8)]);
    return !ev.some(e => e.e === 'vida') && P.lados.riv.vida.swampert === 0.5; }],
  ['Vida: no se lee durante un aviso ni justo después de entrar otro', () => {
    const P = partidaNueva(); corre(P, inicio()); T += 2000;
    const a = corre(P, rep(4, () => L(['medicham', 3, 2], ['swampert', 3, 2], {barras:{riv:0.4}, aviso:true}))).some(e => e.e === 'vida');
    const b = corre(P, rep(4, () => L(['medicham', 3, 2], ['skarmory', 3, 2], {barras:{riv:0.3}}))).some(e => e.e === 'vida');
    return !a && !b && P.lados.riv.vida.swampert == null; }],
  ['Vida: cada Pokémon la suya (al volver se conserva)', () => {
    const P = partidaNueva(); corre(P, inicio()); T += 2000;
    corre(P, rep(3, () => L(['medicham', 3, 2], ['swampert', 3, 2], {barras:{riv:0.6}})));
    corre(P, rep(3, () => L(['medicham', 3, 2], ['skarmory', 3, 2]))); T += 2000;
    corre(P, rep(3, () => L(['medicham', 3, 2], ['skarmory', 3, 2], {barras:{riv:0.9}})));
    return P.lados.riv.vida.swampert === 0.6 && P.lados.riv.vida.skarmory === 0.9; }],
  ['Al rival le queda 1 y desaparecen los recuadros (¡Has ganado!): cae su último y ganas', () => {
    const P = partidaNueva(); corre(P, inicio());
    corre(P, rep(3, () => L(['medicham', 2, 1], ['lanturn', 1, 0])));
    T += 9000; const ev = corre(P, [L(null, null)]);
    return ev.some(e => e.e === 'cae' && e.lado === 'riv' && e.k === 'lanturn' && e.quedan === 0) && ev.some(e => e.e === 'fin' && e.gana === 'yo'); }],
  ['A los dos les queda 1: pierde el que tenía menos vida en la barra', () => {
    const P = partidaNueva(); corre(P, inicio());
    corre(P, rep(3, () => L(['medicham', 1, 0], ['lanturn', 1, 0], {barras:{yo:0.4, riv:0.05}})));
    T += 9000; const ev = corre(P, [L(null, null)]);
    return ev.some(e => e.e === 'fin' && e.gana === 'yo'); }],
  ['Los recuadros se van un rato a mitad y vuelven: sigue la misma partida (no borra rivales)', () => {
    const P = partidaNueva(); corre(P, inicio());
    corre(P, rep(3, () => L(['medicham', 3, 2], ['skarmory', 2, 2])));
    T += 9000; const a = corre(P, [L(null, null)]);
    const b = corre(P, rep(4, () => L(['medicham', 3, 2], ['skarmory', 2, 2])));
    return a.some(e => e.e === 'fin') && b.some(e => e.e === 'sigue') && !b.some(e => e.e === 'inicio') && P.rivs.join() === 'swampert,skarmory'; }],
  ['Tras ganar, la siguiente partida empieza con las 3 Poké Balls y rivales nuevos', () => {
    const P = partidaNueva(); corre(P, inicio());
    corre(P, rep(3, () => L(['medicham', 2, 1], ['lanturn', 1, 0]))); T += 9000; corre(P, [L(null, null)]);
    const a = corre(P, rep(4, () => L(['medicham', 2, 1], ['lanturn', 1, 0])));
    const b = corre(P, rep(4, () => L(['registeel', 3, 2], ['azumarill', 3, 2])));
    return !a.length && b.some(e => e.e === 'inicio') && P.rivs.join() === 'azumarill'; }],
  ['Una animación tapa el recuadro (nombre ilegible y una Poké Ball menos): no cae nadie ni empieza otra partida', () => {
    const P = partidaNueva(); corre(P, inicio());
    const ev = corre(P, rep(6, () => L(['medicham', 3, 2], [null, 2, 2]))).concat(corre(P, rep(5, () => L(['medicham', 3, 2], ['swampert', 3, 2]))));
    return !ev.length && P.lados.riv.bolas === 3; }],
  ['Si aun así se dio por caído y la pantalla insiste en 3, vuelve con la vida que tenía', () => {
    const P = partidaNueva(); corre(P, inicio()); T += 2000;
    corre(P, rep(3, () => L(['medicham', 3, 2], ['swampert', 3, 2], {barras:{riv:0.6}}))); corre(P, rep(3, () => L(['medicham', 3, 2], ['swampert', 2, 2])));
    const ev = corre(P, rep(6, () => L(['medicham', 3, 2], ['swampert', 3, 2])));
    return ev.some(e => e.e === 'revive' && e.k === 'swampert' && e.v === 0.6) && !ev.some(e => e.e === 'inicio') && P.lados.riv.bolas === 3; }],
  ['Vida: dos lecturas clavadas bastan, aunque entre medias no se vea la barra', () => {
    const P = partidaNueva(); corre(P, inicio()); T += 2000;
    const b = v => L(['medicham', 3, 2], ['swampert', 3, 2], {barras:{yo:v}});
    const ev = corre(P, [b(0.8), b(null), b(null), b(0.8)]);
    return ev.some(e => e.e === 'vida' && e.v === 0.8); }],
  ['Vida: con los recuadros escondidos por «¡Viene un ataque!» se sigue leyendo', () => {
    const P = partidaNueva(); corre(P, inicio()); T += 2000;
    return corre(P, rep(3, () => L(null, null, {barras:{yo:0.3}}))).some(e => e.e === 'vida' && e.lado === 'yo' && e.v === 0.3); }],
  ['Vida: las lecturas rápidas de en medio también cuentan', () => {
    const P = partidaNueva(); corre(P, inicio()); T += 2000;
    const o = L(['medicham', 3, 2], ['swampert', 3, 2]); o.barrasL = [500, 400, 300, 200, 100, 0].map(d => ({t:o.t - d, yo:0.34, riv:null}));
    return corre(P, [o]).some(e => e.e === 'vida' && e.v === 0.34); }],
  ['Vida: una mala lectura baja no se queda para siempre si la barra insiste en más', () => {
    const P = partidaNueva(); corre(P, inicio()); T += 2000;
    const b = v => L(['medicham', 3, 2], ['swampert', 3, 2], {barras:{yo:v}});
    corre(P, rep(3, () => b(0.2))); corre(P, rep(3, () => b(0.7))); const a = P.lados.yo.vida.medicham;
    corre(P, rep(4, () => b(0.7))); return a === 0.2 && P.lados.yo.vida.medicham === 0.7; }],
  ['Vida: el destello de un ataque (casi vacía durante 0,2 s) no cuenta (partida real, 31-12-2026)', () => {
    const P = partidaNueva(); corre(P, inicio()); T += 2000;
    const l = v => { const o = L(['medicham', 3, 2], ['swampert', 3, 2]); o.barrasL = v.map((x, i) => ({t:o.t - (v.length - 1 - i) * 100, yo:null, riv:x})); return o; };
    corre(P, rep(3, () => l([0.81, 0.81, 0.81]))); const k = P.lados.riv.act;
    const ev = corre(P, [l([0.81, 0.06, 0.06]), l([0.06, 0.79, 0.79]), l([0.03, 0.03, 0.79]), l([0.03, 0.03, 0.03]), l([0.79, 0.79, 0.79])]);
    return !ev.some(e => e.e === 'vida' && e.v < 0.7) && P.lados.riv.vida[k] > 0.7; }],
  ['Vida: la misma imagen leída dos veces no son dos lecturas', () => {
    const P = partidaNueva(); corre(P, inicio()); T += 2000;
    const o = L(['medicham', 3, 2], ['swampert', 3, 2]); o.barrasL = [10, 0].map(d => ({t:o.t - d, yo:0.95, riv:null}));
    return !corre(P, [o]).some(e => e.e === 'vida'); }],
  ['Empezar a leer a mitad de partida también vale (con las Poké Balls que haya)', () => {
    const P = partidaNueva(); const ev = corre(P, rep(4, () => L(['medicham', 2, 1], ['swampert', 1, 0])));
    return ev[0].e === 'inicio' && P.lados.riv.bolas === 1 && P.rivs.join() === 'swampert'; }],
];
let mal = 0;
for(const [nom, f] of casos){ let ok = false; try{ ok = f(); }catch(e){ console.log(e); } if(!ok) mal++; console.log((ok ? 'ok   ' : 'MAL  ') + nom); }
console.log(mal ? `${mal} de ${casos.length} fallan` : `Los ${casos.length} casos pasan`);
process.exit(mal ? 1 : 0);

#!/usr/bin/env node
/* Prueba del motor de estrategia (bloque //<MOTOR>) con situaciones en las que la jugada buena está clara.
   Uso: node tools/test-motor.js   (usa datos/). Para medir si juega mejor o peor en combates enteros: node tools/torneo.js */
const S = require('./cargar.js')();
const P = (id, f, cs, o) => Object.assign({F:S.luchador(S.ESP[id], 1500, f, cs, S.MOVS), h:1, e:0, dis:0}, o);
const medi = o => P('medicham', 'COUNTER', ['ICE_PUNCH', 'PSYCHIC'], o), azu = o => P('azumarill', 'BUBBLE', ['ICE_BEAM', 'PLAY_ROUGH'], o);
const swam = o => P('swampert', 'MUD_SHOT', ['HYDRO_CANNON', 'EARTHQUAKE'], o), regi = o => P('registeel', 'LOCK_ON', ['FOCUS_BLAST', 'FLASH_CANNON'], o);
const alta = o => P('altaria', 'DRAGON_BREATH', ['SKY_ATTACK', 'DRAGON_PULSE'], o), mimi = o => P('mimikyu', 'SHADOW_CLAW', ['SHADOW_SNEAK', 'PLAY_ROUGH'], o);
const M = (yo, riv, o) => S.motor(Object.assign({yo, riv, iy:0, ir:0, sy:1, sr:1, cambio:true, cambioR:true}, o));
const casos = [
  ['Sin escudos suyos y un cargado que le deja KO listo: se tira', () => { const a = medi({e:45}), d = M([a], [swam({h:0.2})], {sr:0}).tiro[0]; return d.sig >= 0 && d.faltan === 0; }],
  ['Le queda un rápido de vida: no se gasta energía en rematarlo', () => { const d = M([medi({e:45}), azu()], [regi({h:0.01}), alta()], {sr:1}).tiro[0]; return d.sig === -1; }],
  ['Su cargado te deja KO, tienes escudo y es tu último Pokémon: escuda', () => { const e = M([medi({h:0.4})], [swam({e:45, h:0.6})], {sy:1}).escudo; return e.usa && e.det.some(x => x.ko); }],
  ['Tu último Pokémon, un escudo, perdiendo, y uno de sus cargados te deja KO: escuda siempre (partida real, 24-12-2026)', () => {
    const lop = P('lopunny', 'LOW_KICK', ['TRIPLE_AXEL', 'THUNDER_PUNCH'], {h:0.3, e:26}), oink = P('oinkologne_female', 'TACKLE', ['DIG', 'BODY_SLAM'], {h:0.6});
    return [1, 2].every(sr => [45, 60].every(e => { const x = M([lop], [P('jellicent', 'HEX', ['SURF', 'SHADOW_BALL'], {h:0.68, e}), oink], {sy:1, sr, eMax:e + 10, cambio:false}).escudo; return x.usa && x.ultimo && x.ko && !x.duda; })); }],
  ['Con el disfraz intacto no hace falta escudar', () => { const e = M([mimi({dis:1, h:0.6}), azu()], [swam({e:45})], {sy:1}).escudo; return !e.usa && e.det.every(x => x.d === 0); }],
  ['Sin escudos no propone escudar', () => { const e = M([medi()], [swam({e:80})], {sy:0}).escudo; return !e.usa && e.si === null; }],
  ['Te queda un hilo de vida y otros dos detrás: el escudo se guarda', () => !M([medi({h:0.03}), azu(), regi()], [alta({e:60}), swam()], {sy:1}).escudo.usa],
  ['Un mal enfrentamiento con un buen cambio disponible: mejor cambiar', () => { const d = M([medi(), regi()], [alta({e:20})], {}); return d.cambia[0].i === 1 && d.cambia[0].v > d.v + S.MOTOR.MARGEN_CAMBIO; }],
  ['Un buen enfrentamiento: mejor quedarse', () => { const d = M([regi(), medi()], [alta()], {}); return !(d.cambia[0].v > d.v + S.MOTOR.MARGEN_CAMBIO); }],
  ['Ha caído el tuyo: dice a quién sacar y nunca al caído', () => { const d = M([medi({h:0}), azu(), regi()], [alta()], {eligiendo:true}); return d.saca.length === 2 && d.saca[0].i === 2 && !d.saca.some(x => x.i === 0); }],
  ['Ir por delante vale más que ir por detrás', () => M([regi(), azu()], [alta({h:0.3})]).v > 0.6 && M([medi({h:0.3})], [alta(), swam()]).v < 0.4],
  ['Con rivales sin ver también decide', () => { const d = M([medi(), azu(), regi()], [swam()], {dudas:[[alta(), regi()], [azu(), medi()]]}); return Number.isFinite(d.v) && d.v > 0 && d.v < 1; }],
  ['Más vida nunca empeora el resultado (0,2 → 1)', () => { const v = [0.2, 0.6, 1].map(h => M([medi({h}), azu()], [swam(), alta()]).v); return v[0] <= v[1] + 0.02 && v[1] <= v[2] + 0.02; }],
  ['Decide en menos de 60 ms de media (3 contra 3 con rivales sin ver)', () => { const t = Date.now(); for(let i = 0; i < 40; i++) M([medi({h:1 - i / 100}), azu(), regi()], [swam({e:i})], {dudas:[[alta(), regi()], [azu(), medi()], [regi(), swam()]]}); return (Date.now() - t) / 40 < 60; }],
  ['El consejo no baila: con dos jugadas casi iguales se mantiene la que ya se dijo (partidas reales, 31-12-2026)', () => {
    const M = (v, c, t) => ({v, cambia:[{i:1, v:c}], tiro:t.map(([sig, v]) => ({sig, v})).sort((x, y) => y.v - x.v)}), F = S.motorFirme;
    let a = F(null, M(0.5, 0.57, [[0, 0.5], [1, 0.49]]), true, 'x'); const uno = a.cambia === 1;
    a = F(a, M(0.5, 0.55, [[0, 0.5], [1, 0.49]]), true, 'x'); const sigue = a.cambia === 1;
    a = F(a, M(0.5, 0.5, [[0, 0.5], [1, 0.49]]), true, 'x'); const deja = a.cambia === null;
    a = F(a, M(0.5, 0.57, [[0, 0.49], [1, 0.5]]), true, 'x'); const firme = a.cambia === null && a.sig === 0;
    a = F(a, M(0.5, 0.5, [[0, 0.4], [1, 0.5]]), true, 'x'); return uno && sigue && deja && firme && a.sig === 1; }],
  ['Si cambia la situación (otro Pokémon o un escudo menos), el consejo se decide de cero', () => {
    const M = () => ({v:0.5, cambia:[{i:1, v:0.55}], tiro:[{sig:1, v:0.5}, {sig:0, v:0.49}]}), p = {q:'x', cambia:1, sig:0};
    const a = S.motorFirme(p, M(), true, 'y'), b = S.motorFirme(p, M(), false, 'x'); return a.cambia === null && a.sig === 1 && b.cambia === null && b.sig === 0; }],
];
let ok = 0; for(const [n, f] of casos){ let b = false, x = ''; try{ b = f(); }catch(e){ x = ' · ' + e.message; } if(b) ok++; console.log(`${b ? '✓' : '✗'} ${n}${x}`); }
console.log(`\n${ok} de ${casos.length} correctos.`);
process.exit(ok === casos.length ? 0 : 1);

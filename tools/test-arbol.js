#!/usr/bin/env node
/* Prueba del árbol de decisiones del combate (bloque //<ARBOL>) y de los cambios aplazados del motor. Uso: node tools/test-arbol.js */
const S = require('./cargar.js')();
const P = (id, f, cs, o) => Object.assign({F:S.luchador(S.ESP[id], 1500, f, cs, S.MOVS), h:1, e:0, dis:0}, o);
const clod = o => P('clodsire', 'POISON_STING', ['STONE_EDGE', 'EARTHQUAKE'], o), flor = o => P('florges', 'FAIRY_WIND', ['DISARMING_VOICE'], o), tink = o => P('tinkaton', 'FAIRY_WIND', ['GIGATON_HAMMER', 'BULLDOZE'], o);
const gren = o => P('greninja', 'WATER_SHURIKEN', ['HYDRO_CANNON', 'NIGHT_SLASH'], o), rapi = o => P('rapidash', 'FIRE_SPIN', ['DRILL_RUN', 'WILD_CHARGE'], o), melm = o => P('melmetal', 'THUNDER_SHOCK', ['DOUBLE_IRON_BASH', 'SUPER_POWER'], o);
const E = (yo, riv, o) => Object.assign({yo, riv, iy:0, ir:0, sy:1, sr:1, cambio:true, cambioR:true}, o);
const QUIETO = sig => ({q:'', cambia:null, luego:null, sig}), A = (e, dec) => { const M = S.motor(e); return S.arbol(e, M, dec || S.motorFirme(null, M, e.cambio, '')); };
const de = (l, id) => l.find(x => x.id === id);
const casos = [
  ['Tirar un cargado con un escudo suyo: dice qué hacer si lo gasta y si no', () => { const t = de(A(E([flor(), clod()], [gren({h:0.9}), melm()]), QUIETO(0)), 'tiro'); return t.haz === 'Tira Voz Cautivadora' && t.ramas.length >= 1 && t.ramas.every(x => x.haz); }],
  ['Sin escudos suyos no hay rama de «si gasta escudo»', () => !de(A(E([flor(), clod()], [gren(), melm()], {sr:0}), QUIETO(0)), 'tiro').ramas.some(x => /escud/.test(x.si))],
  ['Si cae el tuyo: dice a quién sacar y que es gratis', () => { const c = de(A(E([flor(), clod(), tink()], [gren()]), QUIETO(0)), 'cae'); return /^Saca a (Clodsire|Tinkaton)$/.test(c.haz) && /no gasta el cambio/.test(c.d); }],
  ['Con tu último Pokémon no hay rama de «si cae»', () => !de(A(E([flor()], [gren()], {cambio:false}), QUIETO(0)), 'cae')],
  ['Si te ataca: la misma respuesta que el motor', () => [0, 1].every(sy => [0.2, 0.6, 1].every(h => { const e = E([flor({h}), clod()], [gren({e:60}), melm()], {sy}), M = S.motor(e), x = de(A(e), 'ataca'); return x.haz === (!sy ? 'No te quedan escudos' : M.escudo.usa ? 'Escuda' : 'No escudes'); }))],
  ['Si él no puede cambiar, no sale esa rama; si puede, una por cada rival visto', () => { const r = [gren(), melm(), rapi({h:0})]; return !de(A(E([clod(), tink()], r, {cambioR:false})), 'cambiaR') && de(A(E([clod(), tink()], r)), 'cambiaR').ramas.length === 1; }],
  ['Cargar y cambiar: avisa de que no lo tires', () => { const t = de(A(E([clod({e:30}), flor()], [rapi()]), {q:'', cambia:null, sig:0, luego:{i:1, tipo:'carga', sig:0, n:'Roca Afilada', faltan:3}}), 'tiro'); return t.haz === 'Cambia a Florges sin tirarlo'; }],
  ['Cambiar ya: la primera rama es qué hacer con el que entra', () => A(E([clod(), flor()], [rapi()]), {q:'', cambia:1, sig:0, luego:null})[0].si === 'Cuando entre Florges'],
  ['Para qué es el cambio: comerse un cargado que deja KO al que está', () => /Para comerse el cargado: Taladradora deja KO a Tinkaton y Florges lo aguanta/.test(S.motivoCambio(E([tink({h:0.3}), flor()], [rapi({e:45})]), 1, 'ya'))],
  ['Sin energía suya, no se habla de comerse un cargado', () => !/comerse/.test(S.motivoCambio(E([tink({h:0.3}), flor()], [rapi({e:0})]), 1, 'ya'))],
  ['Sin cambio disponible no hay cambios aplazados', () => S.motor(E([clod(), flor()], [gren()], {cambio:false})).luego.length === 0],
  ['«Carga y cambia» pasa a «cambia ya» cuando ya tienes el ataque', () => {
    const M = l => ({v:0.5, e:55, cambia:[{i:1, v:0.6}], luego:l, tiro:[{sig:0, v:0.5}]}), p = {q:'x', cambia:null, luego:{i:1, tipo:'carga', sig:0, v:0.7}, sig:0, e:45};
    return S.motorFirme(p, M([]), true, 'x').cambia === 1; }],
  ['«Tira y cambia» pasa a «cambia ya» cuando ya has tirado', () => {
    const M = {v:0.5, e:0, cambia:[{i:1, v:0.6}], luego:[{i:1, tipo:'tira', sig:0, v:0.7}], tiro:[{sig:0, v:0.5}]}, p = {q:'x', cambia:null, luego:{i:1, tipo:'tira', sig:0, v:0.7}, sig:0, e:45};
    const f = S.motorFirme(p, M, true, 'x'); return f.cambia === 1 && !f.luego; }],
  ['El árbol entero (3 contra 3 con rivales sin ver) en menos de 150 ms', () => { const e = E([clod(), flor(), tink()], [gren({e:30})], {dudas:[[melm(), rapi()], [rapi(), melm()], [melm(), rapi()]]}), M = S.motor(e), t = Date.now(); for(let i = 0; i < 10; i++) S.arbol(e, M, QUIETO(0)); return (Date.now() - t) / 10 < 150; }],
];
let ok = 0; for(const [n, f] of casos){ let b = false, x = ''; try{ b = f(); }catch(e){ x = ' · ' + e.message; } if(b) ok++; console.log(`${b ? '✓' : '✗'} ${n}${x}`); }
console.log(`\n${ok} de ${casos.length} correctos.`);
process.exit(ok === casos.length ? 0 : 1);

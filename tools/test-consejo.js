#!/usr/bin/env node
/* Prueba de los avisos y las reglas de la vida (bloque //<CONSEJO> de la plantilla). La estrategia la prueba tools/test-motor.js.
   Uso: node tools/test-consejo.js   (no necesita datos/) */
const fs = require('fs'), path = require('path');
const plantilla = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8');
const {avisosForma, plan, vidaNueva} = new Function(plantilla.split('//<CONSEJO>')[1].split('//</CONSEJO>')[0] + '; return {avisosForma, plan, vidaNueva};')();

const base = () => ({
  yo:{n:'Medicham', vida:1, cs:[{n:'Puño Hielo', e:40, d:0.3}, {n:'Psíquico', e:55, d:0.45}]},
  riv:{n:'Swampert', vida:1, cs:[{n:'Hidrocañón', e:40, d:0.55}, {n:'Terremoto', e:65, d:0.7}]}
});
const casos = [
  ['Dos Pokémon normales: ningún aviso', s => s, o => !o.length],
  ['Su Mimikyu con el disfraz: avisa de gastar ahí el barato', s => { s.riv.n = 'Mimikyu'; s.riv.disfraz = true; return s; }, o => o[0].k === 'ojo' && /disfraz/.test(o[0].t)],
  ['Tu Mimikyu con el disfraz: cuenta como un escudo más', s => { s.yo.disfraz = true; return s; }, o => /disfraz intacto/.test(o[0].t)],
  ['Su Cramorant con la bolsa llena: avisa del 15 % y de la bajada de defensa', s => { s.riv.forma = {tipo:'cramorant', bolsa:'arrokuda'}; return s; },
    o => o.some(x => x.k === 'ojo' && /bolsa llena/.test(x.t) && /15 %/.test(x.d) && /defensa/.test(x.d))],
  ['Su Cramorant con la bolsa llena y te queda un 10 %: caerías tú también', s => { s.riv.forma = {tipo:'cramorant', bolsa:'pikachu'}; s.yo.vida = 0.1; return s; },
    o => o.some(x => /caerías tú también/.test(x.d) && /2 de ataque/.test(x.d))],
  ['Su Cramorant sin bolsa: no avisa', s => { s.riv.forma = {tipo:'cramorant', bolsa:null}; return s; }, o => !o.length],
  ['Tu Cramorant sin bolsa y con Surf: explica cómo llenarla', s => { s.yo.forma = {tipo:'cramorant', bolsa:null, llena:['Surf']}; return s; }, o => o.some(x => /Tu Surf llena la bolsa/.test(x.t) && /Arrokuda/.test(x.d))],
  ['Su Aegislash en Escudo: informa de lo que le harás en Espada', s => { s.riv.forma = {tipo:'aegislash', espada:false, dEspada:{'Psíquico':0.9}}; return s; }, o => o.some(x => /forma Escudo/.test(x.t) && /90 %/.test(x.d))],
  ['Su Aegislash en Espada: avisa de que es frágil', s => { s.riv.forma = {tipo:'aegislash', espada:true}; return s; }, o => o.some(x => /forma Espada/.test(x.t))],
  ['Tu Aegislash en Espada: avisa de tu defensa baja', s => { s.yo.forma = {tipo:'aegislash', espada:true}; return s; }, o => o.some(x => x.k === 'ojo' && /Estás en forma Espada/.test(x.t))],
  ['Su Minior con coraza: avisa de lo que pegará sin ella', s => { s.riv.forma = {tipo:'minior', nucleo:false, dNucleo:{n:'Joya de Luz', d:0.62}}; return s; },
    o => o.some(x => /tiene coraza/.test(x.t) && /Joya de Luz te quitaría ≈ 62 %/.test(x.d))],
  ['Su Morpeko: la Rueda Aural cambia de tipo', s => { s.riv.forma = {tipo:'morpeko', rueda:{t:'Siniestro', d:0.2, otro:{t:'Eléctrico', d:0.6}}}; return s; },
    o => o.some(x => /Rueda Aural ahora es de tipo Siniestro/.test(x.t) && /Eléctrico \(≈ 60 %\)/.test(x.d))],
];
let ok = 0;
for(const [n, prep, comp] of casos){
  const o = avisosForma(prep(base())), bien = comp(o);
  if(bien) ok++;
  console.log(`${bien ? '✓' : '✗'} ${n}\n    → ${o.map(x => `[${x.k}] ${x.t}: ${x.d}`).join('\n      ')}`);
}

/* La vida solo baja: lecturas imposibles fuera. */
const V = (o, v, f, t) => vidaNueva(o, v, f, t);
const casosVida = [
  ['Una lectura más baja se acepta y fija el máximo', () => { const r = V({vida:1, max:1}, 0.8, 'lect', 0); return r.ok && r.vida === 0.8 && r.max === 0.8; }],
  ['Con un 70 % confirmado, una lectura suelta de 85 % se descarta', () => { const r = V({vida:0.7, max:0.7}, 0.85, 'lect', 0); return !r.ok && r.vida === 0.7; }],
  ['Un ruido de ±2 % no sube la vida', () => { const r = V({vida:0.7, max:0.7}, 0.72, 'lect', 0); return r.ok && r.vida === 0.7; }],
  ['La estimación no sube por encima de lo leído', () => { const r = V({vida:0.5, max:0.5}, 0.8, 'est'); return r.vida === 0.5 && r.max === 0.5; }],
  ['Si la estimación se pasó, la barra la corrige (sin superar lo leído)', () => { const r = V({vida:0.3, max:0.6}, 0.55, 'lect', 0); return r.ok && r.vida === 0.55; }],
  ['Tu corrección a mano manda', () => { const r = V({vida:0.3, max:0.3}, 0.75, 'man'); return r.vida === 0.75 && r.max === 0.75; }],
  ['Una bajada brusca suelta (50 % → 1 %) no se cree a la primera', () => { const r = V({vida:0.5, max:0.5}, 0.01, 'lect', 0); return !r.ok && r.vida === 0.5; }],
  ['La bajada brusca se acepta si se repite 3 veces (un cargado de verdad)', () => {
    let o = {vida:0.8, max:0.8}; for(const t of [0, 300, 600]){ const r = V(o, 0.2, 'lect', t); o = {vida:r.vida, max:r.max, pend:r.pend}; } return o.vida === 0.2; }],
  ['Si una mala lectura dejó 1 % y la barra insiste en 50 % durante 2,5 s, se corrige', () => {
    let o = {vida:0.01, max:0.01}, cor = false; for(let t = 0; t <= 3000; t += 300){ const r = V(o, 0.5, 'lect', t); cor = cor || !!r.corrige; o = {vida:r.vida, max:r.max, pend:r.pend}; } return o.vida === 0.5 && cor; }],
  ['Lecturas altas que no coinciden entre sí no corrigen nada', () => {
    let o = {vida:0.3, max:0.3}; [0.6, 0.9, 0.5, 0.8, 0.6, 0.95, 0.7].forEach((v, i) => { const r = V(o, v, 'lect', i * 500); o = {vida:r.vida, max:r.max, pend:r.pend}; }); return o.vida === 0.3; }],
];
for(const [n, f] of casosVida){ const b = f(); if(b) ok++; console.log(`${b ? '✓' : '✗'} ${n}`); }

/* Estrategia del combate entero. */
const basePlan = () => ({
  eligiendo:false, sinVer:1,
  rivs:[{n:'Swampert', vivo:true, act:true, vida:1}, {n:'Galvantula', vivo:true, act:false, vida:1}],
  mios:[
    {n:'Medicham', vida:1, vivo:true, act:true, orden:0, golpes:[{r:'Swampert', m:'Terremoto', d:0.7, ef:1}, {r:'Galvantula', m:'Planta Feroz', d:0.5, ef:1}]},
    {n:'Azumarill', vida:1, vivo:true, act:false, orden:1, golpes:[{r:'Swampert', m:'Terremoto', d:0.35, ef:1}, {r:'Galvantula', m:'Trueno', d:0.8, ef:2}]},
    {n:'Skarmory', vida:1, vivo:true, act:false, orden:2, golpes:[{r:'Swampert', m:'Hidrocañón', d:0.4, ef:1}, {r:'Galvantula', m:'Trueno', d:1.3, ef:1.6}]}]
});
const casosPlan = [
  ['Tu cierre cae de un golpe: avisa', p => p, o => o.some(x => x.k === 'ojo' && /No dejes a Skarmory para el final/.test(x.t) && /Galvantula/.test(x.d))],
  ['Si el que te tumba ya ha caído, no hay aviso', p => { p.rivs[1].vivo = false; p.mios.forEach(m => m.golpes = m.golpes.filter(g => g.r !== 'Galvantula')); return p; }, o => !o.some(x => /para el final/.test(x.t))],
  ['Tu cierre es Mimikyu con el disfraz: no cae de un golpe', p => { p.mios[2].disfraz = true; return p; }, o => !o.some(x => /para el final/.test(x.t))],
  ['Dice cuántos le quedan y cuántos sin ver', p => p, o => o.some(x => /Le quedan 3/.test(x.t) && /uno sin ver/.test(x.d))],
  ['Su último Pokémon', p => { p.rivs[1].vivo = false; p.sinVer = 0; return p; }, o => o.some(x => /último/.test(x.t))],
];
for(const [n, prep, comp] of casosPlan){
  const o = plan(prep(basePlan())), b = comp(o);
  if(b) ok++;
  console.log(`${b ? '✓' : '✗'} ${n}\n    → ${o.map(x => `[${x.k}] ${x.t}: ${x.d}`).join('\n      ')}`);
}
const total = casos.length + casosVida.length + casosPlan.length;
console.log(`\n${ok} de ${total} correctos.`);
process.exit(ok === total ? 0 : 1);

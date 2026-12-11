#!/usr/bin/env node
/* Prueba del consejero en directo (bloque //<CONSEJO> de la plantilla) con situaciones típicas de combate.
   Uso: node tools/test-consejo.js   (no necesita datos/) */
const fs = require('fs'), path = require('path');
const plantilla = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8');
const {consejo, plan, vidaNueva} = new Function(plantilla.split('//<CONSEJO>')[1].split('//</CONSEJO>')[0] + plantilla.split('//<MEMORIA>')[1].split('//</MEMORIA>')[0] + '; return {consejo, plan, vidaNueva};')();

/* Base: Medicham (tú) contra Swampert. Su Hidrocañón cuesta 40 E y te quita el 55 %; Terremoto, 65 E y 70 %. */
const base = () => ({
  v:520, cambio:{listo:true, seg:0},
  yo:{n:'Medicham', vida:1, esc:2, en:[0, 0], cs:[{n:'Puño Hielo', e:40, d:0.3}, {n:'Psíquico', e:55, d:0.45}], rapD:0.06, vivos:2},
  riv:{n:'Swampert', vida:1, esc:2, en:[10, 14], g:8, seguro:false, cs:[{n:'Hidrocañón', e:40, d:0.55, ef:1}, {n:'Terremoto', e:65, d:0.7, ef:1}], rapD:0.05, vivos:2},
  alt:[{n:'Azumarill', v:600, vida:1, aguanta:{'Hidrocañón':0.2, 'Terremoto':0.35}, guarda:null}, {n:'Registeel', v:300, vida:1, aguanta:{'Hidrocañón':0.3, 'Terremoto':0.9}, guarda:null}]
});
const casos = [
  ['Lejos de su cargado: avisa cuánto le falta', s => s, o => o[0].k === 'info' && /Hidrocañón en ≈ 4 rápidos/.test(o[0].t)],
  ['Con la vida llena, su cebo no te deja KO: no hace falta escudarlo', s => { s.riv.en = [36, 44]; return s; }, o => ['esc', 'aguanta', 'noesc'].includes(o[0].k)],
  ['Con el 50 % de vida, el mismo cargado (55 %) te deja KO: escuda', s => { s.riv.en = [36, 44]; s.yo.vida = 0.5; return s; }, o => o[0].k === 'esc' && /te queda ≈ 50 %/.test(o[0].d)],
  ['Con el 60 % de vida y su cebo listo: no escudes y guarda el escudo', s => { s.riv.cs[0].d = 0.25; s.riv.en = [44, 50]; s.yo.vida = 0.6; return s; }, o => o[0].k === 'noesc'],
  ['Te queda un 10 % (cae igual con 2 rápidos): no gastes el escudo', s => { s.riv.en = [44, 50]; s.yo.vida = 0.1; return s; }, o => o[0].k === 'noesc' && /Guarda el escudo/.test(o[0].d)],
  ['Sin escudos y te deja KO: cambia a quien lo aguanta', s => { s.riv.en = [44, 50]; s.yo.vida = 0.5; s.yo.esc = 0; return s; }, o => o[0].k === 'cambia' && /Azumarill/.test(o[0].t)],
  ['Sin escudos, te deja KO y no puedes cambiar: tira tu cargado antes', s => { s.riv.en = [44, 50]; s.yo.vida = 0.5; s.yo.esc = 0; s.cambio = {listo:false, seg:20}; s.yo.en = [40, 46]; return s; }, o => o[0].k === 'tira'],
  ['Sin escudos suyos y tu cargado le deja KO: tíralo', s => { s.riv.esc = 0; s.riv.vida = 0.25; s.yo.en = [42, 48]; return s; }, o => o[0].k === 'tira' && /Puño Hielo/.test(o[0].t)],
  ['Le quedan escudos y tienes energía: tira el barato', s => { s.yo.en = [60, 66]; return s; }, o => o[0].k === 'tira' && /Puño Hielo/.test(o[0].t)],
  ['Pierdes el enfrentamiento con mucha vida: cambia', s => { s.v = 300; return s; }, o => o[0].k === 'cambia' && /Azumarill/.test(o[0].t)],
  ['Pierdes el enfrentamiento con poca vida: quédate y que caiga', s => { s.v = 300; s.yo.vida = 0.3; return s; }, o => o[0].k === 'quedate' && !o.some(x => /escúdalo/.test(x.d))],
  ['Si el único que gana es tu respuesta a otro rival, lo avisa', s => { s.v = 300; s.alt[0].guarda = 'Galvantula'; return s; }, o => o.some(x => x.k === 'cambia' && /Galvantula/.test(x.d))],
  ['Con poca vida y el enfrentamiento perdido, su cargado letal no se escuda', s => { s.v = 300; s.yo.vida = 0.4; s.riv.en = [44, 50]; return s; }, o => o[0].k === 'noesc'],
  ['Su último Pokémon sin escudos', s => { s.riv.vivos = 0; s.riv.esc = 0; return s; }, o => o.some(x => /último/.test(x.t))],
  ['Cambio bloqueado: no propone cambiar ya, sino en cuanto se pueda (temporizador real, sin estimar cuánto duras)', s => { s.v = 300; s.cambio = {listo:false, seg:40}; s.yo.vida = 0.6; return s; },
    o => o.some(x => x.k === 'info' && /Cambia a Azumarill en cuanto puedas \(40 s\)/.test(x.t)) && !o.some(x => x.k === 'cambia') && !o.some(x => /duras/.test(x.d))],
  ['Cambio bloqueado y con poca vida: que caiga', s => { s.v = 300; s.cambio = {listo:false, seg:5}; s.yo.vida = 0.3; return s; },
    o => o.some(x => x.k === 'quedate') && !o.some(x => /Cambia a/.test(x.t))],
  ['Último escudo reservado para el cierre y este no gana: no lo gastes', s => { s.v = 400; s.yo.esc = 1; s.riv.en = [44, 50]; s.yo.vida = 0.5; s.guardaEsc = {para:'Registeel', d:'Galvantula le deja KO de un golpe'}; return s; },
    o => o[0].k === 'noesc' && /Registeel/.test(o[0].d)],
  ['Último escudo reservado, pero este gana: sí escuda', s => { s.yo.esc = 1; s.riv.en = [44, 50]; s.yo.vida = 0.5; s.yo.valioso = true; s.guardaEsc = {para:'Registeel', d:'x'}; return s; },
    o => o[0].k === 'esc'],
  /* Sin contar su energía (lo normal leyendo la pantalla): nada de «ya puede tirarte» ni cuentas atrás. */
  ['Energía desconocida: consejo para cada cargado suyo, sin cuenta atrás', s => { s.riv.en = null; s.yo.en = null; return s; },
    o => o.some(x => /Hidrocañón/.test(x.t)) && o.some(x => /Terremoto/.test(x.t)) && !o.some(x => /rápidos?\b/.test(x.t) || /puede estar ya|ya está/.test(x.d))],
  ['Energía desconocida y 50 % de vida: escuda lo que te deja KO, en condicional', s => { s.riv.en = null; s.yo.en = null; s.yo.vida = 0.5; return s; },
    o => o[0].k === 'esc' && /^Si te tira/.test(o[0].d)],
  ['Energía desconocida: su cebo no se escuda y el fuerte sí', s => { s.riv.en = null; s.yo.en = null; s.riv.cs[0].d = 0.25; s.yo.vida = 0.65; return s; },
    o => o.some(x => x.k === 'noesc' && /Hidrocañón/.test(x.t)) && o.some(x => x.k === 'esc' && /Terremoto/.test(x.t))],
  ['Ningún consejo habla de segundos salvo el temporizador de cambio', s => { s.riv.en = null; s.yo.en = null; s.v = 300; return s; },
    o => !o.some(x => /\d+ s\b/.test(x.t + ' ' + x.d))],
  ['Tu energía desconocida: «tira X en cuanto lo tengas»', s => { s.riv.en = null; s.yo.en = null; s.riv.esc = 0; s.riv.vida = 0.25; return s; },
    o => o[0].k === 'tira' && /Puño Hielo en cuanto lo tengas/.test(o[0].t)],
  /* Estrategia secuencial: en cuanto entra otro rival, cambia al que lo gana (el que el plan tenía para él). */
  ['Acaba de entrar y tienes a uno mucho mejor: cambia ya', s => { s.riv.en = null; s.v = 470; s.entra = true; s.alt[0].v = 750; return s; },
    o => o[0].k === 'cambia' && /Ha entrado Swampert: cambia a Azumarill/.test(o[0].t)],
  ['Sin acabar de entrar, un 470 no se cambia', s => { s.riv.en = null; s.v = 470; s.alt[0].v = 750; return s; }, o => !o.some(x => x.k === 'cambia')],
  ['Prefiere al que el plan reserva para este rival', s => { s.v = 300; s.alt[1].v = 560; s.para = 'Registeel'; return s; },
    o => o.some(x => x.k === 'cambia' && /Registeel/.test(x.t) && /el que tenías para él/.test(x.d))],
  ['Entra con el cambio bloqueado: cambia en cuanto puedas', s => { s.riv.en = null; s.v = 300; s.entra = true; s.cambio = {listo:false, seg:20}; return s; },
    o => o.some(x => /en cuanto puedas \(20 s\)/.test(x.t)) && !o.some(x => x.k === 'cambia')],
];
let ok = 0;
for(const [n, prep, comp] of casos){
  const o = consejo(prep(base())), bien = comp(o);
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
  esc:{yo:2, riv:2}, cambio:{listo:true, seg:0}, eligiendo:false, sinVer:1,
  rivs:[{n:'Swampert', vivo:true, act:true, vida:1}, {n:'Galvantula', vivo:true, act:false, vida:1}],
  mios:[
    {n:'Medicham', vida:1, vivo:true, act:true, orden:0, v:520, guarda:null, golpes:[{r:'Swampert', m:'Terremoto', d:0.7, ef:1}, {r:'Galvantula', m:'Planta Feroz', d:0.5, ef:1}]},
    {n:'Azumarill', vida:1, vivo:true, act:false, orden:1, v:600, guarda:null, golpes:[{r:'Swampert', m:'Terremoto', d:0.35, ef:1}, {r:'Galvantula', m:'Trueno', d:0.8, ef:2}]},
    {n:'Skarmory', vida:1, vivo:true, act:false, orden:2, v:300, guarda:null, golpes:[{r:'Swampert', m:'Hidrocañón', d:0.4, ef:1}, {r:'Galvantula', m:'Trueno', d:1.3, ef:1.6}]}]
});
const casosPlan = [
  ['Tu cierre cae de un golpe: avisa y reserva un escudo', p => p, o => o.lineas.some(x => /No dejes a Skarmory para el final/.test(x.t) && /Galvantula/.test(x.d)) && o.guardaEsc && o.guardaEsc.para === 'Skarmory'],
  ['Te debilitan y queda uno frágil: saca antes al frágil', p => { p.eligiendo = true; p.mios[0].vivo = false; p.mios[0].act = false; p.mios[2].v = 480; return p; },
    o => o.siguiente && o.siguiente.n === 'Skarmory'],
  ['Te debilitan y ninguno es frágil: saca al que gana', p => { p.eligiendo = true; p.mios[0].vivo = false; p.mios[0].act = false; p.mios[2].golpes[1].d = 0.6; return p; },
    o => o.siguiente && o.siguiente.n === 'Azumarill'],
  ['Si el que te tumba ya ha caído, no hay aviso', p => { p.rivs[1].vivo = false; p.mios.forEach(m => m.golpes = m.golpes.filter(g => g.r !== 'Galvantula')); return p; },
    o => !o.lineas.some(x => /para el final/.test(x.t)) && !o.guardaEsc],
  ['Con el cambio bloqueado lo dice', p => { p.cambio = {listo:false, seg:30}; return p; }, o => o.lineas.some(x => /Cambio en 30 s/.test(x.t))],
  ['Escudos por detrás: no gastarlos en perdidos', p => { p.esc.yo = 1; return p; }, o => o.lineas.some(x => /vas por detrás/.test(x.t))],
  /* Secuencial: su último (de fuego) ya se vio al principio. Tienes uno de agua y uno de planta. */
  ['Te debilitan con su fuego aún por salir: saca al de planta y guarda al de agua para el fuego', p => fuego(p, true),
    o => o.siguiente && o.siguiente.n === 'Venusaur' && /guardas a Blastoise para Charizard/.test(o.siguiente.d)],
  ['Reparte quién contra quién con lo visto (también el que no está en juego)', p => fuego(p, false),
    o => o.lineas.some(x => x.k === 'plan' && /Blastoise → Charizard/.test(x.d)) && o.para.Charizard === 'Blastoise'],
];
/* Medicham ha caído; en juego Swampert; Charizard salió de primero y se fue (sigue vivo). */
function fuego(p, eligiendo){
  p.eligiendo = eligiendo; p.sinVer = 0;
  p.rivs = [{n:'Charizard', vivo:true, act:false, vida:1}, {n:'Swampert', vivo:true, act:true, vida:1}, {n:'Galvantula', vivo:false, act:false, vida:0}];
  p.mios = [
    {n:'Medicham', vida:0, vivo:!eligiendo, act:!eligiendo, orden:0, v:400, guarda:null, golpes:[], vs:{Swampert:400, Charizard:350}},
    {n:'Blastoise', vida:1, vivo:true, act:false, orden:1, v:500, guarda:null, golpes:[], vs:{Swampert:500, Charizard:720}},
    {n:'Venusaur', vida:1, vivo:true, act:false, orden:2, v:560, guarda:null, golpes:[], vs:{Swampert:560, Charizard:200}}];
  return p;
}
for(const [n, prep, comp] of casosPlan){
  const o = plan(prep(basePlan())), b = comp(o);
  if(b) ok++;
  console.log(`${b ? '✓' : '✗'} ${n}\n    → ${o.siguiente ? `[saca] ${o.siguiente.n}: ${o.siguiente.d}\n      ` : ''}${o.lineas.map(x => `[${x.k}] ${x.t}: ${x.d}`).join('\n      ')}`);
}
const total = casos.length + casosVida.length + casosPlan.length;
console.log(`\n${ok} de ${total} correctos.`);
process.exit(ok === total ? 0 : 1);

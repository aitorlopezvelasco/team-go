#!/usr/bin/env node
/* Prueba la memoria del combate (bloque //<MEMORIA> de la plantilla): rivales vistos, cargados por rival,
   caídas y reparto de quién contra quién. Casos sacados de combates reales de GBL.
   Uso: node tools/test-memoria.js   (no necesita datos/) */
const fs = require('fs'), path = require('path');
const plantilla = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8');
const M = new Function(plantilla.split('//<MEMORIA>')[1].split('//</MEMORIA>')[0]
  + '; return {confirmar, rivalLeido, movsCon, anotaMov, caida, reparto, PAUSA_NUEVO};')();
const {confirmar, rivalLeido, movsCon, anotaMov, caida, reparto, PAUSA_NUEVO} = M;

/* Simula el recuadro del rival: cada lectura es [clave leída o null, exacta?]. Devuelve la lista de rivales
   y el hueco en juego, como haría la app (confirmar → rivalLeido). */
function combate(lecturas, o = {}){
  let lista = o.lista ? o.lista.slice() : [null, null, null], act = o.act || 0, c = null, nuevos = 0;
  for(const [k, ex] of lecturas){
    const cf = confirmar(c, k, ex); c = cf.c;
    if(!cf.ok) continue;
    const d = rivalLeido({lista, act, k, terminado:!!o.terminado, pausa:o.pausa || 0, subenBolas:!!o.subenBolas});
    if(d.a === 'nuevo'){ lista = [k, null, null]; act = 0; nuevos++; }
    else if(d.a === 'poner'){ lista[d.i] = k; act = d.i; }
    else if(d.a === 'saltar') act = d.i;
  }
  return {lista, act, nuevos};
}
const casos = [
  /* Lectura del rival */
  ['Un nombre exacto leído 2 veces entra como rival', () => { const r = combate([['swampert', true], ['swampert', true]]); return r.lista[0] === 'swampert'; }],
  ['Una lectura suelta (aunque sea exacta) no inventa un rival', () => { const r = combate([['swampert', true], [null], ['medicham', true], [null]]); return r.lista.every(x => !x); }],
  ['Un nombre aproximado necesita 4 lecturas iguales', () => combate([['swampert', false], ['swampert', false], ['swampert', false]]).lista[0] === null
    && combate([['swampert', false], ['swampert', false], ['swampert', false], ['swampert', false]]).lista[0] === 'swampert'],
  ['Lecturas alternas de basura no confirman nada', () => combate([['swampert', false], ['skarmory', false], ['swampert', false], ['skarmory', false], ['swampert', false]]).lista.every(x => !x)],
  ['Un hueco sin lectura (cargado en pantalla) no reinicia la cuenta', () => combate([['swampert', true], [null], ['swampert', true]]).lista[0] === 'swampert'],
  ['El primero visto no desaparece al leer otro: se acumulan', () => {
    const r = combate([['swampert', true], ['swampert', true], ['galvantula', true], ['galvantula', true]]);
    return r.lista[0] === 'swampert' && r.lista[1] === 'galvantula' && r.act === 1; }],
  ['Al volver uno ya visto, salta a su hueco (no se duplica ni se sustituye)', () => {
    const r = combate([['swampert', true], ['swampert', true], ['galvantula', true], ['galvantula', true], ['swampert', true], ['swampert', true]]);
    return r.lista.join() === 'swampert,galvantula,' && r.act === 0; }],
  ['Con los tres vistos, un cuarto nombre es una mala lectura: se ignora', () => {
    const r = combate([['skarmory', true], ['skarmory', true]], {lista:['swampert', 'galvantula', 'medicham'], act:2});
    return r.lista.join() === 'swampert,galvantula,medicham' && r.act === 2 && !r.nuevos; }],
  ['Un nombre nuevo no borra el combate a mitad (sin pausa)', () => { const r = combate([['skarmory', true], ['skarmory', true]], {lista:['swampert', null, null], pausa:20000}); return r.lista.join() === 'swampert,skarmory,'; }],
  ['Combate terminado: el siguiente rival nuevo empieza otro', () => combate([['skarmory', true], ['skarmory', true]], {lista:['swampert', 'galvantula', 'medicham'], terminado:true}).nuevos === 1],
  ['Tras un rato sin ver el combate, el siguiente rival nuevo empieza otro', () => combate([['skarmory', true], ['skarmory', true]], {lista:['swampert', 'galvantula', null], pausa:PAUSA_NUEVO + 1000}).nuevos === 1],
  ['Si le vuelven a quedar 3 Poké Balls, es otro combate (aunque repita Pokémon)', () => combate([['swampert', true], ['swampert', true]], {lista:['swampert', 'galvantula', null], subenBolas:true}).nuevos === 1],
  ['Terminado pero se sigue leyendo al que estaba: no se borra', () => combate([['medicham', true], ['medicham', true]], {lista:['swampert', 'galvantula', 'medicham'], act:2, terminado:true}).nuevos === 0],

  /* Cargados por rival */
  ['Sin ver nada: los dos más usados', () => movsCon([], ['ROCK_SLIDE', 'EARTHQUAKE', 'WATER_PULSE']).join() === 'ROCK_SLIDE,EARTHQUAKE'],
  ['Visto uno: ese y el más usado de los otros', () => movsCon(['WATER_PULSE'], ['ROCK_SLIDE', 'EARTHQUAKE']).join() === 'WATER_PULSE,ROCK_SLIDE'],
  ['Vistos Hidropulso y Terremoto: ya no se cuenta con Roca Afilada', () => movsCon(['WATER_PULSE', 'EARTHQUAKE'], ['ROCK_SLIDE', 'EARTHQUAKE']).join() === 'WATER_PULSE,EARTHQUAKE'],
  ['Por una mala lectura hay 3 vistos: se quedan los 2 últimos', () => movsCon(['ROCK_SLIDE', 'WATER_PULSE', 'EARTHQUAKE'], []).join() === 'WATER_PULSE,EARTHQUAKE'],
  ['Los cargados de cada rival no se mezclan y se mantienen al cambiar y volver', () => {
    const vistos = {};
    vistos.swampert = anotaMov(vistos.swampert, 'HYDRO_CANNON');      // sale Swampert y tira Hidrocañón
    vistos.galvantula = anotaMov(vistos.galvantula, 'DISCHARGE');     // cambia a Galvantula: Chispazo
    vistos.swampert = anotaMov(vistos.swampert, 'EARTHQUAKE');        // vuelve Swampert: Terremoto
    return movsCon(vistos.swampert, ['SLUDGE_WAVE']).join() === 'HYDRO_CANNON,EARTHQUAKE' && movsCon(vistos.galvantula, ['LUNGE', 'DISCHARGE']).join() === 'DISCHARGE,LUNGE'; }],
  ['Ver dos veces el mismo no lo duplica', () => anotaMov(anotaMov(['A'], 'B'), 'A').join() === 'B,A'],

  /* Caídas */
  ['Una Poké Ball menos durante un cargado no es una caída', () => caida({antes:3, bolas:2, n:5, aviso:800, vida:0.9}) === 'no'],
  ['Una Poké Ball menos leída solo 2 veces no basta', () => caida({antes:3, bolas:2, n:2, aviso:9000, vida:0.05}) === 'no'],
  ['Bolas abajo y vida casi a 0: ha caído', () => caida({antes:3, bolas:2, n:3, aviso:9000, vida:0.1}) === 'si'],
  ['Bolas abajo pero le quedaba mucha vida: dudoso (se espera a ver salir a otro)', () => caida({antes:3, bolas:2, n:4, aviso:9000, vida:0.8}) === 'quiza'],
  ['Bolas abajo y ya sale otro de ese equipo: ha caído', () => caida({antes:2, bolas:1, n:3, aviso:9000, vida:0.8, otroSale:true}) === 'si'],
  ['Si no bajan las bolas, nada', () => caida({antes:2, bolas:2, n:9, aviso:9000, vida:0}) === 'no'],

  /* Reparto: su último (de fuego) ya se vio; tienes uno de agua y uno de planta. */
  ['Agua para el fuego, planta para el otro', () => {
    const p = reparto([{n:'Blastoise', vs:{Charizard:720, Swampert:500}}, {n:'Venusaur', vs:{Charizard:200, Swampert:560}}], ['Swampert', 'Charizard']);
    return p.find(x => x.r === 'Charizard').n === 'Blastoise' && p.find(x => x.r === 'Swampert').n === 'Venusaur'; }],
  ['Con menos Pokémon que rivales, cubre al que más suma', () => {
    const p = reparto([{n:'Blastoise', vs:{Charizard:720, Swampert:500}}], ['Swampert', 'Charizard']);
    return p.length === 1 && p[0].r === 'Charizard'; }],
];
let ok = 0;
for(const [n, f] of casos){ let b = false; try{ b = !!f(); }catch(e){ console.log(e); } if(b) ok++; console.log(`${b ? '✓' : '✗'} ${n}`); }
console.log(`\n${ok} de ${casos.length} correctos.`);
process.exit(ok === casos.length ? 0 : 1);

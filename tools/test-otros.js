#!/usr/bin/env node
/* Prueba los equipos con Pokémon de fuera del top 40 (bloque //<OTROS> de la plantilla).
   Uso: node tools/test-otros.js   (usa datos/) */
const fs = require('fs'), path = require('path');
const pl = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8');
const {pokeDeRanking, ordenarEquipos, buscaNombre} = new Function(pl.split('//<OTROS>')[1].split('//</OTROS>')[0] + '; return {pokeDeRanking, ordenarEquipos, buscaNombre};')();
const leer = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'datos', f), 'utf8'));
const dex = leer('pokedex.json'), movs = leer('movimientos.json').m, L = leer('liga-great.json'), esp = {};
for(const r of dex.p){ const o = {}; dex.k.forEach((k, i) => o[k] = r[i]); esp[o.id] = o; }
const fila = i => { const r = L.p[i]; return {id:r[0], i, sc:r[1], scs:r[2], ms:r[3], w:r[6], l:r[7]}; };
const todos = L.p.map((r, i) => pokeDeRanking(fila(i), esp, movs, 1500)).filter(Boolean);
const eq = (score, ...ids) => ({score, team:ids.map(id => ({id}))}), fuera = new Set(['x', 'y', 'z']);
const toks = p => p.k;
const casos = [
  ['Casi todo el ranking se puede usar en un equipo', () => todos.length > L.p.length * 0.98],
  ['Todos traen tipos, ataques conocidos, puesto y tres notas', () => todos.every(p => p.t.length && movs[p.f] && p.c.length && p.c.every(c => movs[c]) && p.puesto > 0 && p.r.length === 3)],
  ['Los enfrentamientos llevan [id, nombre, resultado]', () => todos.slice(40, 90).every(p => p.w.concat(p.l).every(o => o.length === 3 && typeof o[1] === 'string' && Number.isFinite(o[2])))],
  ['Un ataque que no existe no rompe nada: ese Pokémon se descarta', () => pokeDeRanking({id:'pikachu', i:1, sc:1, scs:[], ms:['none'], w:[], l:[]}, esp, movs, 1500) === null],
  ['Sin mezclar, manda llevar más del top 40', () => ordenarEquipos([eq(99, 'x', 'y', 'z'), eq(60, 'a', 'b', 'x'), eq(80, 'a', 'x', 'y')], fuera, false).map(r => r.score).join() === '60,80,99'],
  ['…y a igualdad, la nota', () => ordenarEquipos([eq(60, 'a', 'b', 'x'), eq(70, 'a', 'b', 'y')], fuera, false)[0].score === 70],
  ['Mezclando, solo la nota', () => ordenarEquipos([eq(60, 'a', 'b', 'x'), eq(99, 'x', 'y', 'z')], fuera, true)[0].score === 99],
  ['Los que están sin subir van detrás aunque sean del top 40', () => ordenarEquipos([eq(99, 'a', 'b', 'c'), eq(50, 'a', 'x', 'y')], fuera, false, new Set(['b']))[0].score === 50],
  ['Busca por el principio de cada palabra', () => buscaNombre([{k:['swampert', 'oscuro']}, {k:['mega', 'swampert']}, {k:['oscuro']}], 'swam os', toks).length === 1],
  ['Sin texto no devuelve nada', () => buscaNombre([{k:['a']}], ' ', toks).length === 0],
];
let ok = 0;
for(const [n, f] of casos){ let b = false; try{ b = f(); }catch(e){ console.log(e.message); } if(b) ok++; console.log((b ? '✓ ' : '✗ ') + n); }
console.log(`${ok} de ${casos.length} correctos.`);
process.exit(ok === casos.length ? 0 : 1);

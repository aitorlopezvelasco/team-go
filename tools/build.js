#!/usr/bin/env node
/* Genera index.html, sw.js y datos/*.json a partir de tools/plantilla.html y los datos de PvPoke y ScrapedDuck.
   Uso:  node tools/build.js                 → descarga de GitHub (PvPoke y ScrapedDuck)
         node tools/build.js --local carpeta → usa carpeta/gamemaster.json, carpeta/rankings/<ruta>.json
                                               y, si existen, carpeta/rocketLineups.json, raids.json, eggs.json,
                                               research.json y events.json
   Node 22 o superior. Sin dependencias.

   Qué genera:
   - index.html: la app con el top 40 de cada liga y el Rocket incrustados (abre al instante y sin conexión).
   - datos/: archivos que la app pide solo cuando hacen falta (modo combate, ficha, radar):
       version.json, pokedex.json, movimientos.json, liga-<id>.json, radar.json
   Si una fuente falla, se conserva la versión anterior de ese archivo y el build sigue. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..');
const DIR_DATOS = path.join(RAIZ, 'datos');
const BASE = 'https://raw.githubusercontent.com/pvpoke/pvpoke/master/src/data/';
const DUCK = 'https://raw.githubusercontent.com/bigfoott/ScrapedDuck/data/';
const i = process.argv.indexOf('--local');
const LOCAL = i > -1 ? process.argv[i + 1] : null;
const TOP = 40;
const MAX_KB = 600;          // si un archivo de liga pasa de esto, se recorta el ranking

const sha = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);
async function leerUrl(base, ruta, obligatorio) {
  try {
    if (LOCAL) return JSON.parse(fs.readFileSync(path.join(LOCAL, ruta), 'utf8'));
    for (let n = 1; ; n++) {   // GitHub falla a ratos: tres intentos antes de darlo por perdido
      try {
        const r = await fetch(base + ruta);
        if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { fijo: r.status === 404 });
        return await r.json();
      } catch (e) { if (n === 3 || e.fijo) throw e; await new Promise(ok => setTimeout(ok, 2000 * n)); }
    }
  } catch (e) {
    if (obligatorio) throw new Error('No se pudo leer ' + ruta + ': ' + e.message);
    console.warn('  · omitida (' + ruta + '): ' + e.message);
    return null;
  }
}
const leer = (ruta, obligatorio) => leerUrl(BASE, ruta, obligatorio);
const leerDuck = ruta => leerUrl(DUCK, ruta, false);
/* Los datos incrustados en el index.html publicado, para conservar una liga si hoy no se puede descargar. */
const incrustados = () => { try { return JSON.parse(fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8').match(/^const DATOS_INCLUIDOS = (\{.*\});$/m)[1]); } catch (e) { return null; } };
const leerPrevio = nombre => { try { return JSON.parse(fs.readFileSync(path.join(DIR_DATOS, nombre), 'utf8')); } catch (e) { return null; } };
/* Escribe un archivo de datos/ y devuelve su hash. Sin cambios de contenido, no lo toca. */
function escribir(nombre, obj) {
  const txt = JSON.stringify(obj);
  const ruta = path.join(DIR_DATOS, nombre);
  let antes = null; try { antes = fs.readFileSync(ruta, 'utf8'); } catch (e) {}
  if (antes !== txt) fs.writeFileSync(ruta, txt);
  return { hash: sha(txt), kb: Math.round(txt.length / 1024) };
}
const hashDe = nombre => { try { return sha(fs.readFileSync(path.join(DIR_DATOS, nombre), 'utf8')); } catch (e) { return null; } };

(async () => {
  const plantilla = fs.readFileSync(path.join(__dirname, 'plantilla.html'), 'utf8');
  if (!plantilla.includes('/*__DATOS__*/null')) throw new Error('La plantilla no tiene el hueco /*__DATOS__*/null');
  // El convertidor y la lista de ligas viven en la plantilla: una sola fuente de verdad.
  const conv = plantilla.split('//<CONVERTIDOR>')[1].split('//</CONVERTIDOR>')[0];
  const ligasSrc = plantilla.match(/const LIGAS = (\[[\s\S]*?\n\]);/)[1];
  const C = new Function(conv + '; return {indiceGM, convertirLiga, convertirRocket, convertirMovs, convertirPokedex, convertirLigaCompleta, convertirRadar};')();
  const LIGAS = new Function('return ' + ligasSrc)();
  fs.mkdirSync(DIR_DATOS, { recursive: true });

  console.log('GameMaster…');
  const ix = C.indiceGM(await leer('gamemaster.json', true));
  const datos = { fecha: ix.fecha || new Date().toISOString().slice(0, 10), ligas: {}, moves: {} };
  const ver = { v: 1, meta: { fecha: datos.fecha }, archivos: {} };
  const anota = (nombre, r) => { ver.archivos[nombre] = r.hash; console.log('  ' + nombre + ': ' + r.kb + ' KB'); };

  anota('pokedex.json', escribir('pokedex.json', C.convertirPokedex(ix)));
  anota('movimientos.json', escribir('movimientos.json', C.convertirMovs(ix)));

  const antes = incrustados();
  for (const L of LIGAS) {
    const rk = await leer('rankings/' + L.pvpoke + '.json', false);
    const nombre = 'liga-' + L.id + '.json';
    if (!Array.isArray(rk) || !rk.length) {
      const h = hashDe(nombre), ant = antes && antes.ligas[L.id];
      if (h) ver.archivos[nombre] = h;
      if (ant) {
        datos.ligas[L.id] = ant;
        for (const p of ant) for (const m of [p.f, ...p.c]) if (!datos.moves[m] && antes.moves[m]) datos.moves[m] = antes.moves[m];
        console.warn('  · ' + L.n + ': se conserva la versión anterior');
      }
      continue;
    }
    datos.ligas[L.id] = C.convertirLiga(rk, ix, L.cp, TOP, datos.moves);
    // Ranking completo; si pasa de ~600 KB, se recorta a los 400 primeros (el resto queda solo en pokedex.json).
    let completa = C.convertirLigaCompleta(rk, ix, L);
    if (JSON.stringify(completa).length > MAX_KB * 1024) completa = C.convertirLigaCompleta(rk, ix, L, 400);
    console.log('  ' + L.n + ': ' + datos.ligas[L.id].length + ' en el top, ' + completa.p.length + ' en ' + nombre);
    anota(nombre, escribir(nombre, completa));
  }
  if (!Object.keys(datos.ligas).length) throw new Error('No se ha podido descargar ninguna liga.');

  // Team GO Rocket: alineaciones de LeekDuck que publica ScrapedDuck. Si falla, se conservan las anteriores.
  // «fecha» es el día en que cambiaron por última vez, para que no haya un commit diario sin cambios.
  let previo = null;
  try {
    const m = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8').match(/const DATOS_INCLUIDOS = (\{.*\});\n/);
    previo = m && JSON.parse(m[1]).rocket;
  } catch (e) {}
  console.log('Team GO Rocket…');
  const rk = await leerDuck('rocketLineups.json');
  const c = rk && C.convertirRocket(rk, ix);
  if (c && c.lideres.length) {
    if (c.faltan.length) console.warn('  · sin equivalente en PvPoke: ' + c.faltan.join(', '));
    const igual = previo && JSON.stringify(previo.lideres) === JSON.stringify(c.lideres);
    datos.rocket = { fecha: igual && previo.fecha ? previo.fecha : new Date().toISOString().slice(0, 10), lideres: c.lideres };
    console.log('  ' + c.lideres.length + ' alineaciones' + (igual ? ' (sin cambios)' : ' (nuevas)'));
  } else if (previo) datos.rocket = previo;
  ver.rocket = { fecha: datos.rocket ? datos.rocket.fecha : null };

  // Radar: incursiones, huevos, investigación y eventos. Si alguna fuente falla, se usa esa parte del radar anterior.
  console.log('Radar…');
  const radPrev = leerPrevio('radar.json');
  const src = {};
  for (const f of ['raids', 'eggs', 'research', 'events']) src[f] = await leerDuck(f + '.json');
  const r = C.convertirRadar(src, ix);
  const rad = r.radar;
  const mapa = { raids: 'raids', eggs: 'huevos', research: 'tareas', events: 'eventos' };
  for (const f in mapa) if (!Array.isArray(src[f]) && radPrev) rad[mapa[f]] = radPrev[mapa[f]] || [];
  if (r.faltan.length) console.warn('  · sin equivalente en PvPoke: ' + r.faltan.slice(0, 20).join(', ') + (r.faltan.length > 20 ? '…' : ''));
  const sinFecha = o => JSON.stringify(Object.assign({}, o, { fecha: 0 }));
  rad.fecha = radPrev && sinFecha(radPrev) === sinFecha(rad) ? radPrev.fecha : new Date().toISOString();
  anota('radar.json', escribir('radar.json', rad));
  ver.radar = { fecha: rad.fecha, hash: ver.archivos['radar.json'] };

  const json = JSON.stringify(datos).replace(/</g, '\\u003c');
  // El nombre de la caché cambia con cada meta: así el móvil descarta la versión vieja.
  const version = datos.fecha + '-' + sha(json + plantilla).slice(0, 8);
  fs.writeFileSync(path.join(RAIZ, 'index.html'), plantilla.replace('/*__DATOS__*/null', () => json).replace("/*__VERSION__*/''", () => JSON.stringify(version)));
  ver.app = version;

  // version.json: «build» y «comprobado» solo cambian si cambia algún archivo, para no generar commits vacíos.
  // El workflow publica siempre la copia recién generada; en el repositorio solo se guarda si hay algo nuevo.
  const verPrev = leerPrevio('version.json');
  const firma = o => JSON.stringify({ app: o.app, archivos: o.archivos, rocket: o.rocket, meta: o.meta, radar: o.radar && o.radar.hash });
  ver.build = verPrev && firma(verPrev) === firma(ver) ? verPrev.build : new Date().toISOString();
  ver.comprobado = new Date().toISOString();
  fs.writeFileSync(path.join(DIR_DATOS, 'version.json'), JSON.stringify(ver));

  fs.writeFileSync(path.join(RAIZ, 'sw.js'), `/* Generado por tools/build.js. No editar a mano. */
const CACHE = 'team-go-${version}';
const CACHE_DATOS = 'team-go-datos';      // datos/*.json: sobrevive a los cambios de versión
const BASICOS = ['./', 'index.html', 'manifest.json', 'icono.svg', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASICOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== CACHE_DATOS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const fuente = /fonts\\.(googleapis|gstatic)\\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !fuente) return;          // PvPoke, GitHub y demás: siempre a la red
  if (fuente) {                                                   // fuentes: primero la caché
    e.respondWith(caches.open(CACHE).then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { c.put(e.request, n.clone()); return n; }))));
    return;
  }
  if (/\\/datos\\/[^/]+\\.json$/.test(u.pathname)) {               // datos: primero la red, caché de reserva
    e.respondWith(
      fetch(e.request).then(n => { if (n.ok) { const cp = n.clone(); caches.open(CACHE_DATOS).then(c => c.put(u.pathname, cp)); } return n; })
        .catch(() => caches.open(CACHE_DATOS).then(c => c.match(u.pathname)).then(r => r || Response.error()))
    );
    return;
  }
  e.respondWith(                                                  // la app: primero la red, caché de reserva
    fetch(e.request).then(n => { if (n.ok) { const cp = n.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return n; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
`);
  console.log('Listo: index.html (' + Math.round(fs.statSync(path.join(RAIZ, 'index.html')).size / 1024) + ' KB), meta del ' + datos.fecha + ', versión ' + version);
})().catch(e => { console.error('ERROR: ' + e.message); process.exit(1); });

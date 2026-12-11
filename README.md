# Team GO

Constructor de equipos PvP para Pokémon GO. Una sola página, sin backend, que se publica en GitHub Pages y se actualiza sola con el meta de [PvPoke](https://github.com/pvpoke/pvpoke), las alineaciones del Team GO Rocket y el radar de incursiones, huevos, tareas y eventos de [LeekDuck](https://leekduck.com) (vía [ScrapedDuck](https://github.com/bigfoott/ScrapedDuck)).

Es **una sola app con una sola URL y dos diseños**: en el móvil se ve como siempre y en el portátil (a partir de 900 px de ancho) se convierte en un panel de escritorio pensado para tenerlo abierto mientras juegas en el móvil.

## Qué hace cada archivo

| Archivo | Para qué sirve | ¿Se edita a mano? |
|---|---|---|
| `tools/plantilla.html` | La app completa (HTML, CSS y JavaScript) sin datos. | Sí: aquí están `LIGAS` y el `CALENDARIO`. |
| `tools/build.js` | Descarga el meta de PvPoke, el Team GO Rocket y el radar, y genera `index.html`, `sw.js` y `datos/`. | No |
| `tools/test-sim.js` | Prueba el mini-simulador de combate contra los resultados de PvPoke. | No |
| `tools/test-consejo.js` | Prueba el consejero «Qué hacer ahora» del modo combate con situaciones típicas. | No |
| `tools/test-memoria.js` | Prueba la memoria del combate: rivales vistos, cargados por rival, caídas y quién contra quién. | No |
| `tools/test-historial.js` | Prueba el historial de combates: combinar copias (Drive), resumen y CSV. | No |
| `.github/workflows/actualizar.yml` | Tarea de GitHub Actions: genera y publica. | No |
| `index.html` | La página publicada, con el top 40 de cada liga y el Rocket incrustados. La genera el build. | **No** (se sobrescribe) |
| `datos/*.json` | Datos que la app pide solo cuando hacen falta (ver abajo). Los genera el build. | **No** |
| `sw.js` | Service worker: permite abrir la app sin conexión. Lo genera el build. | **No** |
| `manifest.json`, `icono.svg`, `icono-192.png`, `icono-512.png` | Hacen que se instale como app. | No |

### Archivos de `datos/`

`index.html` lleva incrustado lo justo para que el móvil abra al instante y sin conexión (top 40 de cada liga y alineaciones Rocket). Lo demás va en archivos aparte que solo se descargan al abrir el diseño de escritorio, el modo combate o «Qué buscar»:

| Archivo | Contenido |
|---|---|
| `datos/version.json` | Fechas y huellas de cada archivo. La app lo consulta para saber si hay datos nuevos. |
| `datos/pokedex.json` | Todas las especies publicadas en PvPoke (incluidas oscuras y megas): nombre en castellano e inglés, tipos, estadísticas base, movimientos posibles y de MT Élite, familia, etiquetas e IVs por defecto para 1500 y 2500 PC. |
| `datos/movimientos.json` | Todos los movimientos: nombre en castellano e inglés, tipo, potencia, energía, turnos y mejoras. |
| `datos/liga-<id>.json` | El ranking completo de cada liga: puesto, puntuación, moveset recomendado, % de uso de cada movimiento, a quién gana y quién le gana. Si un archivo pasara de 600 KB se recorta a los 400 primeros. |
| `datos/radar.json` | Incursiones, huevos, tareas de investigación y eventos, con ids de PvPoke. |

Si una fuente falla, el build conserva la versión anterior de ese archivo y sigue adelante.

## Cuándo se actualiza

- **Cada martes a las 22:30 UTC**, después de la rotación de ligas.
- **Cada día a las 11:15 UTC** (alineaciones del Team GO Rocket) y **a las 17:15 UTC** (incursiones y eventos, que cambian a media semana).
- **Cada vez que guardas un cambio** en la rama `main`.
- **A mano:** pestaña *Actions* → *Actualizar y publicar Team GO* → *Run workflow*.

Solo se guarda un commit si cambia algún dato. Si PvPoke no responde, la tarea falla y la página anterior sigue publicada.

**En los dos dispositivos:** al abrir la app, al volver a la pestaña y cada 30 minutos, la app mira `datos/version.json`. Si hay meta, Rocket o radar nuevos, aparece arriba la barra «Hay datos nuevos (meta del 09/12) · Actualizar» (atajo <kbd>R</kbd>), que recarga sin perder marcas, equipos ni el combate en curso. El botón «Actualizar datos» → «Descargar de PvPoke» sigue ahí para quien quiera lo último al momento.

## En el móvil

Abajo hay dos botones: **Combates GO** y **Team Rocket**.

- **Combates GO** va en tres pasos: **1 Liga**, **2 Top 40** (marca ✓ los que tienes y ★ los que quieres) y **3 Equipo** (orden de salida, ataques, contra quién juega y de quién huye; la cobertura y la guía larga van plegadas).
- **Team Rocket**: alineaciones, frases y capturables.

La app vuelve a abrirse en la última pantalla que usaste. Los enlaces antiguos (`#meta`, `#mis-pokemon`, `#guia`) siguen funcionando. Las pantallas nuevas también se pueden abrir en el móvil, en una columna: `#combate`, `#buscar` y `#calendario`.

## En el portátil (diseño de escritorio)

A partir de **1100 px**, tres columnas fijas:

- **Izquierda, «Mi liga y mi equipo»:** las ligas activas (con «Activa hasta…»), la ficha compacta del equipo (Lead / Switch / Closer, ataques con nº de rápidos, «Contra» y «Huye de → relevo») y tus ✓ de esa liga como fichas para cambiar el equipo con un clic o arrastrando.
- **Centro, pestañas:** `1 Combate`, `2 Qué buscar`, `3 Top 40`, `4 Team Rocket` y `5 Calendario`.
- **Derecha, la ficha** del Pokémon que pulses en cualquier panel: tipos, debilidades y resistencias, ataques con energía, turnos y nº de rápidos, mejoras, puesto en cada liga, a quién gana y quién le gana según PvPoke, y botones ✓ / ★.

Entre **900 y 1099 px** (media pantalla, junto a otra ventana) se ven dos columnas y «Mi liga y mi equipo» pasa a un cajón que se abre con <kbd>E</kbd> o con ☰. Por debajo de 900 px, la app es la del móvil, sin cambios.

En la cabecera se ve siempre la fecha del meta, de las alineaciones Rocket y del radar, con un punto verde, ámbar o rojo según su antigüedad.

### Modo combate

Escribe el rival en cuanto lo veas en el móvil y pulsa <kbd>Enter</kbd> (búsqueda por prefijos, sin tildes, en castellano o inglés: «medi», «galv», «stun g»). Al momento ves:

La pantalla está ordenada de arriba abajo por importancia (en el ordenador el combate ocupa también el sitio de la ficha, salvo en pantallas de más de 1700 px):

1. **Qué hacer**, en grande: una orden («Escuda su Hidrocañón», «No escudes su cebo», «Cambia a X ya», «Juega este enfrentamiento», «Saca a X», «Tira Puño Hielo ya») y debajo hasta tres avisos más. Sale de comparar **la vida que te queda** con lo que te quita cada cargado suyo, los escudos de los dos, los Pokémon que os quedan, el reloj de cambio y la estrategia de al lado. Lo decide el bloque `//<CONSEJO>` de la plantilla.
2. **Estrategia**, al lado, con todo lo visto en el combate (función `plan`): cómo vais de escudos y cuándo gastarlos, a quién le quedan qué Pokémon (y cuántos sin ver), el reloj de cambio y, si tu cierre cae de un golpe contra un rival que sigue vivo (por ejemplo, un súper eficaz que le quita más del 100 %), «No dejes a X para el final»: se reserva tu último escudo para él o se aconseja sacarlo antes. Con los rivales que ya ha enseñado (también los que salieron y se fueron) reparte **quién contra quién** y lo usa: cuando te debilitan un Pokémon dice a quién sacar guardando al que gana a los que le quedan (si su último es de fuego, tu Pokémon de agua se guarda para él), y en cuanto entra otro rival propone cambiar al que tenías para él.
3. **Tablero**: tus tres y sus tres con su barra de vida (≈ si es estimada), quién está en juego, Gana/Pierde contra el rival en juego, los escudos de cada lado, el reloj de cambio y botones para corregir la vida o marcar un KO a mano.
4. **Te puede tirar / Tus cargados**: lo que te quita cada cargado suyo y si escudarlo (marcados los que ya se le han visto); qué cargado tirar tú. Su energía no se ve ni se estima por el tiempo; si quieres, cuéntala con <kbd>Espacio</kbd> y entonces dirá cuántos rápidos le faltan.
5. Los ataques del rival (para confirmar los vistos) y, plegado, el resto: resultados con 0, 1 y 2 escudos, segundos del temporizador y tus ✓ que mejor le ganan.

**Reglas que respeta:** la vida solo baja (una lectura de la barra con más vida de la que quedaba se descarta; la corrección a mano sí manda); el cambio tiene un temporizador (45 s por defecto): mientras corre, el consejo es «cambia a X en cuanto puedas», nunca un cambio ya; sacar a otro porque te han debilitado no gasta el cambio. Nada se basa en segundos estimados: la energía no se carga durante los cambios ni los cargados y no se conoce el ritmo exacto de los rápidos, así que sin contar su energía el consejo es condicional («si te tira X, escúdalo»). Se prueba con `node tools/test-consejo.js`.

**Memoria del combate** (bloque `//<MEMORIA>`, se prueba con `node tools/test-memoria.js`): un nombre leído solo cuenta si se repite (2 lecturas exactas o 4 aproximadas); los rivales vistos se acumulan (máximo 3) y nunca desaparecen: al volver uno, se salta a su hueco, y con los tres vistos otro nombre es una mala lectura y se ignora. Solo empieza otro combate si el anterior terminó, si le vuelven a quedar 3 Poké Balls o tras 45 s sin ver el combate. Los cargados vistos se guardan **por Pokémon rival** (y por el nombre que sale en «X ha usado Y», así no se mezclan) y se mantienen al cambiar y volver. Una Poké Ball menos no es una caída si está saliendo un cargado (esas bolas y los recuadros de abajo desaparecen): hace falta que la vida esté casi a 0 o que salga otro Pokémon de ese equipo.

Los movimientos del rival salen preseleccionados según el % de uso de PvPoke; pulsa el que veas para confirmarlo. Los de MT Élite llevan `*`.

El cálculo usa un **mini-simulador** 1 contra 1 (bloque `//<SIM>` de la plantilla) con las estadísticas por defecto de PvPoke para el límite de PC, la tabla de CPM, el bonus de PvP (×1,3), STAB, eficacias de GO y el ×1,2 / ×0,833 de los oscuros. Se prueba con:

```
node tools/build.js
node tools/test-sim.js
```

### Leer el combate de la pantalla del móvil

En el modo combate, el botón **📱 Leer el combate del móvil** rellena solo, mientras juegas, el rival, tu Pokémon en juego y los escudos de los dos:

1. Duplica el móvil en el portátil con [scrcpy](https://github.com/Genymobile/scrcpy) (depuración USB activada en el móvil y cable USB; en Windows, `winget install Genymobile.scrcpy` y luego `scrcpy`).
2. Pulsa el botón, elige la ventana de scrcpy y *Compartir*.
3. Los dos cuadros blancos de arriba (tuyo a la izquierda, del rival a la derecha) se buscan solos en cada lectura: filas claras y poco saturadas en el 30 % de arriba, descartando la barra de título de la ventana. Si alguno no cuadra, «Ajustar recuadros» permite marcarlo a mano (se guarda en `teamgo.captura`) y «Volver a buscarlos solos» lo deshace.

Cada 0,3 s se recortan los dos cuadros y se leen a la vez (un lector por lado). Si el nombre sale exacto se aplica a la primera; si no, hacen falta dos lecturas iguales. El nombre se lee con [tesseract.js](https://github.com/naptha/tesseract.js) (OCR dentro del navegador, se descarga de jsDelivr la primera vez; la imagen no sale del ordenador) y se busca el más parecido en la Pokédex (el tuyo, primero entre tus tres). Los escudos se cuentan por color: hexágonos rosas = escudos que quedan. Con dos lecturas iguales seguidas:

- El rival va al primer hueco libre, o salta a su hueco si ya había salido. Si los tres están llenos, o no se ha visto ningún rival en 30 s, empieza otro combate.
- Tu Pokémon pasa a «En juego» y arranca el reloj de cambio (salvo que el anterior haya caído).
- **Tus Poké Balls** (arriba a la izquierda): si te queda una menos, te han debilitado al que estaba en juego. Se marca como caído y arriba sale «Saca a X» (a quién de los otros dos sacar) hasta que entra el siguiente. Lo mismo con las del rival.
- Los escudos tuyos y suyos se actualizan.

**Zona del centro** (verde en «Ajustar recuadros»): ahí sale en blanco grande el nombre del cargado que te tira el rival y, al empezar, el Pokémon con el que abre. Se lee con un tercer lector cada 0,25 s, solo cuando hay texto blanco nuevo:

- Si coincide con un cargado del rival en juego (o de sus otras formas), se marca como visto, se le descuenta la energía y, si es de otra forma regional, se cambia a esa forma.
- Si al empezar (sin rivales, o 20 s sin ver ninguno) coincide con un Pokémon, se pone como primer rival antes de que salga su cuadro.

El ataque rápido del rival no se puede leer: el juego no escribe su nombre.

**Barras de vida.** Encima de cada Pokémon flota su barra (marco claro, relleno verde turquesa, un trozo naranja con el daño que se está restando y el resto oscuro). En cada lectura se buscan en la franja del 25 % al 72 % de la altura: la de la izquierda es la tuya y la de la derecha la del rival; las barritas de tu reserva se descartan por estrechas y no se leen durante los avisos de cargado. Vida = relleno ÷ ancho de la barra; con dos lecturas parecidas seguidas pasa a ser la vida real y deja de estimarse. **La vida solo baja:** si una lectura suelta da más de la que quedaba confirmada (+3 % de margen), es errónea y se descarta (el tablero cuenta cuántas). Para que una mala lectura no lo bloquee: una bajada de más del 25 % necesita 3 lecturas seguidas iguales, y si la barra insiste en un valor más alto durante 2,5 s, se corrige a ese valor. Tampoco se lee durante 1,5 s después de un cambio ni si el recuadro de arriba enseña a otro Pokémon del combate.

**Vida y energía estimadas.** La energía del rival no se ve, y la vida tampoco cuando no se encuentra la barra, así que con la pantalla compartida se estiman:

- **Energía (suya y tuya):** por el tiempo que lleva cada uno en el campo con su ataque rápido (solo cuenta mientras se ven los dos recuadros de arriba y no hay aviso de cargado), en un rango [mín, máx]. Se vuelve a contar desde cero tras cada cargado. «+1 rápido» y «± E» la corrigen.
- **Vida (tuya y suya):** se le restan los rápidos estimados y los cargados que salen en la franja gris (los suyos y los tuyos). Un cargado solo resta si en 6 s el que lo recibe no ha gastado escudo. Si le queda una Poké Ball menos, el que estaba ha caído.
- Los botones 100 / 75 / 50 / 25 del panel corrigen la vida a ojo cuando no cuadra con la barra del juego.

Sin la pantalla compartida, la energía es la que cuentas con <kbd>Espacio</kbd> y la vida se corrige con esos botones (y con «Ha lanzado…» más los escudos).


Los motes del rival no se pueden reconocer, y las formas regionales y los oscuros salen como la versión más jugada en la liga: se corrige con el buscador, <kbd>S</kbd> o <kbd>Z</kbd>.

Arriba del todo, el panel de combate enseña en grande **Te puede tirar** (cada cargado del rival, cuántos rápidos le faltan, cuánta vida te quita y si **escudas** o **aguantas**) y **Tú** (qué cargado tirar ahora según sus escudos y cuánto le quita cada uno).

### Qué buscar

- **Lista de caza**: los del top 40 de las ligas activas que no tienes, primero los ★, y dónde conseguirlos ahora (incursiones, huevos, tareas, Team GO Rocket, eventos y salvajes con el clima que los potencia), con avisos de Caramelos XL, MT Élite, megaevolución o legendario.
- **Comprobador de IVs**: rango del producto de estadísticas (1–4096), nivel y PC en Great y Ultra League. Por defecto dice «guárdalo» si está en el rango 500 o mejor en alguna liga (configurable).
- **Eventos de la semana**, en hora peninsular, con los Pokémon del top 40 que salen en cada uno.

### Atajos de teclado

| Tecla | Qué hace |
|---|---|
| <kbd>/</kbd> o <kbd>Ctrl</kbd>+<kbd>K</kbd> | Buscar Pokémon, movimientos o reclutas (en Combate, <kbd>/</kbd> va al campo del rival) |
| <kbd>N</kbd> | Nuevo combate |
| <kbd>F1</kbd> <kbd>F2</kbd> <kbd>F3</kbd> | Rival 1, 2 o 3 |
| <kbd>S</kbd> | Rival oscuro / normal |
| <kbd>Espacio</kbd> | Contar un ataque rápido del rival |
| <kbd>Z</kbd> | Deshacer |
| <kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> | Escudos que le quedan al rival: 0, 1 o 2 |
| <kbd>Mayús</kbd> + número | Confirmar el movimiento del rival con ese número |
| <kbd>E</kbd> | Cajón «Mi liga y mi equipo» entre 900 y 1099 px (en Combate, <kbd>Mayús</kbd>+<kbd>E</kbd>) |
| <kbd>R</kbd> | Cargar los datos nuevos cuando aparece el aviso |
| <kbd>?</kbd> | Ayuda |
| <kbd>Esc</kbd> | Cerrar |

Los atajos de una letra no funcionan mientras escribes en un campo. Todo se puede hacer también con el ratón.

### Instalarla en Windows

Abre la página de GitHub Pages en Chrome o Edge y, en la barra de direcciones, pulsa el icono de instalar (o menú ⋮ → *Enviar, guardar y compartir* → *Instalar página como aplicación* en Chrome; menú … → *Aplicaciones* → *Instalar Team GO* en Edge). Se abre en su propia ventana, con icono en el menú Inicio, y funciona sin conexión con lo último que descargó.

## Sincronizar marcas y equipos entre el móvil y el PC

Tus ✓, ★ y equipos se guardan en cada navegador (`localStorage`). Para pasarlos de un dispositivo a otro, sin cuentas ni contraseñas:

- **Del PC al móvil:** en el PC pulsa **Sincronizar**. Sale un **código QR**: escanéalo con la cámara del móvil y abre el enlace.
- **Del móvil al PC:** en el móvil, paso *Liga* → **Sincronizar** → **Enviar al PC** (WhatsApp, Telegram, correo a ti mismo…) y abre el enlace en el PC.

Al abrir el enlace, la app enseña un resumen («Trae 23 marcas y 4 equipos; tus datos actuales son de hace 2 días») y deja elegir **Combinar** (junta los ✓ y ★; en cada liga se queda el equipo cambiado más recientemente), **Sustituir** o **Cancelar**. El enlace solo lleva marcas comprimidas: se comprueba que las ligas y los Pokémon existan, los equipos tienen 3 como mucho y nada de lo que trae se ejecuta.

También puedes **exportar** un archivo `team-go-<fecha>.json` e **importarlo** en el otro dispositivo.

### Opción avanzada: sincronización automática con un Gist (desactivada por defecto)

Si prefieres que se sincronice solo, la app puede guardar tus marcas en un **Gist secreto** de tu cuenta de GitHub. Se descargan al abrir la app o volver a ella y se suben 2 segundos después de cada cambio; gana lo más reciente. Es opcional.

1. En GitHub: *Settings* → *Developer settings* → *Personal access tokens* → **Fine-grained tokens** → *Generate new token*.
2. Ponle un nombre («Team GO»), una caducidad y, en **Account permissions**, da a **Gists** el acceso **Read and write**. No hace falta ningún otro permiso ni acceso a repositorios.
3. Copia el token. En la app: **Sincronizar** → **Avanzado** → pega el token, deja vacío el id del Gist en el primer dispositivo (se crea uno secreto) y marca **Activar**.
4. En el segundo dispositivo, pega el mismo token y el **id del Gist** que verás en el primero.

El token se guarda solo en el navegador de cada dispositivo (`localStorage`) y solo se envía a `api.github.com`. Nunca va al repositorio. Para quitarlo, **Olvidar el token**; y en GitHub puedes revocarlo cuando quieras.

La copia en la cuenta de Claude (`window.claude`) sigue funcionando igual, pero solo dentro de un Artifact de Claude, no en GitHub Pages.

## Historial de combates (y copia en Google Drive)

En el modo combate, cada combate se apunta solo en cuanto sale el primer rival: los rivales que van saliendo, sus ataques y los tuyos, los escudos de cada uno, los cambios, quién cae, la vida de los dos en cada momento y lo que te aconsejaba la app (para ver luego si le hiciste caso). Al acabar sale **Resultado: 🏆 Gané / Perdí**: se marca solo si caen tus tres o los suyos; si no, púlsalo tú.

El botón **📒 Historial** (encima del tablero) enseña el resumen: victorias, los rivales que más te cuestan, tus leads y equipos, los escudos que gastas de media y los últimos combates (se puede cambiar el resultado o borrar uno). **Descargar JSON** guarda todo; **Descargar CSV** abre en Excel o Google Sheets (una fila por combate). Se guarda en este navegador (`localStorage`, clave `teamgo.historial`, hasta 500 combates).

### Copia automática en Google Drive

La app sube el historial a un archivo **Team GO - historial de combates.json** de tu Drive después de cada combate (si lo usas en dos dispositivos, se combinan). Usa el permiso `drive.file`: solo puede ver y cambiar los archivos que crea ella, no el resto de tu Drive. Hace falta, una vez, un **ID de cliente OAuth** de Google (gratis):

1. Entra en [console.cloud.google.com](https://console.cloud.google.com) con tu cuenta de Google y crea un proyecto («Team GO»).
2. *APIs y servicios* → *Biblioteca* → busca **Google Drive API** → **Habilitar**.
3. *APIs y servicios* → **Pantalla de consentimiento de OAuth** (o *Google Auth Platform*): tipo **Externo**, nombre «Team GO», tu correo. En **Público / Usuarios de prueba**, añade tu propio correo.
4. *Credenciales* (o *Clientes*) → **Crear credenciales** → **ID de cliente de OAuth** → tipo **Aplicación web**. En **Orígenes de JavaScript autorizados** añade la dirección de la app en GitHub Pages, solo el origen: `https://aitorlopezvelasco.github.io`. Guarda.
5. Copia el **ID de cliente** (acaba en `.apps.googleusercontent.com`). En la app: **📒 Historial** → **Copia en Google Drive** → pégalo → **Conectar con Google Drive** y acepta en la ventana de Google.

El permiso que da Google dura una hora. Si caduca, los combates se quedan guardados y aparece **☁️ Subir a Drive**: un clic y se suben (Google exige ese clic para volver a dar permiso). El ID de cliente no es secreto y se guarda en el navegador; no se guarda ninguna contraseña.

Para analizarlo, ábrelo en Drive o pídele a Claude (con Google Drive conectado) que lea ese archivo. Cada combate lleva `ev`, la lista de lo que pasó: `s` = segundos desde el inicio, `k` = qué pasó (`rivalSale`, `cargadoRival`, `cargadoMio`, `escudoMio`, `escudoRival`, `cambias`, `sacas`, `caeMio`, `caeRival`, `consejo`…), `vYo`/`vRiv` = vida en %, `esc` = escudos [tuyos, suyos].

## Lo único que hay que tocar: el calendario

PvPoke publica los rankings, pero no qué ligas están activas cada semana. Eso está en `tools/plantilla.html`, en el bloque `CALENDARIO` (busca esa palabra). Una línea por semana, fechas en UTC:

```js
{ini:'2026-12-08T21:00:00Z', fin:'2026-12-15T21:00:00Z', ligas:['megagreat','mountain']},
```

Los nombres de `ligas` son los `id` del bloque `LIGAS`, justo encima. Las rotaciones son los martes a las 21:00 UTC. Hay que revisarlo cuando Pokémon GO anuncia una temporada nueva (cada tres meses, aproximadamente). Si el calendario caduca, la app sigue funcionando y muestra un aviso.

### Añadir una copa nueva

Añade una línea en `LIGAS` con su nombre, límite de PC, color y la ruta de su ranking en PvPoke, por ejemplo `pvpoke:'fantasy/overall/rankings-1500'`. Si la ruta no existe, el build omite esa liga sin fallar.

## Team GO Rocket

La sección *Team Rocket* muestra qué saca cada recluta, líder (Cliff, Arlo, Sierra) y Giovanni, con qué frase se reconoce cada recluta, qué Pokémon se pueden capturar y cuáles de ellos (o de sus evoluciones) están en el top 40 de alguna liga. En el portátil se ve en rejilla y cada tarjeta tiene «Cómo ganarle con lo mío»: cuál de tus ✓ (de cualquier liga) le pega súper eficaz y lo resiste.

- **Alineaciones:** [ScrapedDuck](https://github.com/bigfoott/ScrapedDuck), que publica en JSON lo que recoge [LeekDuck](https://leekduck.com/rocket-lineups/). Si no responde, se conservan las anteriores.
- **Frases:** textos oficiales del juego en castellano (extraídos por [PokeMiners](https://github.com/PokeMiners/pogo_assets)), en el bloque `FRASES` de la plantilla.
- **Top 40:** cuenta la versión oscura y, si no está, la normal (purificado, marcado con ⓟ).

## Probar en local

```
node tools/build.js
node tools/test-sim.js
node tools/test-consejo.js
node tools/test-memoria.js
node tools/test-historial.js
npx serve .        # o: python -m http.server
```

Hace falta Node 22 o superior. No hay dependencias. El diseño de escritorio y el modo combate necesitan servir la carpeta (no abrir `index.html` con doble clic), porque piden los archivos de `datos/`.

## Dónde se guardan tus marcas y equipos

En el navegador de cada dispositivo (`localStorage`: `teamgo.v1` para marcas y equipos, `teamgo.vista` para la última pantalla del móvil y `teamgo.esc` para las preferencias de escritorio). Se pierden si borras los datos del sitio: usa **Sincronizar** → **Exportar archivo** para tener una copia.

## Aviso

GitHub desactiva las tareas programadas de un repositorio público tras 60 días sin actividad. Esta tarea guarda un commit cada semana, lo que debería mantenerla activa. Si un día deja de actualizarse, entra en *Actions* y vuelve a activarla.

## Mi colección real (pogo-scan)

Si usas la herramienta `pogo-scan`, su botón «Exportar para la web team-go» genera `mis_pokemon.json` con cada ejemplar que tienes (IV, nivel y puesto en Super, Ultra y Master). En la app: **Sincronizar → Importar archivo** y elige ese archivo.

- Marca «Tengo» en todas las ligas donde esté cada especie.
- Cada Pokémon del Top 40 muestra tu mejor ejemplar: puesto entre las 4096 combinaciones de IV, IV y % del máximo.
- El simulador de combate usa los IV reales de tu mejor ejemplar en vez de los IV por defecto de PvPoke.

Los datos se guardan solo en este navegador (`localStorage`, clave `teamgo.col`) y no se sincronizan por enlace ni Gist.

### Mi plan (pestaña 6)

Con la colección importada, la pestaña **Mi plan** recorre el Top 40 de la liga elegida y, para cada Pokémon, mira tus ejemplares de su línea (él mismo y sus preevoluciones) con el puesto que tendrían en esa liga al tope de PC:

- **✓ Listo**: ya tienes uno bueno y a su nivel.
- **Subir**: tienes uno bueno por debajo del nivel que le cabe; muestra el polvo estelar necesario.
- **Evolucionar**: el mejor ejemplar es de una preevolución; muestra los caramelos de evolución (y objetos) y cuántos te faltan según lo que apuntes.
- **Buscar**: no hay ninguno bueno; muestra tu mejor puesto y los IV ideales.

«Bueno» = puesto 500 o mejor de 4096 (se cambia en *Qué buscar → Comprobador de IVs*). Los caramelos de cada línea los apuntas tú (clave `teamgo.carams`). Los caramelos de subir de nivel no se calculan. Los costes de evolución llegan en `mis_pokemon.json` (campo `evo`).

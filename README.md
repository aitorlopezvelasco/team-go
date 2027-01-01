# Team GO

Constructor de equipos PvP para Pokémon GO. Una sola página, sin backend, que se publica en GitHub Pages y se actualiza sola con el meta de [PvPoke](https://github.com/pvpoke/pvpoke), las alineaciones del Team GO Rocket y el radar de incursiones, huevos, tareas y eventos de [LeekDuck](https://leekduck.com) (vía [ScrapedDuck](https://github.com/bigfoott/ScrapedDuck)).

Es **una sola app con una sola URL y dos diseños**: en el móvil se ve como siempre y en el portátil (a partir de 900 px de ancho) se convierte en un panel de escritorio pensado para tenerlo abierto mientras juegas en el móvil.

## Qué hace cada archivo

| Archivo | Para qué sirve | ¿Se edita a mano? |
|---|---|---|
| `tools/plantilla.html` | La app completa (HTML, CSS y JavaScript) sin datos. | Sí: aquí están `LIGAS` y el `CALENDARIO`. |
| `tools/build.js` | Descarga el meta de PvPoke, el Team GO Rocket y el radar, y genera `index.html`, `sw.js` y `datos/`. | No |
| `tools/test-sim.js` | Prueba el mini-simulador de combate contra los resultados de PvPoke. | No |
| `tools/test-consejo.js` | Prueba los avisos del modo combate (formas, disfraz, cierre) y las reglas de la vida. | No |
| `tools/test-motor.js` | Prueba la estrategia (escudo, cargado, cambio, a quién sacar) en situaciones con una jugada clara. | No |
| `tools/test-arbol.js` | Prueba el árbol de decisiones del combate (qué ramas salen y qué dice cada una). | No |
| `tools/test-lectura.js` | Prueba la lectura por color (Poké Balls, escudos, vida, botones, pregunta del escudo) con pantallas dibujadas. | No |
| `tools/torneo.js` | Juega combates 3 contra 3 simulados para medir si la estrategia mejora o empeora. | No |
| `tools/cargar.js`, `tools/reglas-antiguas.js` | Cargador común de las pruebas y las reglas antiguas, que quedan solo como referencia del torneo. | No |
| `tools/test-partida.js` | Prueba la partida leída del móvil (inicio, rivales, caídas, escudos, vida y fin) con secuencias de lecturas. | No |
| `tools/test-tope.js` | Prueba el tope de PC por liga: un Pokémon cuyo nivel ya pasa del tope no cuenta como «lo tengo» (no se puede bajar de nivel). | No |
| `tools/test-otros.js` | Prueba los equipos con Pokémon de fuera del top 40 (formato, orden de las propuestas y buscador). | No |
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

Cada descarga se intenta tres veces. Si una fuente falla, el build conserva la versión anterior de ese archivo (y el top 40 de esa liga que ya llevaba `index.html`) y sigue adelante.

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

### Qué ejemplar usar

Con la colección importada, cada Pokémon del equipo dice **cuál de los tuyos** es: PC, IV, nivel, fecha y lugar de captura (fecha y lugar, desde la siguiente importación de `mis_pokemon.json`).

- Se elige el más fuerte **tal como está hoy**: % de sus IV × lo subido que está. Si otro tiene mejores IV pero está sin subir, lo dice debajo.
- **Listo** = tiene al menos el 90 % del PC que puede alcanzar en esa liga (80 % en la Master, donde el máximo es nivel 50). Los que no llegan no entran en el equipo propuesto mientras haya otros listos; salen en «Del top 40, sin subir» y con borde discontinuo.
- La cobertura y el modo combate usan el nivel y los IV reales de ese ejemplar.
- **«Contar con subirlos al máximo»** hace la cuenta como si todos estuvieran al nivel que les cabe y elige por IV.
- El PC es el del último escaneo: si subes uno, vuelve a escanear e importar. Los ataques que lleva cada ejemplar no vienen en el escaneo: se dan por buenos los recomendados hasta que digas otra cosa.

### Corregir lo que la app cree que tienes

En la tarjeta de cada Pokémon del equipo hay dos botones (en el top 40, en «Otros que tengo» y en la ficha del portátil, el enlace «Corregir»):

- **No lo tengo**: deja de recomendarse en todas las ligas y sale de tus equipos, aunque esté en la colección escaneada y aunque la vuelvas a importar. Quedan en la lista «No los tengo», debajo del equipo: toca uno (o pulsa su ✓) para volver a contarlo.
- **Mis ataques son otros**: elige el rápido y uno o dos cargados. La cobertura, el equipo propuesto, las fichas y el modo combate usan esos. Se guardan por tope de PC (1500, 2500 y sin límite), porque en cada uno sueles usar un ejemplar distinto. Los enfrentamientos de PvPoke son con los ataques recomendados: la app les suma lo que cambia en el simulador con los tuyos.
- Si al leer un combate ve que llevas otros cargados, la tarjeta ofrece «Usar esos».

Quitar un ✓ solo afecta a esa liga, y tampoco vuelve al importar si lo quitaste a mano. Estas correcciones se sincronizan con el resto de marcas; si dos dispositivos no coinciden, gana la más reciente.

### Equipos con Pokémon de fuera del top 40

En el paso **3 Equipo** (y en la columna izquierda del portátil) está **«Otros que tengo»**:

- **Sin hacer nada:** si tienes menos de 3 del top 40 listos para jugar (o no combinan entre sí), el equipo se completa con los mejores de los otros que tienes. Cuentan los de tu colección importada que caben en el tope de PC y los que marques con ✓. La nota de arriba dice cuántos son del top 40 y cada uno de fuera lleva su puesto en el ranking.
- **Escribiendo:** el campo busca en todo el ranking de la liga. **+** lo mete en el equipo (y lo guarda como tuyo); **✓** solo lo guarda como tuyo. El buscador del paso 2 también encuentra a los de fuera del top 40.
- **«Mezclarlos aunque tenga 3 del top 40»:** todos compiten por igual y sale el equipo con mejor nota. Aunque no la marques, si mezclando sale uno claramente mejor aparece debajo del equipo. Entran los 25 de fuera mejor clasificados.

Los rivales con los que se mide el equipo siguen siendo el top 40. Los enfrentamientos de los de fuera salen de PvPoke si los publica y, si no, del simulador con tus IV. Necesita `datos/` (se descarga al abrir el paso 3 y queda guardado para usarlo sin conexión).

La app vuelve a abrirse en la última pantalla que usaste. Los enlaces antiguos (`#meta`, `#mis-pokemon`, `#guia`) siguen funcionando. Las pantallas nuevas también se pueden abrir en el móvil, en una columna: `#combate`, `#buscar` y `#calendario`.

## En el portátil (diseño de escritorio)

A partir de **1100 px**, tres columnas fijas:

- **Izquierda, «Mi liga y mi equipo»:** las ligas activas (con «Activa hasta…»), la ficha compacta del equipo (Lead / Switch / Closer, ataques con nº de rápidos, «Contra» y «Huye de → relevo») y tus ✓ de esa liga como fichas para cambiar el equipo con un clic o arrastrando.
- **Centro, pestañas:** `1 Combate`, `2 Qué buscar`, `3 Top 40`, `4 Team Rocket` y `5 Calendario`.
- **Derecha, la ficha** del Pokémon que pulses en cualquier panel: tipos, debilidades y resistencias, ataques con energía, turnos y nº de rápidos, mejoras, puesto en cada liga, a quién gana y quién le gana según PvPoke, y botones ✓ / ★.

Entre **900 y 1099 px** (media pantalla, junto a otra ventana) se ven dos columnas y «Mi liga y mi equipo» pasa a un cajón que se abre con <kbd>E</kbd> o con ☰. Por debajo de 900 px, la app es la del móvil, sin cambios.

En la cabecera se ve siempre la fecha del meta, de las alineaciones Rocket y del radar, con un punto verde, ámbar o rojo según su antigüedad.

### Pokémon vetados temporalmente

Si Niantic impide elegir un Pokémon en la Liga Combates GO, se apunta en `VETADOS` (en `tools/plantilla.html`, bloque del convertidor) y desaparece del top 40, de los equipos propuestos y de los rivales de todas las ligas. Cuando vuelva, se quita de la lista. La lista oficial está en «GO Battle League Known Issues», en el Centro de Ayuda de Pokémon GO.

### Modo combate

Escribe el rival en cuanto lo veas en el móvil y pulsa <kbd>Enter</kbd> (búsqueda por prefijos, sin tildes, en castellano o inglés: «medi», «galv», «stun g»). Al momento ves:

La pantalla está ordenada de arriba abajo por importancia (en el ordenador el combate ocupa también el sitio de la ficha, salvo en pantallas de más de 1700 px):

1. **Ahora**, en grande: una sola orden («Tira X», «Carga X» con los rápidos que faltan, «Remata con tus rápidos», «Cambia a X», «Saca a X») y una frase con el porqué.
2. **Si te ataca**, al lado y siempre a la vista: «Escuda», «No escudes» o «Sin escudos», con lo que te quita cada cargado suyo y cuándo puede tenerlo. En el juego hay pocos segundos para escudar y no se ve qué ataque es hasta después, así que la respuesta está lista antes. Cuando sale «¡Viene un ataque!» en el móvil, esta respuesta ocupa todo el ancho. Con **🔊 Voz** también la dice en voz alta (y «Tira…», «Cambia a…», «Saca a…»).
   **Árbol (beta)**: con el botón «🌳 Árbol» (viene activado) esas dos decisiones salen en un árbol. A la izquierda, **Ahora**; a la derecha, lo que puede pasar y qué hacer en cada caso: cuando se encienda tu cargado (y si gasta escudo o no), si te ataca, si cambia él y si cae el tuyo. La rama que ya se cumple se ilumina. Encima, el **hilo** con lo que ha ido pasando. El plan se queda quieto hasta que pasa algo (o hasta que otro plan es claramente mejor durante más de un segundo). Un cambio siempre dice cuándo y para qué: «Cambia ya» (comerse un cargado o salir de un duelo perdido), «Carga X y cambia sin tirarlo», «Tira X y después cambia», o esperar a que caiga, que no gasta el cambio.
3. **Tablero**: tus tres y sus tres con su vida, su energía (con una marca en el coste de cada cargado), quién está en juego, si ganas o pierdes contra el rival en juego *desde ahora* (vida, energía y escudos de este momento), los escudos, tu reloj de cambio y el del rival.
4. **Cómo va el combate** y avisos: cuántos le quedan, si tu cierre cae de un golpe, formas y disfraz, si tu energía lleva 5 s sin subir («No estás atacando») o si los PC leídos no caben en la liga elegida.
5. Debajo: buscador del rival, el detalle de los cargados de los dos, las correcciones a mano y el resto de datos.

**La estrategia** (bloque `//<MOTOR>`): para cada cosa que puedes hacer (tirar cada cargado, seguir con rápidos, escudar o no, cambiar a cada uno, sacar a cada uno) juega el resto del combate con la vida, la energía, los escudos y los Pokémon que quedan de verdad, y se queda con la que mejor acaba. Los rivales sin ver se sustituyen por varios grupos del top 40 y se hace la media. No garantiza la mejor jugada: el rival puede hacer otra cosa y su energía es una estimación. Se mide con `node tools/torneo.js [combates] [liga] [semilla]`, que juega los mismos combates simulados con el motor, con las reglas antiguas y con un jugador «normal». En 1.920 combates (Great, Ultra y Holiday) con semillas no usadas para ajustarlo ganó el 77 %, las reglas antiguas el 59 % y el jugador normal el 51 %. Es contra un rival simulado, no contra personas. Con tu último Pokémon, si alguno de sus cargados te puede dejar KO y te queda un escudo, siempre dice «Escuda».

**Reglas que respeta:** la vida solo baja (una lectura de la barra con más vida de la que quedaba se descarta, salvo que la barra insista más de un segundo; la corrección a mano sí manda); el cambio tiene un temporizador (45 s por defecto) y no se propone mientras corre; sacar a otro porque te han debilitado no gasta el cambio.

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
3. Las zonas que se leen son **fijas** (no se pueden mover ni cambian solas, en ninguna versión): relativas a la pantalla del móvil, ya sin bandas negras ni barra de título (la barra se quita por su color y, si no se reconoce, por la proporción de la pantalla: 1080 × 2424, lo que sobra arriba es barra); tú `x .01, y .066, w .43, h .07`, el rival `x .56` igual, el centro `x .08, y .17, w .84, h .16`. «Ver recuadros» solo enseña dónde se lee.

Cada 0,3 s la pantalla se lleva a 540 × 1212 y se lee por color y posición (bloque `//<LECTURA>`, se prueba con `node tools/test-lectura.js`): cada Poké Ball (roja = le queda) y cada escudo (rosa = le queda) está siempre en el mismo hueco, y la lectura solo vale si se entienden los cinco huecos de un recuadro. El nombre y los PC se leen con [tesseract.js](https://github.com/naptha/tesseract.js) (OCR dentro del navegador, se descarga de jsDelivr la primera vez; la imagen no sale del ordenador), cada uno en su renglón y solo cuando cambia. Con los PC se calcula la fuerza real de cada Pokémon, no la del tope de la liga.

**La partida, de hito a hito** (bloque `//<PARTIDA>`, se prueba con `node tools/test-partida.js`). Lo que manda es lo que enseñan los dos recuadros de arriba: el nombre (arriba a la izquierda el tuyo, arriba a la derecha el suyo) y las Poké Balls que le quedan a cada uno.

- **Empieza** cuando se ven los dos recuadros con Poké Balls a los dos lados (3 lecturas seguidas). Si empiezas a leer a mitad, empieza con las que haya.
- **Rivales:** un nombre cuenta si se repite (2 lecturas exactas o 3 aproximadas). En cada partida son 3 y nunca más: un cuarto nombre se ignora (sale el aviso) y nunca borra ni sustituye a los que ya hay. Si vuelve uno que ya salió, solo cambia cuál está en juego.
- **Caídas:** una Poké Ball menos (3 lecturas iguales) = ha caído el que estaba en juego cuando se vio. Las Poké Balls y los escudos solo bajan dentro de una partida: una lectura suelta que sube es un error. Si el nombre no se entiende (una animación tapa el recuadro) esa lectura no cuenta, y si la pantalla insiste en que hay más, se corrige la caída con la vida que tenía.
- **Termina** cuando a uno no le quedan Poké Balls o cuando los recuadros desaparecen 8 s (la pantalla de «¡Has ganado!»): si a uno le quedaba 1 Poké Ball, ha caído su último. Si los recuadros vuelven con la misma partida, sigue donde estaba. La siguiente partida empieza con las 3 Poké Balls a los dos lados y los rivales desde cero.
- **Tu Pokémon** pasa a «En juego» y arranca el reloj de cambio (salvo que sea el primero o que el anterior haya caído). Si sacas uno que no estaba en tu equipo de la app, entra en el hueco de uno que aún no ha salido, aunque no sea del top 40, y se recuerda para el siguiente combate.
- **El rival** también tiene su reloj: si cambia con el suyo vivo, no puede volver a cambiar hasta que pase.
- «Descargar registro» guarda lo leído en cada lectura (nombres, Poké Balls, escudos, barras e hitos) y una foto de la ventana compartida en ese momento, para ver qué ha fallado en una partida real.

**Zona del centro** (verde en «Ver recuadros»): el renglón blanco de los avisos.

- «¡Viene un ataque!» (o la pregunta del escudo abajo) enciende el aviso grande.
- «¡X ha usado Y!» sale con los ataques de los dos. Si es del rival, el ataque se marca como visto, se le descuenta la energía y, si es de otra forma regional, se cambia a esa forma. Si es tuyo, se descuenta de la tuya. Si los dos lleváis el mismo Pokémon, es suyo solo si antes salió «¡Viene un ataque!».
- **Tu energía** se lee de los botones de los cargados (bloque `//<LECTURA>`): apagado y a medio llenar, o encendido con el borde blanco (listo, y lo que sobra para el segundo). Solo valen las lecturas que son la energía que tenías más un número entero de rápidos; entre lectura y lectura no se suma nada por el tiempo, así que «Tira» solo sale con el botón encendido.
- Si te ataca y el nombre no se puede leer, se descuenta el cargado más probable.
- El «¡Adelante, X!» del centro no pone rivales: el nombre se toma del recuadro de arriba.

El ataque rápido del rival no se puede leer: el juego no escribe su nombre.

**Barras de vida.** Encima de cada Pokémon flota su barra (marco blanco o naranja, relleno verde turquesa, amarillo o rojo según la vida, un trozo naranja con el daño que se está restando y el resto oscuro). En cada lectura se buscan en la franja del 14 % al 83 % de la altura: la de la izquierda es la tuya y la de la derecha la del rival; las barritas de tu reserva se descartan por estrechas y no se leen durante los avisos de cargado. Solo vale una barra del ancho del juego (≈ 28 % de la pantalla) que empiece pegada a su marco, para no confundirla con colores del Pokémon. Vida = relleno ÷ ancho de la barra. La barra se apunta al Pokémon que pone el recuadro en esa misma lectura (no durante un aviso ni en los 1,5 s después de entrar); hacen falta 3 lecturas seguidas que coincidan (±6 %) y se toma la del medio. **La vida solo baja** y cada Pokémon guarda la suya: una barra más alta se ignora. Con la pantalla compartida la vida sale solo de las barras (o de tu corrección a mano): no se estima por el tiempo ni por los cargados, para que no suba y baje. El marco parpadea y a ratos casi no se ve: entonces basta con que la parte vacía sea oscura y acabe en seco a la distancia exacta. El color tiene que cuadrar con lo llena que está. Las barras se miran cada 0,1 s y se dan por buenas con dos lecturas clavadas o tres parecidas, aunque entre medias no se vean.

**Energía.**

- **La tuya se lee** de los botones de los cargados: lo lleno que está el círculo × lo que cuesta ese ataque. El nombre de debajo dice qué cargados llevas de verdad (se recuerdan). El dedo y sus ondas tapan el botón a ratos, así que una lectura imposible (energía que baja sin haber tirado, o que sube más de lo que dan tus rápidos) se descarta salvo que se repita cinco veces.
- **La suya no se ve**: se estima por el tiempo que lleva en el campo con su ataque rápido (solo mientras se ven las barras de vida), en un rango [mín, máx], y se le descuenta cada cargado. «+1 rápido» y «± E» la corrigen.
- **Vida:** leyendo el móvil ya no se estima (solo barras y corrección a mano). Sin leer el móvil, se le restan los rápidos estimados y los cargados que marques.
- Los botones 100 / 75 / 50 / 25 de «Corregir a mano» corrigen la vida a ojo cuando no cuadra con la barra del juego.

Sin la pantalla compartida, la energía es la que cuentas con <kbd>Espacio</kbd> y la vida se corrige con esos botones (y con «Ha lanzado…» más los escudos).


Los motes del rival no se pueden reconocer, y las formas regionales y los oscuros salen como la versión más jugada en la liga: se corrige con el buscador, <kbd>S</kbd> o <kbd>Z</kbd>.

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
npx serve .        # o: python -m http.server
```

Hace falta Node 22 o superior. No hay dependencias. El diseño de escritorio y el modo combate necesitan servir la carpeta (no abrir `index.html` con doble clic), porque piden los archivos de `datos/`.

## Dónde se guardan tus marcas y equipos

En el navegador de cada dispositivo (`localStorage`: `teamgo.v1` para marcas y equipos, `teamgo.vista` para la última pantalla del móvil y `teamgo.esc` para las preferencias de escritorio). Se pierden si borras los datos del sitio: usa **Sincronizar** → **Exportar archivo** para tener una copia.

## Aviso

GitHub desactiva las tareas programadas de un repositorio público tras 60 días sin actividad. Esta tarea guarda un commit cada semana, lo que debería mantenerla activa. Si un día deja de actualizarse, entra en *Actions* y vuelve a activarla.

## Mi colección real (pogo-scan)

Si usas la herramienta `pogo-scan`, su botón «Exportar para la web team-go» genera `mis_pokemon.json` con cada ejemplar que tienes (IV, nivel y puesto en Super, Ultra y Master). En la app: **Sincronizar → Importar archivo** y elige ese archivo.

- Marca «Tengo» en todas las ligas donde esté cada especie **y algún ejemplar tuyo quepa en el tope de PC**. En el juego no se puede bajar de nivel: un Annihilape a nivel 43 sirve para la Master, pero no para la Copa Festiva (1500 PC) ni para la Ultra. En esas ligas sale «⛔ No cabe en 1500 PC», no cuenta como tuyo para el equipo, el combate ni «Qué buscar», y «Mi plan» lo pone en «Buscar». Si tienes otro que aún no está escaneado, pulsa ✓ igualmente y cuenta.
- Si tienes ✓ en especies que ya no están en el archivo (porque las has transferido), pregunta qué hacer. «Dejar solo lo que tengo» quita esos ✓ en todas las ligas y los saca de tus equipos guardados; los ★ se quedan.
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

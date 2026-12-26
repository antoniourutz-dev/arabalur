# ArabaLur

Portal independiente de implantación empresarial en Álava, en castellano y euskera. Publicación estática desde `dist`.

## Portal guiado y financiación · propuesta de 26 de diciembre de 2026

La portada organiza el proyecto, la búsqueda y la evaluación antes de abrir las herramientas profesionales. `mapa.html` conserva el visor completo. Los enlaces compartidos anteriormente con parámetros de búsqueda, energía, comparación y referencia siguen entrando al visor. El menú común permite volver al presupuesto y al proyecto desde el mapa, el atlas y los casos. Los ejemplos de `implantacion.html` tienen bases fijas y no cambian al editar el proyecto.

- El borrador ocupa la clave `arlr-plan` de la sesión de la pestaña. Las copias manuales se guardan en `arlr-myProjects` en el navegador. No se piden datos bancarios, identificación ni credenciales. Los enlaces de comparación contienen únicamente referencias. La ficha utiliza las respuestas de potencia registradas en el estudio técnico y comparte con el mapa las listas de guardados y de comparación.
- En `#espacios` se separan primero las incompatibilidades y los cuatro avisos de adjudicación. El tipo publicado en la captura comercial resulta en 99 parcelas, 12 pabellones y 36 oficinas tras deduplicar GILJ21M18. El reparto 99/46/2 de la planificación inicial queda como discrepancia sin resolver. El precio y la disponibilidad requieren consulta. Los cruces son orientativos. No hay conversión de agua anual a caudal máximo ni de distancias rectas a minutos de viaje.
- La vista `#fuentes` enlaza los archivos, muestra fechas de revisión y compara las capturas disponibles. Las pruebas simulan un documento nuevo de REE sin tocar la serie. La tarea existente de GitHub propone revisiones del observatorio desde la rama principal. El resto de fuentes se actualiza manualmente. No se ha habilitado un backend, pago, alertas por correo o importación automática de convocatorias u ordenanzas.
- Las simulaciones de `#costes`, `#bancos` y `#ayudas` se ejecutan localmente. La necesidad inicial suma inversión, impuestos iniciales, retraso y circulante. El préstamo automático cubre la diferencia con los fondos propios antes de comisiones. El saldo inicial incorpora los gastos de firma. La carencia de capital consume parte del plazo total con intereses mensuales. El coste económico excluye circulante y reembolso de principal. El importe ponderado se limita al gasto declarado admisible y presupuestado. Los escenarios no representan ofertas, TAE ni resoluciones administrativas.
- El informe imprimible y el CSV mensual se generan en el navegador. La imagen de portada es una ilustración generada para la interfaz. Las ortofotos de los espacios proceden del inventario documentado más abajo.

### Verificación de la propuesta

Ejecutar después de instalar Python con Playwright, Chromium y Node 20 o posterior. Si es necesario, establecer CHROMIUM con la ruta del ejecutable. El programa de pruebas no contacta a vendedores, bancos ni solicitantes.

```sh
sh scripts/build-static.sh
python scripts/check.py
node scripts/test-portal.mjs
python scripts/test-portal-ui.py
python scripts/test-selection.py
python scripts/test-implantacion.py
node scripts/test-atlas.mjs
python scripts/test-atlas-ui.py
python scripts/test-observatorio-ui.py
```

Antes de aprobar la publicación conviene que una persona ajena complete la prueba de lectura y contraste una oferta bancaria real. La versión de referencia previa es el commit f24a73a24b9c7431ad8c466a41e0b6d3af5a959d. Para revertir el portal hay que seleccionar en Vercel el despliegue de producción anterior comprobando el SHA y revertir en Git la integración correspondiente. No se modifica la base de datos.

## Panel territorial · edición del 20 de diciembre de 2026

El acceso **Atlas** abre [Álava industrial](https://arabalur.vercel.app/atlas.html) en castellano o en euskera. El enlace de cada vista conserva zona, indicador, año, comparación, capa y filtros. La página inicial conserva la búsqueda de inmuebles y sus enlaces directos. El panel usa los datos estáticos del corte. La oferta actualizada durante una sesión del visor puede diferir.

- [Territorio](https://arabalur.vercel.app/atlas.html?view=overview) muestra los 51 municipios de geoEuskadi agrupados por las siete cuadrillas del [BOTHA 125](https://www.araba.eus/BOTHA/Boletines/2025/125/2025_125_03138_C.pdf#page=2). Los terrenos comunales independientes no tienen indicador. La capa de valores ajusta la escala al ámbito mostrado. Los 16 indicadores conservan sus propios períodos. Las tarjetas muestran el último dato y su variación relativa frente al anterior. Se agregan población y energía por cuadrilla, sin promediar tasas municipales. Los GWh proceden de kWh/hab. por población divididos por un millón. Se utiliza Udalmap 161 en todo ArabaLur. Las sumas de municipios pueden diferir de la estimación provincial, hasta un 0,22 % en la serie industrial 2008–2024.
- [Polígonos](https://arabalur.vercel.app/atlas.html?view=parks) muestra 99 recintos de GeoAraba. Se excluye Las Cañas en Logroño y la envolvente del aeropuerto de Foronda que incluye el recinto logístico con los mismos datos de actividad. Júndiz tiene varios sectores. Los contornos se miden en EPSG 25830. La oferta se vincula por nombre exacto de recinto y código único del inmueble. Ocupación, empresas y plantilla son campos auxiliares sin año confirmado.
- [Establecimientos](https://arabalur.vercel.app/atlas.html?view=firms) usa una extracción separada de [OpenStreetMap](https://www.openstreetmap.org/copyright) bajo ODbL 1.0, disponible en [osm.json](https://arabalur.vercel.app/atlas/osm.json). Incluye nodos y puntos interiores de vías cerradas con nombre y etiqueta de actividad o edificio, dentro de un único polígono. Se deduplica por recinto y nombre normalizado y se omiten rótulos genéricos. Son referencias cartográficas y pueden incluir comercios, servicios o varias marcas del mismo grupo. El directorio es parcial. El inventario PRTR-España del MITECO conserva los códigos de complejos históricos y tres contaminantes al aire, en kg/año, de 2022 a 2024. Un dato ausente se deja vacío. No sumar puntos OSM y fichas PRTR.
- [Ramas](https://arabalur.vercel.app/atlas.html?view=firms&sub=sectors) recoge las tablas DIRAE de Eustat [5835](https://es.eustat.eus/elementos/tbl0005835_c.html) y [5834](https://es.eustat.eus/elementos/tbl0005834_c.html). El corte de enero de 2026 incluye industria, energía y saneamiento. Las 23 ramas suman 1.844 establecimientos y 40.012 empleos. Se descartó la tabla 5854 por discordancias con 5834 en los datos asociados a Barakaldo y Basauri, también presentes bajo Baños de Ebro y Barrundia. No se reasignan cifras por conjetura. El top 10 de ventas de 2025 es una selección de hechos de consulta pública de INFORMA y elEconomista. Se excluye de las descargas abiertas.
- [Generación](https://arabalur.vercel.app/atlas.html?view=power) diferencia 23 centrales seleccionadas, 729 fases y la producción provincial de MITECO. El filtro reproducible usa Euskadi y referencias 01/ de ELECTRA con alta y sin baja. Incluye fases compartidas y omite registros sin código provincial. El nombre del titular se omite de la tabla de fases. La potencia es neta registral. No se suma a la de la selección. Los años sin fecha de puesta en servicio se refieren al alta o al primer dato documentado. Solo se posicionan los puntos verificados.
- [Precios](https://arabalur.vercel.app/atlas.html?view=prices) toma el cierre interanual del cuarto trimestre de ECVI T3.1–3 del Gobierno Vasco para naves 2007–2025. El territorio incluye la capital. El dato de GILSA para suelo de Júndiz se ofrece por separado. [Horizonte](https://arabalur.vercel.app/atlas.html?view=future) distingue proyecciones demográficas de Eustat, escenarios hipotéticos del usuario, propuestas presupuestarias y actuaciones documentadas.

### Revisión del panel

Ejecutar en la raíz con Python 3.11+, curl, Shapely 2.1, pyproj, osmium, openpyxl, beautifulsoup4, lxml, pdftotext, Playwright, Chromium y Node 20+. El script de OSM lee el archivo de [Geofabrik](https://download.geofabrik.de/europe/spain/pais-vasco.html). La extracción utilizada corresponde al 19/12/2026 a las 21.20 UTC.

```sh
sh scripts/build-static.sh
cache=$(mktemp -d)
python scripts/balance.py "$cache" dist/geo/balance.json
python scripts/plants.py "$cache" dist/geo/plants.json
python scripts/atlas.py "$cache" "$(date -u +%F)"
curl -fsSL https://download.geofabrik.de/europe/spain/pais-vasco-latest.osm.pbf -o "$cache/basque.osm.pbf"
python scripts/atlas-osm.py "$cache/basque.osm.pbf" dist/atlas/osm.json
node scripts/test-atlas.mjs
python scripts/test-atlas-ui.py
```

Para el navegador de sistema usar la variable CHROMIUM. La publicación no descarga datos durante la compilación. Al cambiar de edición revisar los años y fechas fijos, los controles de cobertura y códigos de los scripts, la selección de centrales, la exclusión de rótulos OSM y las referencias editoriales de dist/atlas/context.mjs. Conservar las atribuciones. El manifiesto de dist/atlas/data.json guarda URL y SHA-256 de las entradas descargadas por el importador. El proceso de refresco es manual, independiente de las capturas mensuales de red.

## Qué resuelve

La entrada original de AAD integra el visor en un marco de altura fija junto a una introducción y separa la conectividad y la información de los parques en páginas independientes. El filtro configurado en la capa de oferta trabaja con tipo y superficie. En ArabaLur la unidad de trabajo es una decisión de implantación. El usuario puede delimitar la superficie y el radio, consultar la geometría, verificar las referencias con el comercializador y comparar cuatro ubicaciones.

La búsqueda por proximidad aplica primero los filtros, incluidas las superficies en m² declaradas por el vendedor. Ordena el resultado por distancia geodésica desde el centro del rectángulo de la geometría al punto de GeoAraba. No calcula rutas ni tiempos de conducción. Los destacados iniciales son una muestra editorial de usos y emplazamientos. La modalidad es una referencia del parque y del tipo de espacio. Las fichas sin datos no reciben precios ni disponibilidad inferidos.

## Inventario y contraste

El 13/12/2026 las capas GeoAraba del mapa 429fe47626e049e8b739b7bebdd6c40b aportan 147 registros con contorno y uno sin ubicación precisa. La referencia GILJ21M18 corresponde a los identificadores 106 y 115, iguales en geometría y atributos salvo el identificador de registro. Quedan 147 fichas únicas, 146 localizadas. La oficina con superficie cero queda pendiente de confirmación. METJU601 se presenta solo en lista. El tercer punto de interés tiene una latitud de 47,852 y se excluye. Mercedes-Benz y Michelin aparecen en dos capas y se muestran una vez. La capa genérica Empresas devolvió cero registros. Las Cañas y El Pradillo 3 aparecen enlazados desde la guía sin inventar referencias.

Los datos de oferta se comprueban al inicio y manualmente en Fuentes. Se valida el recuento individual de cada consulta. Ante errores de conexión, cambios de esquema o datos parciales se mantiene la última versión completa durante la sesión. La copia incluida, los cruces GIS y las ortofotos corresponden al corte documentado. Las nuevas geometrías deben reprocesarse para recibir miniaturas y cruces. Los guardados y la comparación se almacenan en el navegador. El botón de contacto abre el cliente de correo y no envía nada automáticamente.

## Mantenimiento

Ejecutar `python scripts/check.py` desde el proyecto. Verifica los conteos de la publicación, la concordancia de registros, las imágenes y las 33 parcelas de 5.000 m² o más en 5 km de la terminal de Júndiz.

Para preparar otro corte, usar una carpeta temporal vacía. Con Python 3.12 y las dependencias requests, numpy, Pillow, pyproj, shapely y mapbox-vector-tile, ejecutar desde esa carpeta los archivos del directorio scripts en este orden.

1. `download.py` obtiene las capas desde el mapa público, con recuentos de control. Comprobar el orden del mapa y los identificadores de las capas en cada actualización.
2. `imagery.py` obtiene ortofotos del PNOA, teselas de OpenFreeMap y relieve Terrain Tiles. Para un nuevo corte generar en una copia limpia de las carpetas de miniaturas y cartografía.
3. `relief.py` y `roads.py` producen el fondo regional y los rótulos.
4. `prepare.py` genera las capas, los identificadores catastrales y los cruces cartográficos antes de simplificar los contornos. Se usa una tolerancia del 0,1 % del área en las coordenadas geográficas de la capa. Las capas temáticas se recortan en torno a las ofertas para aligerar la descarga.
5. Revisar diferencias, datos comerciales, licencias, referencias, pruebas y fechas antes de sustituir la copia. Los contenidos externos enlazados pueden cambiar.

## Procedencia

- [AAD](https://www.aad.eus/buscar-espacios/) y [mapa de GeoAraba](https://geoaraba.maps.arcgis.com/home/item.html?id=429fe47626e049e8b739b7bebdd6c40b). Cartografía de Arabako Foru Aldundia / Diputación Foral de Álava. [GeoAraba](https://geo.araba.eus/es/) publica sus condiciones de atribución CC BY 4.0. Las fichas comerciales originales se enlazan.
- [geoEuskadi](https://www.geo.euskadi.eus/) aporta los servicios de URA 98, S91B 352 y U11 505. Los cruces son orientativos. No acreditan contaminación, ausencia de riesgo, edificabilidad ni compatibilidad urbanística.
- [IGN y PNOA](https://pnoa.ign.es/) para ortofotos y cartografía urbana. Base regional de [OpenFreeMap](https://openfreemap.org/), OpenMapTiles y © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) consultadas el 13/12/2026. Atribuciones originales en la guía.
- Datos comerciales de contraste de AAD, GILSA, CTV y Azpilur. El portal no es un servicio oficial de esas entidades. Enlaces a los documentos de sus respectivos proveedores; no se incluyen los archivos comerciales.

## Visitas y simulación

El control amarillo activa una selección puntual en el mapa. El clic abre Street View con la latitud y longitud en una nueva pestaña y conserva el punto como referencia. Las fichas y la comparación admiten también un enlace directo a Street View. La ruta agrupa paradas iguales y envía hasta cuatro destinos ordenados a Google Maps. El navegador solo solicita abrir Google cuando el usuario decide consultar la panorámica o la ruta. [Formato de direcciones y panorámicas](https://developers.google.com/maps/documentation/urls/get-started).

Para actualizar las referencias viarias después de preparar las capas, ejecutar `python scripts/visit.py /tmp/arl-tiles` con una carpeta vacía. Se usaron 28 teselas de OpenFreeMap de zoom 14, versión 20261122_124456_pt, datos © OpenStreetMap contributors (ODbL). El bloque views de dist/geo/visits.json contiene latitud, longitud, rumbo, nombres ES y EU y distancia al borde, derivado de esas vías. Se excluyen pistas, vías de servicio, autopistas y tramos marcados como restringidos. Se escoge un punto a 250 m o menos del centro interior usado en el cálculo y como máximo a 125 m de la superficie, favoreciendo calles locales. El rumbo apunta hacia la parcela. Para 135 ofertas se pudo calcular esta referencia orientativa. Otras 11 usan el centro del rectángulo de la geometría. La referencia sin localizar carece de enlaces de visita. No se presupone que la vía dé acceso, tenga imágenes o sea transitable para vehículos específicos.

El bloque neighbors estima la colindancia de parcelas del mismo polígono en ETRS89 / UTM 30N. El umbral es de 4 m de lindero, con tolerancia de 12 cm y un solape máximo de 0,5 m². Hay 56 parejas en 63 parcelas. Los cruces y puntos de calle se desactivan si cambia el contorno. Comprobar la agrupación de fincas con el ayuntamiento y la propiedad.

El simulador trabaja en coordenadas métricas locales, con escalas elipsoidales WGS84 en el centro de la extensión. El margen se añade por los cuatro lados del rectángulo. Se comprueba que el centro quede dentro del polígono y fuera de sus huecos, y se descarta cualquier arista que penetre en el interior del rectángulo ampliado. Se prueban orientaciones de lindes y una malla discreta de posiciones y ángulos. La búsqueda rápida puede omitir soluciones. La ocupación se calcula contra la superficie publicada. La altura solo interviene en la vista volumétrica, que es ilustrativa. El ensayo no resuelve condiciones urbanísticas, obstáculos, maniobra, topografía ni acometidas. El enlace compartido conserva las dimensiones, el centro local, el giro y la vista elegida. Depende de la geometría vigente.

Para comprobar enlaces, puntos, lindes, geometrías con huecos y varios proyectos, ejecutar `node scripts/test-visit.cjs /tmp/placements.json`. A continuación, `python scripts/check-fit.py /tmp/placements.json` contrasta las ubicaciones resultantes con PROJ y GEOS mediante una segunda transformación geodésica en UTM, con tolerancia de 1 cm para diferencias de proyección. El control de este corte dio 325 encajes en cinco escenarios, todos contenidos dentro del límite con dicha tolerancia.

## Mi proyecto · versión 3

Entrar en `/?study=1` para editar los requisitos y en `/?ref=GILJ21M12&study=1` para consultar un ejemplo. Añadir `&lang=eu` para euskera. Las necesidades, los precios particulares de suelo y las respuestas aportadas por el usuario se conservan en su navegador. La posición de nave, el portón y la cota elegidos en el estudio se usan durante la sesión. Guardar el PDF de la parcela y el CSV de resultados para conservar una copia del análisis. La consulta comercial prepara un correo para revisión.

La clasificación de implantación nueva trabaja con las 99 parcelas del corte. Las oficinas y los pabellones siguen en la búsqueda de inmuebles. El cálculo aparta los casos que incumplan los requisitos elegidos, los que no tengan encaje automático de la nave y las adjudicaciones detectadas. Ver los motivos en «Excluidas». Las cuatro alertas comerciales de Júndiz proceden del [anuncio municipal del 8 de mayo de 2026](https://blogs.vitoria-gasteiz.org/medios/2026/05/08/gilsa-adjudica-cuatro-parcelas-en-jundiz-para-el-desarrollo-de-proyectos-logisticos-por-un-importe-cercano-a-los-4-millones-de-euros/). Revisarlas con GILSA al renovar los datos. `kan.json` recoge límites específicos de ocupación y edificabilidad con enlaces a Azpilur. En los demás casos se debe recabar la ficha urbanística.

### Puntuación

Con prioridades equilibradas, la inversión supone 30 puntos, la proximidad 20, las redes 20, el terreno 15 y el giro 15. Los otros perfiles cambian los pesos en `decision.js`. La inversión se puntúa por el cociente entre el coste mínimo admisible y el de cada candidata. La distancia en línea recta puntúa linealmente hasta cero en el radio indicado o a 50 km por defecto. El terreno puntúa linealmente hasta cero a una pendiente del 10 %. La maniobra aporta todos sus puntos si el ensayo finaliza sin interferencias o si no se exige vehículo. Se desempata por cruces ambientales, coste, distancia y referencia. La puntuación depende del escenario y del conjunto de candidatas.

Cada suministro requerido aporta su fracción de puntos si la capacidad registrada por el usuario es suficiente, la mitad si se documenta la red en el polígono y cero con antecedentes, planes o incertidumbre. Una ausencia expresa o una capacidad insuficiente excluyen la parcela cuando se necesita el suministro. Se puede exigir documentación o bien confirmación individual para todas las redes requeridas. `utilities.json` contiene evidencias y enlaces por parque. `demand.json` contiene enlaces a las fuentes del gestor, sin copia de sus tablas de capacidad. La capacidad firme de esos puntos de red no determina la potencia que se puede contratar en la parcela. Verificar acometida, ampliaciones, plazos y costes con las suministradoras.

### Ensayos y límites

- La maniobra recorre una recta, un arco de 90 grados y una recta final con paso de hasta 45 cm. Se ensayan los contornos de furgón, rígido o conjunto articulado contra la parcela y la nave. El remolque integra la orientación con una distancia de 8 m entre enganche y eje. El lado de entrada propuesto es hipotético. Revisar la carretera, el vado, el gálibo, las pendientes locales, la salida, los obstáculos y la ficha técnica del vehículo.
- Para reproducir la capa de terreno, ejecutar `python scripts/terrain.py /tmp/elevations` con rasterio, shapely, pyproj, numpy y requests después de preparar las miniaturas. Se utiliza el [WCS de geoEuskadi](https://www.euskadi.eus/web01-a2ogaeko/es/contenidos/ds_geograficos/md_ideeu_wcs_cartografia/es_def/index.shtml), cobertura MDT más reciente de paso 1 m en EPSG:25830. La fecha de vuelo puede variar. Las alturas del ráster se almacenan en centímetros relativos a la media en enteros de 16 bits little endian, con -32768 fuera del recinto. La pendiente es la del plano de mínimos cuadrados. Los volúmenes suman diferencias de cota en celdas de 1 m² sobre la parcela completa. La discretización centimétrica no implica precisión topográfica. No se modelan taludes, esponjamiento, compactación, cimentación ni calidad del terreno.
- El coste sin IVA utiliza hipótesis editables de suelo, nave, exteriores, tierras, acometidas, honorarios y reserva. Los valores de ejemplo no constituyen una oferta. El precio medio de las ventas de GILSA en 2025 se presenta por separado y nunca se aplica automáticamente. Revisar maquinaria, licencias, financiación e impuestos por separado.

### Comprobaciones

Ejecutar `node scripts/test-study.cjs /tmp` para contrastar las 99 mallas con los volúmenes, el filtro de redes, las cuatro modalidades de vehículo, las condiciones de exclusión y los informes en castellano y euskera. El ejemplo de partida de 30 × 50 m con margen de 3 m da 78 candidatas y 44 cuando se exige además un giro de rígido de 10 m sin interferencias detectadas. Correspondencia con el corte local de diciembre de 2026. Si se renueva el inventario hay que revisar estos conteos y las evidencias antes de publicarlos.

## Red eléctrica y simulador de energía

- `/?red=1` abre la red cartográfica de Álava. Se conservan las capas BTA5, GeoAraba y OpenStreetMap, el terreno y los perfiles. Las distancias son orientativas, no son rutas ni puntos de concesión de acceso.
- `/?energia=1&mw=10` abre el simulador de demanda y autoconsumo. La potencia, los precios y costes son supuestos editables. La ubicación de un recinto cartografiado no determina la potencia disponible. Esta edición no distribuye los ficheros ni las tablas de i-DE. Consulta la [demanda](https://www.i-de.es/documents/d/guest/2026_12_03_r1-001_demanda-2-?download=true), la [generación](https://www.i-de.es/documents/d/guest/2026_12_03_r1-001_generacion) y las [capacidades de transporte de REE](https://www.ree.es/es/clientes/consumidor/acceso-conexion/conoce-la-capacidad-de-acceso) en origen.
- Datos y cálculos fotovoltaicos basados en [PVGIS](https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis_en), © Unión Europea, Centro Común de Investigación (JRC). Cartografía BTA5 y relieve: Eusko Jaurlaritza / Gobierno Vasco (CC BY 4.0); GeoAraba: Arabako Foru Aldundia / Diputación Foral de Álava (CC BY 4.0); ortofotos: PNOA Máxima Actualidad © IGN, CC BY 4.0; elementos de OpenStreetMap: © sus colaboradores, ODbL 1.0, ver [licencia y atribución](https://www.openstreetmap.org/copyright). Cada conjunto derivado conserva la licencia de origen. Los documentos comerciales se consultan en sus fuentes, no se distribuyen en este repositorio.

## Desarrollo y despliegue

Sitio estático. Para probarlo en local: `sh scripts/build-static.sh && python -m http.server 8000 --directory dist`. El comando comprueba y extrae los datos cartográficos de `data/arabalur-data.*`. Vercel ejecuta el mismo paso sin descargar dependencias y sirve `dist`.

## ArabaLur 6 · Fábrica y red eléctrica

Rutas de acceso en castellano y euskera (añadir `&lang=eu`).

- `/?industria=optimizar` analiza el proyecto. `&caso=lotes` carga el ejemplo de 1 MW, 2.080 horas equivalentes y 40 kW de carga base. Mantiene los filtros geográficos, ambientales, de maniobra y de verificación del proyecto en el navegador.
- `/?industria=balance` muestra electricidad facturada en municipios y comarcas, generación neta y bruta provincial y curvas estimadas.
- `/?industria=centrales&q=Ekian` abre el ejemplo de producción horaria modelada con la energía anual de EVE.
- `/?industria=planes` permite buscar actuaciones por localidad, fase, tecnología e hito. Las referencias del [inventario de actuaciones](RED-2030.md) conservan la fecha de cada fuente.

### Cómo se elige una implantación

El proceso sintético conserva el objetivo de producción mediante una intensidad energética constante. La energía es la potencia de proceso multiplicada por sus horas equivalentes, más la carga auxiliar de 8.760 horas. Se admiten turnos capaces de absorber ese volumen. El largo de nave se ajusta con la parte variable de la línea, probando tres largos distintos cuando existen. Un CSV de 8.760 valores en kW sustituye al calendario, conserva el perfil y se procesa en la pestaña. Un turno real puede requerir perfiles, personal o inversiones distintas.

La simulación recorre una rejilla discreta de turnos, geometrías, coberturas solares, baterías y formas de uso. Se comprueba el encaje geométrico y se aplican los filtros del proyecto. Las parcelas marcadas como no urbanizadas quedan pendientes hasta que se indique su coste por m². La inversión incluye suelo, edificación, tierras, exteriores, honorarios, reserva, urbanización indicada, maquinaria indicada, línea, fotovoltaica y batería. Se omite la partida genérica de acometidas para evitar duplicidades. Los costes de equipos y de refuerzo se comparan solo si todas las alternativas disponen del importe correspondiente. El límite de inversión usa todos los importes conocidos.

La batería comienza vacía, con capacidad útil del 90 %, potencia de 0,5 C y rendimiento de ciclo repartido por igual entre carga y descarga. Las estrategias usan excedentes solares, compra en valle o recorte de picos. Se distingue la electricidad comprada de la solar almacenada. Se propone un contrato a partir de la demanda horaria máxima de red y el margen elegido. La comprobación de acceso usa el pico bruto con ese margen. Validar perfiles cuarto-horarios, condiciones por periodo y respuesta del gestor antes de contratar.

Se prioriza una respuesta suficiente registrada por el usuario y se minimiza el coste actualizado de las opciones estudiadas. La reposición se paga al inicio del año 11 y los importes anuales, a fin de año. El escenario repite un año tipo en euros constantes sin inflación, degradación, impuestos, financiación ni valor residual. Los precios son hipótesis. El comparador permite comprobar la diferencia frente a otra ubicación y su sensibilidad a gastos pendientes.

### Procedencia y reproducción de datos

La serie de Udalmap corresponde a electricidad facturada por Iberdrola, estimada multiplicando los datos por habitante por la población. La facturación industrial utiliza directamente Udalmap 161. Las series 160 y 161 pueden no sumar la 159. Las cifras provinciales de generación proceden del MITECO. Las curvas provinciales son aproximaciones que conservan las magnitudes anuales y usan las distribuciones mensuales de Euskadi de REData. El reparto intramensual de eólica, solar, hidráulica y demanda usa perfiles de España de [Energy-Charts.info, Fraunhofer ISE](https://api.energy-charts.info/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Se han completado huecos puntuales con la semana contigua, agregado intervalos de 15 minutos y normalizado los pesos. La cogeneración se reparte de forma uniforme dentro de cada mes y los combustibles por año. La curva de consumo solo se ofrece en 2023 y 2024. Estas series no miden flujos de un nudo concreto.

Los archivos de las centrales enlazan las fuentes del registro y los datos históricos disponibles. Se conserva la capa geográfica aproximada por separado con sus identificadores y la atribución © OpenStreetMap contributors, ODbL 1.0. El modelo horario de Ekian está ajustado a las cifras de EVE para 2021–23. Los expedientes de red se mantienen mediante revisión documental.

```sh
python scripts/balance.py /tmp/grid6-cache dist/geo/balance.json
python scripts/generation.py /tmp/grid6-cache dist/geo/generation.json
python scripts/profiles.py /tmp/grid6-cache dist/geo/profiles.json
python scripts/hourly.py /tmp/grid6-cache dist/geo
python scripts/plants.py /tmp/generation-cache dist/geo/plants.json
python scripts/generation-locations.py /tmp/euskadi.osm.pbf dist/geo/generation-locations.json
python scripts/ekian.py /tmp/generation-cache dist/geo
node scripts/test-factory.cjs /tmp
```

Verificar los cortes de origen y los parámetros de las series antes de regenerarlas. Las pruebas sin conexión cubren la igualdad de producción entre turnos, límites y balances de batería, condiciones de acceso, pagos descontados, conservación de totales horarios, cobertura y dos informes de ensayo.

## Capacidad, inventario y radar en Red eléctrica

Abre **Red eléctrica** en `/?red=1`. El panel lateral cambia entre Red, Capacidad, Inventario y Radar sin perder la posición, el zoom ni la base cartográfica. En móvil, pulsa **Lista y filtros** o **Panel eléctrico** para ver el panel. El menú **Capas** permite pasar de los recintos a la capacidad de la CNMC directamente desde el mapa. En Capacidad puedes superponer centrales, elegir trazados de BTA5, GeoAraba u OSM y colorear los municipios por indicador y año. **Ver en mapa** centra el elemento de una ficha.

Los enlaces antiguos a `/observatorio.html` se redirigen al visor principal y conservan la consulta. Consulta la [cobertura, las reglas de cálculo y el proceso de actualización](OBSERVATORIO.md).

- `/?red=1&uso=demand` muestra las filas de demanda. Selecciona la tensión, el margen y si quieres excluir reservas. CSV descarga las filas del filtro aplicado.
- `/?red=1&vista=index&q=Jundiz` busca en los registros de red, las centrales, las actuaciones y la oferta industrial. Cada ficha tiene enlace y versión imprimible.
- `/?red=1&id=plot-GILJ21M12` calcula la distancia desde el centro del rectángulo de la parcela a las posiciones de distribución publicadas por la CNMC. La pestaña Red mide desde el límite a los recintos cartográficos.
- `/?red=1&id=ekienea` reúne hitos del expediente. `/?red=1&vista=radar` permite filtrar los eventos por origen o por fichas seguidas en el navegador.
- `/?red=1&vista=sources` enlaza los datos originales de cada corte de la CNMC y sus huellas SHA-256. Añade `&lang=eu` a cualquier consulta para la interfaz en euskera.
## Selección industrial · 18 de diciembre de 2026

- `/?vista=parques` agrupa los resultados filtrados por polígono. Las barras representan recuentos de inmuebles, con escala común. La parcela mayor es una ficha individual.
- Escribe `parcelas júndiz ≥ 5.000 m²` o `lursailak gehienez 0,5 ha`. Una superficie sin operador indica un mínimo. Los números sin unidad se buscan como texto. Pulsa / para buscar e Intro para abrir una única coincidencia.
- `/?encaje=1&w=30&l=50&m=3&grow=50` prueba una nave de 30 × 50 m con un 50 % más de superficie y 3 m de margen por lado. Solo se estudian parcelas. Se mantienen los filtros de la búsqueda salvo que se marque la opción de ignorarlos. La preselección es independiente de los requisitos avanzados de Mi proyecto. Las dimensiones iniciales y los precios de suelo y construcción parten de ese proyecto.
- El escenario de crecimiento permite recalcular centro y giro. La prueba adicional de cada tarjeta conserva la posición y el ángulo y aumenta ambas dimensiones en proporción a la raíz cuadrada del factor de superficie. No certifica el cumplimiento urbanístico. El modelo de costes y sus exclusiones se explican en Criterios. Se apartan las referencias de suelo no urbanizado. El CSV conserva los motivos de descarte.
- La vista de detalle intenta mostrar el recorte local georreferenciado de PNOA detrás de la cartografía cuando falla el servicio IGN. Solo cubre el entorno inmediato y tiene resolución limitada.
- El enlace de comparación contiene las referencias elegidas y el idioma. Abre esa selección en la sesión sin escribir en el almacenamiento local hasta la siguiente edición. No transmite ofertas, notas ni valores de proyecto.
- La CNMC aporta un contexto de demanda independiente del recinto usado para calcular la línea. Se toma la última edición disponible en `dist/observatorio/history.json` y la estación de distribución más cercana al centro del rectángulo de la parcela. La cifra es el máximo publicado, sin sumar registros ni asignarlos al inmueble. Una marca 0* o de reserva corresponde a al menos un registro. La ausencia de información deja la potencia en blanco en CSV y se identifica aparte. Se conserva el cero cuando la fuente lo publica. Consultar [metodología y actualización](OBSERVATORIO.md).
- `/?industria=optimizar&caso=lotes` incorpora una sensibilidad del coste total actualizado a 20 años. Se multiplican los precios horarios por 0,75, 1, 1,25 y 1,50. Como la relación punta/valle se conserva, se reutiliza el despacho de cada opción y se comparan las configuraciones calculadas con la misma clasificación de confirmación de potencia. Se mantienen el coste fijo, la reposición, el descuento y los demás supuestos. El CSV añade los escenarios por alternativa.

Tras construir el sitio, ejecutar `python scripts/test-selection.py` y `python scripts/test-observatorio-ui.py` con Playwright. La variable CHROMIUM permite indicar la ruta al navegador. Las pruebas bloquean las peticiones externas para comprobar el inventario empaquetado y la cobertura local. Ejecutar también `node scripts/test-energy.cjs` y `node scripts/test-factory.cjs`.

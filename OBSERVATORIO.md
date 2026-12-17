# Observatorio eléctrico de Álava

ArabaLur reúne información pública para estudiar ubicaciones y seguir cambios. El observatorio está integrado en **Red eléctrica**. El mapa de `dist/map.js` mantiene la posición, la base y los controles en todo el recorrido. `dist/grid.js` gestiona los trazados compartidos y carga los módulos de capacidad, inventario y radar cuando se necesitan. No exige cuentas, credenciales ni un servidor de aplicación. Los archivos mensuales de Git conservan el histórico y las consultas se ejecutan en el navegador.

## Cómo interpretar las cifras

La primera captura se obtuvo el 16/12/2026. La [CNMC](https://www.cnmc.es/es/node/419407) identifica el período como noviembre de 2026. El mes corresponde al indicador Capacidad_Periodo que publican sus mapas. No se asigna a estas cifras la fecha de los PDF de diciembre de i-DE. El repositorio conserva las respuestas provinciales de las capas de la CNMC y enlaza los documentos del distribuidor en origen.

| Conjunto | Cobertura inicial | Uso y límites |
| --- | --- | --- |
| [Demanda CNMC](https://experience.arcgis.com/experience/c7dc433cb2e44d53a908a8a467523f5a) | 65 filas de distribución, todas con 0 MW disponibles | La ocupada y la admitida sin evaluar se muestran por separado. |
| [Generación CNMC](https://experience.arcgis.com/experience/0dac803d644f41519fdd11da11ef10ae) | 63 filas, 14 con margen positivo en 5 subestaciones | Al exigir reserva igual a cero quedan 7 filas positivas en ST ALI y STR OLARIZU. Una cifra positiva no garantiza acceso. |
| Transporte | Las dos consultas provinciales devolvieron cero filas | No hay un valor de MW que comunicar. [REE](https://www.ree.es/es/clientes/consumidor/acceso-conexion/conoce-la-capacidad-de-acceso) anunció la reanudación prevista para el 27/01/2027 tras el cambio de planificación. Confirmar en origen. |
| Udalmap | 51 municipios y el total de Álava. Seis comarcas para consumo | Electricidad facturada por Iberdrola en 2008–2024. GWh estimados. [Potencia fotovoltaica](https://opendata.euskadi.eus/webopd00-dataset/es/contenidos/estadistica/udalmap_indicador_96/es_def/adjuntos/indicator.shtml) en kW por 10.000 habitantes, 2005–2024. |
| Generación | 16 centrales seleccionadas de ELECTRA y generación provincial de MITECO 2022–2025 | La energía anual, la potencia de una fase y el margen de acceso son magnitudes distintas. Las instalaciones compartidas se identifican en su ficha. |
| Actuaciones | 24 antecedentes de RED-2030 y cinco casos adicionales con repercusión en Álava | 29 fichas incluyen obras, variantes, planificación, solicitudes desestimadas y evacuación de plantas exteriores. La fase corresponde al último documento incorporado. |
| Cartografía | 69 recintos, 35 trazados BTA5 de alta y muy alta tensión, 931 BTA5 de media, 303 OSM y 2.638 GeoAraba | Distintas capas pueden representar los mismos activos. Los 69 recintos y las 24 subestaciones de la CNMC no son conjuntos equivalentes. |
| Oferta industrial | 147 fichas del corte local de 13/12/2026, 146 con ubicación | Distancia geodésica aproximada sobre una esfera entre el centro de la caja de la geometría y la posición CNMC. La proximidad y las coincidencias de topónimo no demuestran servicio o evacuación. |

Al activar el sombreado municipal en Capacidad, el color del municipio expresa el indicador anual seleccionado y los símbolos muestran el margen mensual de distribución. El semáforo es un cálculo de ArabaLur con el máximo de las filas visibles. Rojo indica 0 MW, ámbar un valor positivo hasta 20 MW y verde más de 20 MW. Una raya indica falta de datos o un máximo indeterminado. El borde oscuro señala una reserva en alguna fila que alcanza el máximo. Los indicadores superiores describen el corte completo. La lista y el CSV respetan los filtros. Nunca se suman los márgenes de los puntos.

Las fichas conservan los campos de reserva, nudo 0* y limitación por Scc tal como aparecen en las capas. La ficha de transporte separa criterios de demanda, MPE, MGES y almacenamiento cuando existan datos. Las coordenadas X e Y figuran en las unidades de origen y el servicio devuelve la posición geográfica con outSR 4326.

### Qué constituye un cambio

Los OBJECTID identifican filas dentro de una edición y capa. El sistema agrupa por red, gestor, nombre y municipio. Cada uso se compara por separado, conservando todas las repeticiones por tensión. La comparación ignora cambios de orden, geometría e identificadores efímeros. Detecta altas, ausencias y cambios en los campos eléctricos, aunque el máximo siga igual. Un cambio de nombre o municipio puede originar un alta y una ausencia que requieren revisión. Los accesos de demanda y generación no se emparejan como si fuesen 128 conexiones físicas únicas.

El primer corte constituye la línea base. Los gráficos de capacidad y el detalle antes/después aparecen desde el segundo corte comparable. El botón Seguir guarda identificadores localmente. El filtro En seguimiento del inventario y el radar funciona en ese navegador. No se envían correos ni avisos externos.

## Actualización reproducible

Ejecutar desde la raíz con Python 3.11 o posterior, curl, Node 20 o posterior y los programas del despliegue estático.

```sh
sh scripts/build-static.sh
python3 scripts/observatorio.py --check
python3 scripts/observatorio.py
python3 scripts/ree.py
python3 scripts/boe.py
sh scripts/build-static.sh
python3 scripts/observatorio.py --check
python3 scripts/test-ingestion.py
node scripts/test-observatorio.mjs
python3 -m http.server 8000 --directory dist
```

- **CNMC.** El importador descubre el índice de capa, verifica campos y período, contrasta el recuento en servidor y conserva los bytes de las consultas en `data/cnmc/AAAA-MM`. El manifiesto registra las URL, las fechas de edición y las huellas SHA-256. El archivo publicado `dist/observatorio/history.json` se reconstruye a partir de los cortes archivados. El despliegue copia los originales en `dist/observatorio/archive`. Los datos repetidos no crean eventos. Una corrección dentro del mismo mes, una fecha atrasada, una capa sin refrescar o una pérdida de cobertura superior al 10 % detienen el proceso. Revisar la incidencia antes de publicar. Las capas de distribución deben conservar al menos 50 filas por uso en este ámbito.
- **REE.** El proceso compara los enlaces de documentos de las dos páginas de capacidad y la de solicitudes. Un enlace nuevo aparece en el radar. Una sustitución del contenido bajo la misma URL no se detecta. Los márgenes normalizados de transporte proceden del mapa integrado de la CNMC cuando tenga registros. El script no extrae automáticamente los nuevos formatos XLSX de REE.
- **BOE.** La [API de sumarios](https://www.boe.es/datosabiertos/api/boe/sumario/20260820) alimenta una búsqueda por título. Se guardan los identificadores, las fechas, los títulos coincidentes, los recuentos y las huellas del sumario. El primer barrido incluyó 300 sumarios del 01/01/2026 al 16/12/2026 y encontró nueve coincidencias. Se omiten domingos y respuestas 404. La ausencia de coincidencias no excluye expedientes. Para reproducir el periodo usar `python3 scripts/boe.py --since 2026-01-01 --until 2026-12-16 --cache /tmp/boe` en una copia sin el índice generado. Los hitos se revisan manualmente y se vinculan mediante el identificador de documento en `projects.json` o `plans.json`. Un anuncio de ocupación y una puesta en servicio tienen significados distintos.
- **Territorio.** Ejecutar `python3 scripts/territorio.py /tmp/territorio` con una carpeta vacía y pyshp, Shapely 2.1 o superior y pyproj. Se agrupan las geometrías de geoEuskadi por código EUSTAT y se simplifican los bordes comunes en EPSG 25830 antes de transformar a WGS84. Las áreas comunales sin indicador municipal quedan fuera. Los polígonos son orientativos. Se mantienen los créditos de [geoEuskadi](https://www.geo.euskadi.eus/) y [GeoAraba](https://geo.araba.eus/es/) bajo CC BY 4.0, y los de OpenStreetMap y demás fuentes del visor indicados en README.
- **Prueba de interfaz.** Con Playwright para Python y Chromium, ejecutar `python3 scripts/test-observatorio-ui.py`. Se puede indicar el ejecutable mediante la variable CHROMIUM. La prueba levanta un servidor local temporal y bloquea las peticiones externas. Comprueba la rueda, los botones, el gesto de dos dedos en Chromium y la continuidad de la misma instancia del mapa entre paneles. La resolución de las teselas de detalle depende de los servicios del IGN.

El flujo de GitHub Actions se programa los miércoles a las 14.25 UTC una vez incorporado a main. También admite lanzamiento manual en main. Si hay cambios prepara una rama de datos y solicita revisión. El repositorio debe permitir a GitHub Actions crear solicitudes de incorporación. Si se restringe esa opción, revisar la rama de datos creada por el flujo. Publicar solo después de comprobar el resultado y resolver posibles solapamientos con actualizaciones anteriores.

## Cobertura pendiente

El radar de BOPV y BOTHA es documental y manual. Quedan por incorporar la serie agregada de autoconsumo, datos postales de Datadis, recarga, PTS, ayudas, indicadores de calidad y verificación satelital de obras. Las tablas de proyectos y centrales siguen siendo selecciones. La plataforma no determina la potencia contratable en una parcela.

# GFIT 3D · Cierre técnico de M5.3

Gabriel González aprobó visualmente el 27 de diciembre de 2026 los arquetipos femeninos de la V1 y aceptó la conclusión del diagnóstico de memoria. Se conserva el candidato auditado sobre la base 4bf81e5b032ed3364bcaae5eb942db160dbcdb7a, árbol 3a3f1a58375e6c01b95edace176a46c6eb69afc6, en gfit-3d-body-v1.

## Contrato del visor

| Arquetipo femenino | Grasa interna | Musculatura interna |
|---|---:|---:|
| Delgado | 0,18 | 0,32 |
| Atlético | 0,28 | 0,82 |
| Robusto | 0,82 | 0,52 |

Son puntos de partida visuales sin interpretación clínica ni antropométrica exacta. Los tres preservan los hombros actuales. Las dos tablas son independientes. La masculina conserva sus valores de M4. Se mantiene el valor interno completo al cambiar de modelo o editar otro parámetro. El entero visible en un slider no permite recuperar necesariamente el valor interno. En Delgado, músculo sigue en 0,32 aunque se muestre 27.

La ayuda femenina en modelo-3d.js y un comentario de modelo-3d-morphs.js aún describen la revisión como pendiente. Son textos históricos del candidato conservado byte por byte. Este documento registra la decisión posterior del propietario.

Una escena, una cámara, un renderer y un OrbitControls comparten la vista. El inicio es Hombre neutral. Se carga cada GLB bajo demanda, se comparte la petición pendiente y solo se muestra la última selección válida. Cada sexo conserva grasa, músculo y hombros durante la sesión. El reintento tras un fallo de carga es local. La validación SHA-256 en ejecución requiere Web Crypto disponible. Los diez morphs por cuerpo incluyen ocho globales y dos de hombros. No volver a multiplicar las amplitudes femeninas incorporadas al GLB. El neutral es 50/50/50. Restablecer cuerpo solo afecta al activo y conserva la cámara. Restablecer vista conserva ambos cuerpos.

## Evidencias y alcance

- Work ejecutó en Chromium 153 con SwiftShader y WebKit 27.2 las matrices de 126 estados y 18 combinaciones de arquetipos por motor, con 20 retornos por sexo. En Chromium comprobó 100 alternancias, 20 selecciones rápidas, respuesta tardía, corrupción, timeout y recuperación WebGL inducida. El retorno de pestaña se simuló. La integridad de los GLB permite conservar como referencia la validación geométrica previa, incluidos 4V y los 14 contactos heredados.
- La auditoría independiente comunicada por el propietario verificó CRC y los 79 hashes del paquete de implementación, sintaxis JavaScript, la prueba de caché y el contraste matemático de 252 estados registrados. Las matrices de navegador se atribuyen a Work.
- En este cierre se comprobaron los dos ZIP e inventarios, las 18 rutas, la sintaxis JS y Python, la caché, los hashes de los seis GLB y los cambios Git. En Chromium 143 se repitieron selector, teclado, 320 px, fallos 404 de ambos modelos, reintentos, respuesta tardía, estado y cámara. Un recorrido focal adicional aplicó los tres presets femeninos con hombros 75, comprobó los dos resets, el retorno a ambos estados y diez morphs por modelo. Véase cierre.txt. No se repitieron matrices extensas ni perfiles de memoria.

## Memoria

**Fuga de memoria no demostrada. Riesgo suficientemente acotado para continuar con pruebas físicas supervisadas.** No se aplicó una corrección de memoria. En tres ejecuciones independientes por condición, tras recolección de basura, las medianas de aumento a 1.000 cambios fueron 569,47 KiB sin QA y 569,82 KiB con QA. Durante el mismo intervalo, el reposo con dos cuerpos cargados acumuló 0,56 KiB y con solo Hombre 17,16 KiB.

En otra sesión sin QA los primeros 1.000 cambios añadieron 569,55 KiB y los 2.000 siguientes 18,46 KiB. En ocho instantáneas de dos procesos separados, la categoría de código y metadatos de V8 creció 552.924 bytes con alternancia frente a 168 en reposo. Su magnitud equivale al 94,8 % del aumento medido en el heap activo. Las contabilidades difieren y no prueban causalidad exacta. Las dos promesas y entradas de caché conservaron su identidad. No se observó acumulación progresiva de modelos, listeners ni recursos Three.js. Algunas métricas nativas de Performance aún crecían. La desaceleración no garantiza estabilidad indefinida.

Quedan pendientes sesiones prolongadas, memoria móvil, GPU física, suspensión real y recuperación en Safari y Android. Reabrir el diagnóstico ante recargas, degradación persistente o acumulación reproducible de objetos del visor. M5.4 no ha comenzado.

## Reproducción y trazabilidad

Desde la raíz, ejecutar `sha256sum -c docs/m5-3/SHA256SUMS`. El inventario cubre las 18 rutas aprobadas, los seis GLB y los documentos y evidencias del cierre, salvo el inventario mismo. resultados.json conserva resultados seleccionados y referencias SHA-256 a los informes originales. memoria.csv contiene las series originales con saltos de línea LF.

Usar una copia aislada de confianza, Node 24, Playwright 1.65.1, pngjs 7, Chromium y WebKit instalados, Python 3, Pillow y DejaVu Sans. Definir NODE_PATH externo y OUT absoluto fuera del repositorio. Los guiones usan localhost y Chromium sin sandbox en laboratorio. Para las pruebas rápidas ejecutar `node tools/check-m53-cache.mjs` y `node tools/check-m53-browser.cjs`. Para repetir las matrices, ejecutar `node tools/check-m53-matrix.cjs chromium` y cambiar el argumento a webkit para el segundo motor. Los guiones mobile y views admiten la misma selección. El guion tab acepta ambos motores en una llamada. faults, performance, stability y heap usan Chromium. El compositor m53-sheets.py usa las capturas de views.

La regresión histórica check-m53-regression.py exige el HEAD base. En una copia separada de esa base, superponer únicamente las 18 rutas del candidato recuperado antes de ejecutarla. No revertir la rama de trabajo. Los paquetes íntegros conservados por el propietario contienen las imágenes, pruebas y procedimientos completos. La reproducción del perfil está en REPRODUCCION.md del diagnóstico.

| Paquete conservado fuera de Git | SHA-256 |
|---|---|
| GFIT-M53-REVISION-FINAL.zip | 52acf4ce632f343ee1301191331eaf25f1324b7613810d98aee6a4769c9b8572 |
| GFIT-M53-MEMORIA-DIAGNOSTICO.zip | 58938d73649de33ed7f00c26ca6f832a9d8cf717d18987c01d7864f9d6677c49 |

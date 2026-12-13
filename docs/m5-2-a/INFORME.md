# GFIT 3D · M5.2-A | Cierre técnico 4V

13 de diciembre de 2026 · gabrielfitness/gabriel-fitness-landing · gfit-3d-body-v1 · base 3c11079c6a26617622b65a9caa5e53c2b383d8b9

El propietario autorizó cerrar M5.2-A tras la revisión independiente de la integración. El alcance termina en los morphs globales femeninos. Se mantienen ocho morphs globales y el rango visual 0–100 con valores internos 0,1–0,9. La grasa representa visualmente el parámetro de peso de MakeHuman y carece de calibración clínica.

## Identidad y procedencia

| Referencia | SHA-256 |
|---|---|
| M5.1 | 3f72e26e049afb984ff84baf6f0d510f177bc1eb4e43a12940bb6345d62e6fd2 |
| Paramétrico sin ajuste, reproducible con --uncorrected | de5df04dbd59b76666eb9fcc2589e5f016f5bdc8129960d9d7bd330e73723a6b |
| 4V integrado, segunda generación y candidato auditado | 0df0a040cd4876f3bbb9da2c218d61aeaa7ab1e2441924ba1138bc20a87c6818 |
| Manifiesto integrado | a046735f56e0b1bbd105b3685f74aac4cfb8bc7dd9b70647752bb4eab0e0cad5 |

El manifiesto identifica nueve targets CC0-1.0 de makehumancommunity/makehuman, revisión a8bc2d54ff0ac92e78ff71431b1023eda42bf482. Se verificaron sus hashes y avisos de licencia durante la generación. El generador empaqueta primero la salida histórica y exige su SHA-256. A continuación aplica gfitCorrection en memoria sobre los datos Float32 y exige el hash aprobado antes de escribir. La opción --uncorrected recuperó exactamente el GLB y el manifiesto históricos. No se usa el GLB experimental como entrada.

## Problema y ajuste

Al combinar peso y musculatura bajos, muscle_min__weight_min pliega la superficie entre dedos I–II y II–III. En historico/contactos.json constan 48 incidencias en 17 estados. Se reconfirmaron los 48 cruces indicados con las fuentes sin ajuste en Float64. Se reutilizó la lista histórica de pares para esta comprobación dirigida.

| Pie | Pares GFIT, numerados desde cero |
|---|---|
| Derecho | 10828/12041, 10828/12043, 11982/11985 |
| Izquierdo | 24275/25494, 24275/25496, 25437/25438 |

La influencia en 0/0 vale (1 − 2 × 0,1)² = 0,64. El incremento unitario en metros es el desplazamiento efectivo en mm dividido por 0,64 y por 1000.

| IDs MakeHuman | Eje | mm en 0/0 | mm unitarios | mm evaluados en 0/0 |
|---|---|---:|---:|---:|
| 5794 y 12391 | Z | −0,070 | −0,109375 | −0,069990754 |
| 5996 | X | +0,060 | +0,093750 | +0,060006976 |
| 12593 | X | −0,060 | −0,093750 | −0,060006976 |

Los 24 triángulos incidentes afectan a 28 normales. Se promedian las caras adyacentes ponderadas por área en la forma a peso unitario a partir de las posiciones empaquetadas. Se escribe solo el vecindario afectado, relativo a las normales base. El cambio se desvanece con la influencia original. Los inputs CC0 se conservan intactos.

## Auditoría previa comunicada por el propietario

El segundo chat confirmó el ZIP del ensayo, reproducción exacta, cuatro componentes y 28 normales cambiadas, base y siete morphs intactos, 1.584 muestras con 370 pares, cero pares nuevos, los 14 heredados y margen neto estimado de 0,00910389 mm. Esta auditoría corresponde al candidato anterior. En la revisión posterior del paquete integrado, el segundo chat verificó los 88 archivos, reprodujo los dos GLB y el barrido local, y confirmó el neutral, los 14 contactos y la identidad con el candidato. En esa última revisión independiente se consultaron los informes de 121 estados, navegador y Khronos sin repetir esas tres pruebas.

## Verificaciones ejecutadas sobre la integración

- Dos generaciones en directorios separados desde las nueve fuentes dieron GLB y manifiestos idénticos. La comparación de 19 accesores de 4v/diferencias.json verificó 17 intactos, incluidos tres buffers de M5.1 y 14 de los otros siete morphs. Los únicos cambios están en los accesores 3 y 4. Se recuperó el original byte a byte revirtiéndolos. Sin cambios de índices, mapa de IDs, nodos, materiales ni JSON interno. 13.380 vértices y 26.756 triángulos.
- geometria.json registra 121 estados completos, paso 10. BVH sobre posiciones redondeadas a Float32 después de cada suma y pares sin vértices compartidos. Cero pares nuevos y cero colapsos. Área mínima 0,047969 mm². Normales antes de normalizar entre 0,862548 y 1,000001. Cada lista added está vacía. Los 14 heredados están presentes en los 121 estados. No se afirma que la malla esté libre de contactos.
- 4v/heredados.csv distingue todos los pares. En 0/0, 0/10 y 10/0 pasan de 8, 12 y 12 a 14. Los pares 11980:11984 y 25435:25439 reaparecen en los tres casos. 11023:11986, 11980:11986, 24472:25441 y 25435:25441 reaparecen solo en 0/0. Ocho pares no cambian su historial.
- 4v/barrido.csv y margen.json repiten las 1.584 muestras entre 0 y 0,64, con refuerzo junto a 0,11724, 0,38763 y 0,44030. En 370 pares locales se conservaron los 14 heredados sin nuevos cruces. Los otros siete targets tienen desplazamiento nulo en esos vértices. Separación proyectada mínima muestreada 0,01040267 mm en Float32 y 0,01041025 mm en Float64. En cada uno de 64 tramos se fijó un eje por par no heredado y se acotó la separación por los extremos lineales. Cota 0,00913404 mm menos reserva de redondeo de 0,00003015 mm, margen neto estimado 0,00910389 mm. Es una cota local para la aritmética evaluada.
- 4v/superficie.json registra simetría exacta del ajuste, área local mínima de 0,39993 mm² y desviación máxima respecto al neutral inferior a 90° en toda la matriz. En 0/0 la cara 10829 gira 50,35° respecto al original y su desviación del neutral baja de 40,56° a 9,91°. El ángulo máximo entre normales de aristas locales aumenta de 159,91° a 161,58° en ese estado. Cambio de normal de vértice hasta 1,8411°. En 4v/luz.json, 98 caras × 231 puntos por estado, cambio interpolado hasta 3,7841° y diferencia difusa máxima 0,06148. Ninguna muestra con normal nula. Revisar el pliegue con luz móvil.
- 50/50 idéntico a M5.1. Seis recorridos de continuidad de 101 valores con pendiente diferenciada a ambos lados del centro. Avance máximo 1,2444 mm por punto. La prueba de Three.js con GLTFLoader confirmó independencia, 121 resultados distintos e idénticos en ambos órdenes, tolerancia 1e-12 para recuperar controles. Khronos 2.0.0-dev.3.10 sin errores ni advertencias.
- Se renderizaron de nuevo 18 vistas en Chromium con SwiftShader. Todas coincidieron byte por byte con las anteriores, incluido el neutral con cero píxeles distintos respecto a M5.1. Los ejes individuales dejan el peso de 4V a cero. Se conservaron las tres láminas generales previas. Las cuatro comparaciones de pies se renderizaron otra vez desde el integrado y el original histórico y coinciden con las del ensayo.
- Regresión masculina ejecutada en esta sesión. M1 conserva los buffers base. M2 pasó 121 combinaciones y M4 pasó 54. Chromium local comprobó presets M3, sliders, hombros, restablecimiento, navegación, gestos emulados, recuperación de errores, menú y calculadora. Sin errores de página, fallos HTTP ni peticiones externas del visor. Los verificadores de referencia tienen fechas fijas en sus JSON. Los resultados de 4v/regresion se generaron de nuevo el 13 de diciembre. Se redirigieron los informes y se restauraron desde HEAD nueve capturas masculinas escritas por el verificador, con git diff vacío después. Ningún GLB masculino se modificó.

## Cierre y reproducción

En el cierre Work volvió a ejecutar la generación de ambas variantes, las comparaciones de accesores, la matriz completa, el orden de controles, Khronos, el barrido, la orientación y el análisis de luz. Los renders y la regresión masculina del apartado anterior corresponden a la integración. Se cotejaron las evidencias y los binarios protegidos en el cierre.

El paquete auditado GFIT-M52A-INTEGRACION-4V.zip tiene SHA-256 73a422bfdf59d5a6b13f702861bce8ee59cdb3fc5a02853ede43303b5794eedd. El manifiesto histórico tiene SHA-256 c093fa30387aaf6e053e6b5c152460ee6f5617d9c551be479aeb89e2583c1328. Para evitar duplicar el binario histórico, generar primero esa referencia en una copia de trabajo nueva. Los dos JSON de historico conservan las mediciones y cruces previos. Las capturas individuales de capturas.json se regeneran con render-female-global.cjs. Se incluyen las láminas comparativas.

Desde la raíz de una copia desechable, usar Python 3.12, NumPy 2.3.5, Matplotlib 3.10.8, Pillow, Node 24, three 0.180.0, three-mesh-bvh 0.9.18, gltf-validator 2.0.0-dev.3.10 y, para render, Playwright 1.65.1 con Chromium y pngjs 7.0.0. Usar Python sin optimización. Los generadores rechazan sobrescrituras. Por defecto descargan las nueve fuentes fijadas o aceptan --source con la raíz local que contiene makehuman/data. Los verificadores escriben informes en la copia.

```sh
python tools/build-female-morphs.py --output-dir replica
cmp replica/body-female-parametric.glb models/body-female-parametric.glb
python tools/build-female-morphs.py --uncorrected --output-dir docs/m5-2-a/historico
node tools/verify-female-global.cjs
node tools/verify-female-order.cjs
node tools/render-female-global.cjs
cd docs/m5-2-a/4v
python ../../../tools/qa4v/ajuste.py ../../../replica/body-female-parametric.glb
python ../../../tools/qa4v/local.py
python ../../../tools/qa4v/superficie.py
python ../../../tools/qa4v/luz.py
python ../../../tools/qa4v/vistas.py
```

Para contrastar las incidencias previas desde la raíz, ejecutar python tools/check-female-contacts.py RUTA_FUENTES con los nueve targets locales. El cálculo usa las fuentes sin 4V. Al comparar CSV considerar equivalentes los finales de línea LF y CRLF.

## Límites

El barrido continuo local no cubre todas las posibles deformaciones del cuerpo completo. Falta la evaluación en GPU móvil real y con iluminación móvil. La prueba anterior de Safari en iPhone corresponde a M4 masculino. Android físico sigue pendiente. No se implementaron hombros femeninos, selector ni interfaz femenina. No se ejecutó la matriz de etapas posteriores.

# M5.2-B · Cierre de hombros femeninos

**Aprobación del propietario.** Gabriel González aprobó visualmente la combinación A/B de reducción 0,75 y aumento 0,875 en escala 0–100 con neutral 50. La base es el commit 88230d756e667f6047d8e053d102618a5a428910 de gfit-3d-body-v1. Se mantiene el ajuste GFIT 4V del pie en los IDs 5794, 5996, 12391 y 12593 y sus 28 normales.

**Alcance de Work.** Work generó y ensayó el modelo, incluidas las pruebas conjuntas de geometría, independencia, continuidad, Khronos y navegador. Los datos de qa y las siete láminas de fig proceden de la entrega auditada. En el cierre se repitieron la generación, la matriz, los órdenes, la continuidad, el barrido de pies y Khronos. Se contrastaron las capturas y las regresiones previas por sus archivos y hashes.

**Auditoría independiente comunicada por el propietario.** El segundo chat verificó el ZIP, reprodujo el GLB y el manifiesto, comprobó M5.1 y M5.2-A, los 10 morphs y los 23 accesores. Reprodujo las métricas geométricas de 237 estados y el barrido local con los 14 contactos heredados y cero pares nuevos. Evaluó favorablemente las siete láminas. Revisó los informes de los 1.422 órdenes, las 2.525 muestras y Khronos sin repetir esos tres ensayos completos.

**Límites.** Quedan pendientes iluminación y sombreado en GPU móvil real, memoria y fluidez en Safari de iPhone y pruebas físicas en Android/Chrome. El ensayo en escritorio no cubre diferencias entre controladores gráficos. M5.2-D y M5.3 requieren autorización posterior. Este cierre no integra el selector ni sustituye el modelo de la interfaz.

## Identidad de los modelos

| Archivo | SHA-256 |
|---|---|
| body-female.glb | 3f72e26e049afb984ff84baf6f0d510f177bc1eb4e43a12940bb6345d62e6fd2 |
| body-female-parametric.glb | 0df0a040cd4876f3bbb9da2c218d61aeaa7ab1e2441924ba1138bc20a87c6818 |
| body-female-shoulders.glb | 0eefd8659f42aabd7b6dd5fde2a01efb9d3987a155a3ec2dc998cb532e8a3621 |

Las generaciones desde el paquete y desde el árbol local produjeron el mismo GLB de 3.700.096 bytes y el mismo manifiesto. Se recuperaron los prototipos y sus 174 capturas. Los dos accesores de reducción coinciden con A y los dos de aumento con B. Se conservan literalmente los 19 accesores de M5.2-A y su bloque binario, incluidos los ocho morphs globales y 4V. Se contrastaron los tres accesores base con M5.1. Total de 13.380 vértices, 26.756 triángulos, 23 accesores y 10 morphs.

## Generación y límites espaciales

Cuatro targets MakeHuman CC0 de la revisión a8bc2d54ff0ac92e78ff71431b1023eda42bf482. Rutas, hashes y listas de IDs en el manifiesto. Se convierten decímetros a metros por ID original. Se aplica una sola vez el factor 0,75 a reducción y 0,875 a aumento. Las normales relativas derivan de las caras incidentes ponderadas por área sobre la anatomía femenina en cada extremo. Se restringen a los vértices de esas caras.

| Sentido | Posiciones por lado | Normales totales | Máximo del delta |
|---|---:|---:|---:|
| Reducción | 50 | 162 | 10,6674 mm |
| Aumento | 163 | 442 | 14,2300 mm |

Simetría bilateral comprobada. Los dos targets aportan cero a posiciones y normales bajo 0,25 m y en la región 4V. La igualdad binaria de los accesores globales garantiza que se mantienen las cuatro posiciones y 28 normales. Los pesos de hombros son max(0,1−H/50) y max(0,H/50−1) para H entre 0 y 100. G y M indican grasa y musculatura en escala visual.

## Validaciones ejecutadas

| Bloque | G y M, producto cartesiano | H | Estados |
|---|---|---|---:|
| A | 0 a 100 cada 10 | 50 | 121 |
| B | 0, 20, 50, 80, 100 | 0, 25, 75, 100 | 100 |
| C | 0, 100 | 1, 49, 51, 99 | 16 |

Los 237 estados distintos presentaron posiciones y normales finitas. Se compararon triángulos sin vértices compartidos mediante BVH. Cero pares nuevos y cero perdidos. Cada uno de los 14 contactos de referencia aparece 237 veces. Identidades individuales en qa/geometry.json y pares de cada estado en qa/states-*.json. No se detectaron colapsos con umbral 0,000001 mm² ni caras giradas 90° o más respecto al neutral. Área mínima global 0,047969 mm² y local 19,05655 mm². Giro máximo global 78,861°. Longitud mínima de normal antes de normalizar 0,86255. Los resultados se limitan a la malla y muestras ensayadas.

El barrido local volvió a comprobar 1.584 muestras de 370 pares en tres variantes de precisión. Los deltas nulos permiten reutilizar el mismo barrido para cualquier H. Cero pares nuevos. Mínimo muestreado de separación proyectada 0,01040267 mm. Cota inferior neta estimada 0,0091038999 mm tras descontar el redondeo en 64 intervalos. Coincidencia con la referencia 4V. Véanse qa/barrido.csv y qa/margen.json. La cota pertenece al barrido local y no garantiza separación universal.

Se comprobaron 1.422 órdenes de aplicación con el controlador existente y Three.js. Pesos independientes e igualdad final en posiciones y normales. Con H 50 se recupera M5.2-A exactamente en los 121 estados. Los tres controles centrados recuperan M5.1. La diferencia máxima de posiciones entre getVertexPosition y el cálculo con redondeo Float32 por suma fue 0,000207 mm. Khronos registró cero errores, advertencias, avisos informativos y sugerencias.

En 25 combinaciones globales se recorrieron 2.525 muestras de H y otras 1.025 entre 48 y 52. También se comprobó el entorno inmediato del centro y se hicieron 100 ciclos rápidos. Paso máximo 0,284689 mm, giro de normal por paso hasta 0,27771° y 0,02705° en el barrido fino. El paso por 50 es continuo. Cambia la pendiente porque se desactiva una forma y se activa otra con distinto soporte. La diferencia máxima entre incrementos a ambos lados fue 0,226681 mm por punto frente a 0,000124 mm fuera del centro. Pico RSS de Node en continuidad 75,7 MiB, incluido el proceso. No mide memoria de GPU ni de teléfono.

## Revisión visual y regresión

Chromium con SwiftShader cargó el GLB mediante Three.js en un ensayo aislado. Se guardaron 98 tomas, incluidas tres referencias de M5.2-A. Las tres vistas neutrales tuvieron cero diferencias de píxeles. Parámetros en qa/cameras.json y tools/render.cjs. Las siete láminas en fig reúnen la progresión, el detalle, las cuatro esquinas globales, el neutral y los riesgos con tres luces.

El aumento redondea el borde lateral del deltoides. La reducción aplana el contorno superior, especialmente en los estados magros. En las láminas revisadas se mantiene visible el pliegue axilar sin cortes evidentes. En orientación, comparar T2614 con G0 M80 H0 (25,00°) y T7123 con G0 M100 H100 (20,62°) frente a H50 del mismo cuerpo. El mayor desvío local entre normales interpoladas y recalculadas se observó en V3846 con G80 M100 H0 (5,90°) y V1678 con G100 M0 H100 (7,31°). La luz lateral destaca la transición hacia el brazo. No se aplicó suavizado adicional. La valoración estética queda en manos del propietario.

Regresión masculina ejecutada sobre copia aislada del commit de referencia. Se comprobaron las bases M1, 121 estados M2, presets y restablecimiento M3, 54 estados M4 y pruebas de navegador, incluida emulación táctil. Se conservaron los tres GLB masculinos. Los informes milestone-* mantienen los campos de fecha definidos por los scripts originales. ref.json, ref4v.json y refMargin.json son referencias históricas. Los informes masculinos y las referencias originales permanecen en el paquete de revisión. El ensayo aislado lee las referencias directamente de M5.2-A. Sin pruebas físicas de la nueva versión ni integración de la interfaz M5.3.

## Reproducción desde la raíz del repositorio

Con Python 3.12 y NumPy 2.3.5, ejecutar en un directorio de salida nuevo. El generador comprueba los hashes de origen y rechaza sobrescribir un GLB existente.

```bash
salida=$(mktemp -d)
python tools/build-female-shoulders.py "$salida"
cmp "$salida/body-female-shoulders.glb" models/body-female-shoulders.glb
cmp "$salida/body-female-shoulders.source.json" models/body-female-shoulders.source.json
```

Para repetir las pruebas usar Bash, Node 24 y los módulos indicados abajo. El script imprime el directorio temporal que conserva los resultados. El barrido detallado se genera en qa/barrido.csv. La referencia de M5.2-A ya está en docs/m5-2-a. La fecha de Khronos y la memoria del proceso pueden variar.

```bash
deps=$(mktemp -d)
npm install --prefix "$deps" three@0.180.0 three-mesh-bvh@0.9.18 gltf-validator@2.0.0-dev.3.10 playwright@1.65.1 pngjs@7.0.0
export NODE_PATH="$deps/node_modules"
bash docs/m5-2-b/repetir.sh
```

Para incluir capturas en un entorno aislado, establecer RENDER=1 y CHROMIUM_EXECUTABLE con la ruta de Chromium antes de ejecutar el script. Se usaron Chromium 153, SwiftShader, Pillow y DejaVu Sans. La configuración de renderizado desactiva el sandbox de Chromium y se debe usar únicamente con los recursos locales verificados en un entorno desechable. Las tomas originales y los CSV completos se conservan fuera de Git en GFIT-M52B-REVISION-FINAL.zip, SHA-256 6b0dfd23350365072004d73afc07f919a368f37452fb02d891fac43446e98ff2.

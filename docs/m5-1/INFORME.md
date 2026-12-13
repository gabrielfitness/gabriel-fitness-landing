# GFIT · M5.1 · Neutral femenino aprobado

20 de noviembre de 2026. Base documental publicada `7bf684e1ff92f7c6a9a41a66a514f64369bf0e2a`. Gabriel González aprobó las proporciones del neutral femenino y confirmó el resultado satisfactorio de la auditoría técnica independiente. M5.2 requiere autorización expresa.

## Procedencia y conversión

MakeHuman Team, CC0 1.0 Universal. Revisión `a8bc2d54ff0ac92e78ff71431b1023eda42bf482`. Se conservaron las caras del grupo body, la postura de origen, la triangulación y el orden estable de IDs de M1. Conversión de decímetros a metros, apoyo en el suelo, normales suaves y material mate. Las tres formas femeninas adultas contribuyen a partes iguales. El recurso oficial de peso y musculatura medios contiene solo la cabecera y aporta cero desplazamientos. Los datos de forma se incorporan directamente a la malla.

| Insumo | Peso | SHA-256 |
| --- | --- | --- |
| base.obj | Base | `8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c` |
| african-female-young.target | 1/3 | `92d61eeb3c164b421fd5a7c3537ee45e7e1a51de4d49bf312e19c3df2be1d8fc` |
| asian-female-young.target | 1/3 | `095fe79694fa19e1fe98d93009ec116199bd524e081c640351a10eccf2cca1eb` |
| caucasian-female-young.target | 1/3 | `118379f6e8ba9266247fdb8788a20e1df40a239f97ced0b9905bcbcc74f6e820` |
| universal-female-young-averagemuscle-averageweight.target | 1 | `4ba5396ddabda448ece15650a566fbebfbb10239256ccb201e8f883429e12249` |

Las URL individuales y el mapa de vértices están en `models/body-female.source.json`. Licencia en `models/licenses/MAKEHUMAN-CC0.md`. Para reproducir, usar `python3 tools/build-body.py --female --source /ruta/al/checkout-fijado`.

## Resultados originales de ChatGPT Work (20 de noviembre de 2026)

- GLB de 482.716 bytes, SHA-256 `3f72e26e049afb984ff84baf6f0d510f177bc1eb4e43a12940bb6345d62e6fd2`. Manifiesto SHA-256 `f563b647d62588d4637297897e45a696297eb5aa9c08918a5fc2c6330273bc04`. Dos ejecuciones produjeron archivos idénticos.
- 13.380 vértices y 26.756 triángulos. Índices e IDs idénticos a M1. Altura de la malla 1,58979 m. Cero morphs. Posiciones idénticas al redondeo a float32 de una lectura independiente de la fuente compuesta. Normales unitarias con tolerancia 1e-6. Diferencia vectorial máxima frente a normales recalculadas por Three.js de 0,00007466.
- Cero triángulos colapsados. Área mínima 4,80 × 10⁻⁸ m². La comparación BVH de triángulos sin vértices comunes identificó 14 pares en contacto en ambos pies (siete por lado, centros entre 11 y 16 mm del suelo). Los mismos pares están en la composición fuente en doble precisión. Cero pares nuevos al exportar. Los IDs y centros están en `geometria.json`. La comprobación corresponde a esta postura fija.
- Khronos glTF Validator registró cero errores y advertencias. Los SHA-256 de los GLB masculinos M1, M2 y M4 coincidieron antes y después. La ejecución del generador por defecto en un directorio aislado reprodujo byte a byte el GLB y manifiesto masculinos M1.
- Imágenes obtenidas de los GLB mediante Three.js local. Cámara de perspectiva de 36°, encuadre según el neutral masculino M4 a 680 × 980, misma distancia, altura, material, luces y suelo. Vistas a 0°, 90° y 180°. Ambos cuerpos aparecen a la misma escala. La lámina masculina/femenina compara los neutrales de frente.
- La medición física en teléfonos y las pruebas de deformación están fuera de esta evaluación del neutral.

## Cierre y trazabilidad

- **Auditoría independiente.** Gabriel comunicó el dictamen satisfactorio sobre `GFIT-M5.1-REVISION-TECNICA.zip` (SHA-256 `6d1ff438f6c61a4c007c2288a8f661f0f4a49792afeb2763a7b9a8f547eeecab`). El dictamen recibido no desglosa las pruebas reproducidas por el segundo chat.
- **Verificaciones de cierre en Work.** Antes de actualizar este informe se compararon con el ZIP el informe original, el GLB, el manifiesto, el generador y el reporte geométrico. Los cinco insumos del ZIP coinciden con sus hashes. Se verificaron los recuentos, la ausencia de morphs, el mapa de IDs y los índices frente a M1. Los GLB masculinos M1, M2 y M4 coinciden byte por byte con la versión aprobada. La copia del generador usada en la regresión masculina original coincide con la actual y sus salidas archivadas coinciden con M1.
- **Alcance de la evidencia.** La doble generación, el análisis de contactos, las normales, las capturas y Khronos corresponden a las pruebas originales. El [reporte de geometría](geometria.json) carece de hash interno del GLB. Su correspondencia se contrastó con los recuentos, límites espaciales y archivos del paquete. Las pruebas físicas de este neutral y su comportamiento bajo deformación quedan pendientes.
- **Reproducción.** En una copia aislada con Python 3, ejecutar desde la raíz `python3 tools/build-body.py --female --source /ruta/al/checkout-fijado` con MakeHuman en la revisión indicada. Al omitir `--source`, el generador descarga los cinco insumos fijados. Comparar los SHA-256 de ambos archivos generados con los valores anteriores. La ejecución predeterminada sin `--female` conserva las rutas masculinas de M1.

## Evidencia visual aprobada

[Frente](femenino-frente.png) · [Perfil](femenino-perfil.png) · [Espalda](femenino-espalda.png)

![Tres vistas del neutral femenino](tres-vistas.png)

![Comparación con el neutral masculino de M4 a la misma escala](comparacion.png)

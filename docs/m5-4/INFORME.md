# GFIT 3D · M5.4 — Validación física en Safari

**Resultado satisfactorio en el iPhone 17 Pro Max evaluado.** Gabriel González, propietario y evaluador, comunicó nueve pruebas aprobadas, una sin observar y cero incidencias físicas. El objetivo fue comprobar el uso conjunto de Hombre y Mujer de [M5.3](../m5-3/INFORME.md) en hardware real. La conclusión se limita a este dispositivo y navegador.

## Versión evaluada

| Referencia | Identificación |
|---|---|
| Repositorio y rama | `gabrielfitness/gabriel-fitness-landing` · `gfit-3d-body-v1` |
| Commit del visor | `8921ff21e9bd7c46b9ecd721073292384ed47969` |
| Árbol Git | `300ca4c130a04c5fed36f98b9dd031d19e843852` |
| Entorno | Sitio privado GFIT 3D de validación M5.4, versión 1, autenticación exclusiva del propietario |
| Commit interno del sitio | `67b1d6d3ecc1fbc4ffc34ed9575d656f36b3b2e1` |
| Equipo y navegador | iPhone 17 Pro Max con Safari. Sin versiones comunicadas de iOS ni de Safari |
| Fecha del expediente | 27 de diciembre de 2026. Las fechas exactas de las sesiones no constan |

El expediente vincula los 13 recursos del sitio a sus originales mediante `Recursos-M54A.json`. El [inventario de M5.3](../m5-3/SHA256SUMS) identifica los seis GLB, incluidos los dos modelos con hombros. Para verificar sus 29 entradas, usar una copia limpia del commit evaluado. El inventario incluye la versión histórica de [PROJECT_CONTEXT.md](../../PROJECT_CONTEXT.md), que cambia al documentar M5.4.

## Matriz de observaciones del propietario

Los valores intermedios de las pruebas 02 y 06 son aproximaciones visuales. Las ternas siguen el orden grasa, musculatura y hombros.

| Nº | Prueba | Resultado | Evidencia física comunicada |
|---|---|---|---|
| 01 | Inicio y selector | APROBADA | Acceso correcto con la cuenta propietaria. Hombre y Mujer se vieron completos. El regreso a Hombre funcionó. |
| 02 | Seis arquetipos | APROBADA | Se aprobaron las seis bases. Hombros permaneció aproximadamente en 75. Las transiciones fueron fluidas y no se observaron deformaciones. |
| 03 | Controles independientes | APROBADA | En ambos cuerpos se probaron grasa y musculatura en 0/50/100 y hombros en 0/25/50/75/100. Se comunicaron tres combinaciones adicionales por cuerpo. Los controles respondieron de forma continua e independiente. |
| 04 | Anatomía femenina | APROBADA | Se revisaron el neutral, las tres bases y los cuatro extremos de grasa y musculatura con hombros en 50. Las 24 vistas mostraron anatomía natural y transiciones continuas, sin anomalías visibles. |
| 05 | Navegación táctil | APROBADA | En ambos cuerpos funcionaron el giro de 360° con un dedo, el pellizco, las tres vistas y los botones de giro y zoom. El desplazamiento exterior y el cambio de vertical a horizontal y de vuelta fueron correctos. |
| 06 | Conservación por sexo | APROBADA | Diez alternancias y un cambio durante la transición. Hombre ≈13/77/11 y Mujer ≈81/22/94. Al regresar coincidieron la apariencia y los tres ajustes de cada cuerpo, sin interferencias, saltos ni bloqueos. Son aproximaciones visuales en orden grasa, músculo y hombros. |
| 07 | Restablecimientos | APROBADA | En ambos modelos, Restablecer cuerpo devolvió los controles a 50/50/50 y conservó orientación, zoom y ajustes del otro sexo. Restablecer vista recuperó el frente y mantuvo las personalizaciones. |
| 08 | Estabilidad y rendimiento | APROBADA | El ensayo 08 cubrió el volumen y el 08-B cubrió la duración. El propietario aceptó ambos criterios en dos sesiones separadas. No se atribuyen las 60 alternancias a la sesión de 10–15 minutos. |
| 09 | Suspensión de Safari | APROBADA | En ambos regresos se conservaron los tres ajustes de cada cuerpo, la orientación y el zoom. El modelo permaneció visible y la rotación funcionó sin recarga completa. |
| 10 | Recuperación ante fallos naturales | NO OBSERVADO | No ocurrió ningún fallo natural. No se activó el reintento y no se pudo evaluar la conservación del estado durante un error. El mecanismo no se califica como aprobado ni fallido. |

## Estabilidad y criterios de aceptación

| Sesión | Criterio | Observaciones |
|---|---|---|
| 08 | Volumen de 60 alternancias Hombre/Mujer, en tres bloques de 20, en menos de diez minutos | Respuesta táctil correcta. Sin pérdida progresiva de fluidez, bloqueos, pantallas negras, parpadeos, recargas, pérdida de ajustes ni calor excesivo percibido. La duración quedó pendiente. |
| 08-B | Observación complementaria de 10–15 minutos | Fluidez y ajustes conservados. Sin bloqueos, pantallas negras, recargas ni calentamiento excesivo percibido. No se comunicó el número de alternancias. |

El propietario aceptó el cumplimiento de ambos criterios en sesiones distintas. El complemento completa la prueba 08 y se cuenta una sola vez. Las pruebas 01–09 cubren los criterios funcionales, visuales, de estabilidad y de reanudación sin incidencias reportadas. La prueba 10 depende de que se produzca un fallo natural. Su ausencia permite aceptar el uso observado y deja abierta la recuperación ante errores.

## Trazabilidad y revisión independiente

El propietario confirmó que el segundo chat completó la auditoría documental del expediente. Se conserva el balance comunicado. La revisión contrasta evidencias y no constituye una segunda ejecución física. El acta original describe la revisión como pendiente porque se preparó antes de esa auditoría.

| Evidencia externa | SHA-256 |
|---|---|
| `GFIT-M54-CIERRE-DOCUMENTAL.zip` | `53811f42d7e3294ccda7fb31b49f8c3ae1d7d14997f183b15c8e5c0edf37c28b` |
| `Matriz.csv` | `f78ebd2089ca96a02974bfcfddf48ed91445c79bdc5770ca5be03513991e95e9` |
| `Estabilidad-08.csv` | `fe96153c9bf456bbcbd2bd1ad55fec359715f9094310e4758cd2c2d4c4946334` |
| `GFIT-M54-Cierre-iPhone.pdf` dentro del ZIP | `1998bed96c1194670a0b14343f3887eb46201f50aa672aa34753bc1a9058e967` |

Durante la preparación se verificaron el SHA-256 externo, el CRC de los 12 archivos y las 11 entradas de `SHA256SUMS`. El PDF suelto de Biblioteca difiere en bytes del incluido en el ZIP. Las tres páginas coinciden en texto y renderizado. Para la comprobación binaria se usa el ZIP original. Tras extraerlo, ejecutar `python3 verificar.py /ruta/a/copia-git` desde su carpeta con el commit evaluado disponible. Contrastar la matriz, el registro de estabilidad y las 24 vistas descritas en `Anatomia-04.csv`.

## Límites y autorizaciones

- Android físico queda pendiente de una ejecución separada en Chrome. No se certifica compatibilidad multiplataforma.
- No se midieron FPS, temperatura, RAM ni consumo de GPU. La fluidez percibida no garantiza estabilidad en sesiones prolongadas o bajo presión de memoria.
- Reanudar Safari sin recarga no demuestra recuperación tras pérdida de contexto WebGL. Si surge un fallo natural, registrar reintento y estado de ambos cuerpos.
- El aviso provisional de los arquetipos femeninos ya estaba desactualizado en M5.3. Es una cuestión editorial previa, separada del balance físico. Su corrección requiere otra autorización.
- Solo se autorizó preparar la documentación. El commit y la publicación requieren revisión independiente de esta propuesta y aprobación expresa posterior. El siguiente milestone sigue sin autorización.

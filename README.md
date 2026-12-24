# Recrea · Seguridad laboral

**[Crear un reporte](https://analista-lb.github.io/recrea/?nuevo=1)** · [Ver el ejemplo del depósito](https://analista-lb.github.io/recrea/?ejemplo=deposito)

Creá una alerta de seguridad con el relato de un incidente laboral, la simulación narrada en español y medidas preventivas editables. En un teléfono, la página inicial abre el formulario vacío.

También podés [abrir el ejemplo de choque de autoelevador](https://analista-lb.github.io/recrea/?ejemplo=autoelevador). Recrea reconoce Clark, Clarke y montacargas. En **Ajustar escena** elegí el sentido de marcha, la carga y contra qué chocó. Si no se especifica el objeto, se muestra un obstáculo ilustrativo.

## Cómo crear la alerta desde el teléfono

1. Escribí la tarea, lo que ocurrió y las consecuencias. Omití nombres y datos sensibles. La planilla incluye la descripción original. Podés completar área, clasificación, fecha y hora.
2. En **Acciones**, revisá las sugerencias. Podés modificarlas, desmarcarlas o agregar las propias. En **Guion** podés corregir cada escena.
3. Si querés ver la recreación antes de exportar, tocá **Ver simulación**. En **Narración** podés cambiar el ritmo y el volumen o usar grabaciones propias.
4. Tocá **Crear reporte**, elegí el formato y confirmá. Mantené la pantalla visible hasta que aparezca la descarga. En los equipos compatibles también podés tocar **Compartir** y elegir el destino.
5. Si querés editarlo más adelante, descargá también el proyecto con **Guardar** y cargalo con **Abrir**.

### Formatos

- **Planilla en video** muestra la ficha completa mientras avanza la simulación narrada. Es la opción predeterminada para compartir. Girá el teléfono para verla en horizontal.
- **Planilla interactiva** guarda todos los campos y el video con controles dentro de un archivo HTML. Abrilo en un navegador. La versión impresa muestra un fotograma en lugar del reproductor.
- **Solo simulación** conserva el video de las escenas y la narración sin el marco de la alerta.

Recrea selecciona una de 14 ilustraciones animadas a partir del relato. Las sugerencias se basan en reglas y guías de referencia que se pueden consultar en **Acciones → Ver fuentes**. Validá las medidas con Seguridad e Higiene antes de difundir el video. Revisá la fidelidad de la escena y preservá la privacidad de las personas involucradas.

## Navegador y privacidad

Usá un navegador actualizado con soporte de video y audio. Se intenta exportar en MP4 y, si el equipo no admite ese formato, en WebM.

La primera narración de un texto nuevo descarga los componentes de Piper y la voz Claude en español de México, unos 93 MB sin comprimir. El navegador puede conservarlos en caché. El ejemplo incluye su narración lista para reproducir.

GitHub Pages sirve los archivos públicos de la aplicación. El análisis, la narración y la exportación se realizan en el dispositivo. Recrea no sube el relato, las fotos, las grabaciones ni el video al repositorio. No hay guardado automático de proyectos. Los archivos que descargues pueden contener información sensible. Evitá publicar casos reales en este repositorio o en sus incidencias.

## Implementación

El sitio es estático. Se sirve desde la raíz de la rama `main` con rutas relativas. Para desarrollo, usá un servidor HTTP en localhost. La voz se ejecuta en un Web Worker con ONNX Runtime Web y Piper Phonemize. El service worker conserva recursos públicos de la aplicación. Al modificar esos archivos, actualizá la versión de la caché en `sw.js`.

[Créditos, licencias y código fuente de las dependencias](https://analista-lb.github.io/recrea/licenses/index.html)


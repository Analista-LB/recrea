# Recrea · Seguridad laboral

**[Abrir Recrea en el navegador](https://analista-lb.github.io/recrea/)**

Creá un video ilustrativo sobre un incidente laboral. Recrea combina animaciones, subtítulos, una voz en español y medidas preventivas que podés revisar y editar. Para empezar, reproducí el ejemplo ficticio del depósito o elegí **Nuevo**.

También podés [abrir el ejemplo de choque de autoelevador](https://analista-lb.github.io/recrea/?ejemplo=autoelevador). Recrea reconoce Clark, Clarke y montacargas. En **Ajustar escena** elegí el sentido de marcha, la carga y contra qué chocó. Si no se especifica el objeto, se muestra un obstáculo ilustrativo.

## Cómo generar un video

1. Escribí la tarea, lo que ocurrió y las consecuencias. Omití nombres y datos sensibles.
2. En **Acciones**, revisá las sugerencias. Podés modificarlas, desmarcarlas o agregar las propias. En **Guion** podés corregir cada escena.
3. Elegí **Generar video** para ver y escuchar la recreación. En **Narración** podés cambiar el ritmo y el volumen o usar grabaciones propias.
4. Usá **Exportar video** para descargar el resultado en HD. Si querés volver a editarlo, descargá también el archivo con **Guardar proyecto** y cargalo más adelante con **Abrir**.

Recrea selecciona una de 14 ilustraciones animadas a partir del relato. Las sugerencias se basan en reglas y guías de referencia que se pueden consultar en **Acciones → Ver fuentes**. Validá las medidas con Seguridad e Higiene antes de difundir el video. Revisá la fidelidad de la escena y preservá la privacidad de las personas involucradas.

## Navegador y privacidad

Se recomienda Chrome o Edge actualizado en una computadora. El video se exporta en MP4 cuando el navegador dispone de los códecs necesarios. En otros equipos se intenta WebM.

La primera narración de un texto nuevo descarga los componentes de Piper y la voz Claude en español de México, unos 93 MB sin comprimir. El navegador puede conservarlos en caché. El ejemplo incluye su narración lista para reproducir.

GitHub Pages sirve los archivos públicos de la aplicación. El análisis, la narración y la exportación se realizan en el dispositivo. Recrea no sube el relato, las fotos, las grabaciones ni el video al repositorio. No hay guardado automático de proyectos. Los archivos que descargues pueden contener información sensible. Evitá publicar casos reales en este repositorio o en sus incidencias.

## Implementación

El sitio es estático. Se sirve desde la raíz de la rama `main` con rutas relativas. Para desarrollo, usá un servidor HTTP en localhost. La voz se ejecuta en un Web Worker con ONNX Runtime Web y Piper Phonemize. El service worker conserva recursos públicos de la aplicación. Al modificar esos archivos, actualizá la versión de la caché en `sw.js`.

[Créditos, licencias y código fuente de las dependencias](https://analista-lb.github.io/recrea/licenses/index.html)


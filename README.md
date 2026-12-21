# Portafolio y CV de Nick Alva

Portafolio estático en español hecho con HTML, JavaScript y Tailwind CSS. Las fichas describen una selección de repositorios públicos de [NickAlejo1997](https://github.com/NickAlejo1997). El contenido y la foto se sirven desde archivos locales.

## Abrir el portafolio

Para cargar las dos galerías y el visor PDF, ejecuta este comando desde `portfolio-cv` y abre [el portafolio local](http://127.0.0.1:8000/). El proyecto ya incluye `output.css` compilado y los archivos de PDF.js.

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Si abres `index.html` con doble clic, selecciona el JSON correspondiente en cada sección. En este modo, el modal utiliza el lector PDF del navegador debido a las restricciones de acceso a archivos locales. En un servidor web o en GitHub Pages, ambas listas se cargan automáticamente.

## Agregar y ordenar credenciales

| Sección | Lista editable | Imágenes | Documentos |
| --- | --- | --- | --- |
| Cisco Networking Academy | [certificados.json](certificados.json) | [assets/certificados/](assets/certificados/) | [certificados/](certificados/) |
| Claude Academy | [insignias.json](insignias.json) | [assets/insignias/](assets/insignias/) | [pdf/](pdf/) |

1. Guarda la imagen y el PDF en las carpetas de la sección correspondiente. Para las insignias usa un PNG cuadrado con fondo transparente. Para los certificados puedes reutilizar una de las ilustraciones o agregar una imagen en proporción 10:7.
2. Copia un objeto dentro del JSON y cambia los campos. Usa rutas relativas a `index.html` con barras `/` y respeta las mayúsculas de los archivos.
3. Coloca el objeto en la posición deseada y separa los objetos con comas. Deja el último sin coma final. Guarda y recarga la página. Para actualizar el sitio publicado, sube el JSON, la imagen y el PDF al repositorio.

El portafolio muestra primero los certificados y luego las insignias. Cada galería sigue el orden de su JSON, de izquierda a derecha y de arriba abajo. Para reordenar las credenciales, mueve los objetos en la lista correspondiente. No hace falta recompilar Tailwind.

### Ejemplo de certificado

```json
{
  "nombre": "Network Defense",
  "tipo": "Curso",
  "idioma": "en",
  "imagen": "assets/certificados/defensa-de-red.svg",
  "pdf": "certificados/Network_Defense.pdf"
}
```

En certificados, `tipo` indica si es un curso o un módulo. El campo opcional `idioma` permite indicar cómo pronunciar el nombre. Se asume español para los certificados e inglés para las insignias.

### Ejemplo de insignia

```json
{
  "nombre": "Claude 101",
  "imagen": "assets/insignias/claude-101.png",
  "pdf": "pdf/claude-101.pdf"
}
```

## Visor PDF

Selecciona una credencial y usa **Anterior** o **Siguiente** para recorrer los PDF de esa galería sin cerrar el visor. El contador indica la posición en el JSON. Al llegar al primer o al último documento, se desactiva el botón correspondiente.

En el móvil, desliza un dedo sobre el PDF hacia la **izquierda** para avanzar o hacia la **derecha** para volver. Si amplías el documento con los controles del visor o con dos dedos, puedes recorrerlo sin cambiar de PDF. Vuelve al **100 %** en el visor y al zoom normal del navegador para reactivar los gestos de navegación.

Al deslizar, la página sigue el dedo y deja ver el PDF siguiente o anterior. Los enlaces del PDF se pueden pulsar y se abren en otra pestaña.

También puedes usar **←** y **→**. Si el documento ampliado tiene el foco, las flechas permiten desplazarte por él. Cada PDF se abre en su primera página y ajustado a la ventana. Si tiene varias páginas, aparecen controles separados para pasar de página.

Con los gestos, los botones o el teclado, el siguiente PDF entra por la derecha y el anterior por la izquierda. Si activas la opción de reducir el movimiento en tu dispositivo, el visor omite esta animación.

Pulsa el porcentaje para restablecer el zoom o **Descargar** para guardar el PDF actual. Cierra el visor con la **X**, con **Esc** o pulsando fuera del modal. Las galerías y el visor se omiten al imprimir el CV.

Si la vista previa falla, pulsa **Reintentar** para volver a cargar el mismo PDF o **Descargar** para abrirlo en tu dispositivo.

El visor utiliza [PDF.js de Mozilla](https://mozilla.github.io/pdf.js/) y se carga al abrir la primera credencial. Los archivos de [assets/pdfjs/](assets/pdfjs/) proceden de `pdfjs-dist@5.6.205` y se distribuyen con su [licencia Apache 2.0](assets/pdfjs/LICENSE). Para actualizarlo, sustituye juntos `legacy/build/pdf.min.mjs` y `legacy/build/pdf.worker.min.mjs` por los de la misma versión, conserva la licencia y usa la extensión `.js` para que el servidor local entregue los módulos como JavaScript.

## Compilar Tailwind

Desde `portfolio-cv`, instala las dependencias y ejecuta Tailwind CLI en modo observación.

```powershell
npm install tailwindcss @tailwindcss/cli
npx @tailwindcss/cli -i ./input.css -o ./output.css --watch
```

`npm run dev` ejecuta el mismo modo de observación. Usa `npm run build` para regenerar una sola vez el CSS minificado. Abre o recarga el HTML en el navegador para ver los cambios.

## Editar o imprimir el CV

- Edita `index.html` para actualizar el perfil, las tecnologías y las fichas de los repositorios.
- El portafolio abre en modo claro de forma predeterminada. El botón de la cabecera cambia el tema y guarda tu elección en el navegador.
  - Pulsa **Ctrl+P** en Windows o Linux, o **⌘P** en macOS. En el diálogo del navegador, elige una impresora o **Guardar como PDF**. La versión A4 incluye las tarjetas visuales de certificados e insignias, sin el visor modal. El enlace impreso se actualiza con el dominio donde se publica el sitio.

## Referencias de diseño

- [Minimalist Portfolio JSON de midudev](https://github.com/midudev/minimalist-portfolio-json)
- [Minimalist CV de Bartosz Jarocki](https://github.com/BartoszJarocki/cv)
- Logotipos de [Simple Icons](https://simpleicons.org/) y de [Devicon](https://devicon.dev/). El ícono de Java se distribuye bajo la [licencia MIT de Devicon](assets/java-icon-license.txt).

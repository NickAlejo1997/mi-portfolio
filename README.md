# Portafolio y CV de Nick Alva

Portafolio estático en español hecho con HTML, JavaScript y Tailwind CSS. Las fichas describen una selección de repositorios públicos de [NickAlejo1997](https://github.com/NickAlejo1997). El contenido y la foto se sirven desde archivos locales.

## Abrir el portafolio

Abre `index.html` en el navegador. El proyecto ya incluye `output.css` compilado.

Si prefieres servirlo por HTTP, ejecuta este comando desde `portfolio-cv` y abre [localhost:8000](http://127.0.0.1:8000).

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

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
- Pulsa **Ctrl+P** en Windows o Linux, o **⌘P** en macOS. En el diálogo del navegador, elige una impresora o **Guardar como PDF**. `print.css` controla la versión A4.

## Referencias de diseño

- [Minimalist Portfolio JSON de midudev](https://github.com/midudev/minimalist-portfolio-json)
- [Minimalist CV de Bartosz Jarocki](https://github.com/BartoszJarocki/cv)
- Logotipos de [Simple Icons](https://simpleicons.org/) y de [Devicon](https://devicon.dev/). El ícono de Java se distribuye bajo la [licencia MIT de Devicon](assets/java-icon-license.txt).

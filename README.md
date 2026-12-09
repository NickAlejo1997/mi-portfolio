# Portafolio y CV de Nick Alva

Portafolio estático en español hecho con HTML, JavaScript y Tailwind CSS. Las fichas describen los 10 repositorios públicos de [NickAlejo1997](https://github.com/NickAlejo1997) consultados el 9 de diciembre de 2026. El contenido y la foto se sirven desde archivos locales.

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
- Pulsa **Imprimir CV** y elige una impresora o **Guardar como PDF**. `print.css` controla la versión A4.

## GitHub Pages

El origen de publicación es la carpeta `/(root)` de la rama `main`.

## Referencias de diseño

- [Minimalist Portfolio JSON de midudev](https://github.com/midudev/minimalist-portfolio-json)
- [Minimalist CV de Bartosz Jarocki](https://github.com/BartoszJarocki/cv)

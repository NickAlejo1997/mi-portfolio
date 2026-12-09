const themeMeta = document.querySelector('meta[name="color-scheme"]');
const themeButton = document.querySelector('#theme-button');
const printButton = document.querySelector('#print-button');
const moonIcon = themeButton.querySelector('[data-moon]');
const sunIcon = themeButton.querySelector('[data-sun]');
const storageKey = 'portfolio-color-scheme';

function applyTheme(theme) {
  const isDark = theme === 'dark';
  const label = isDark ? 'Activar modo claro' : 'Activar modo oscuro';

  themeMeta.content = isDark ? 'dark' : 'light';
  moonIcon.classList.toggle('hidden', isDark);
  sunIcon.classList.toggle('hidden', !isDark);
  themeButton.setAttribute('aria-label', label);
  themeButton.title = label;
}

themeButton.addEventListener('click', () => {
  const theme = themeMeta.content === 'dark' ? 'light' : 'dark';
  applyTheme(theme);

  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    // El cambio sigue activo en esta página si el navegador bloquea el almacenamiento.
  }
});

window.addEventListener('storage', (event) => {
  if (event.key === storageKey || event.key === null) {
    applyTheme(event.newValue);
  }
});

printButton.addEventListener('click', () => window.print());

applyTheme(themeMeta.content);
themeButton.hidden = false;
printButton.hidden = false;

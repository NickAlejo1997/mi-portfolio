const themeMeta = document.querySelector('meta[name="color-scheme"]');
const themeButton = document.querySelector('#theme-button');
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

applyTheme(themeMeta.content);
themeButton.hidden = false;

const printPortfolioLink = document.querySelector('#print-portfolio-link');
if (printPortfolioLink) {
  const isLocalAddress = ['localhost', '127.0.0.1', '::1'].includes(location.hostname);
  const isHostedAddress = ['http:', 'https:'].includes(location.protocol) && !isLocalAddress;
  const portfolioUrl = new URL(
    isHostedAddress
      ? location.href
      : document.querySelector('link[rel="canonical"]').href
  );
  portfolioUrl.search = '';
  portfolioUrl.hash = '';
  if (portfolioUrl.pathname.endsWith('index.html')) {
    portfolioUrl.pathname = portfolioUrl.pathname.slice(0, -'index.html'.length);
  } else if (!portfolioUrl.pathname.endsWith('/')) {
    portfolioUrl.pathname += '/';
  }
  printPortfolioLink.href = portfolioUrl.href;
  printPortfolioLink.textContent = portfolioUrl.href;
}

const portfolioRoot = new URL('./', document.baseURI);

function isPortfolioPath(path) {
  if (typeof path !== 'string' || !path.trim()) return false;
  try {
    return new URL(path, portfolioRoot).href.startsWith(portfolioRoot.href);
  } catch {
    return false;
  }
}

function renderCredentials(section, entries) {
  const template = section.querySelector('template');
  const items = document.createDocumentFragment();
  const documents = [];

  for (const entry of entries) {
    if (typeof entry?.nombre !== 'string' || !entry.nombre.trim() ||
      !isPortfolioPath(entry.imagen) || !isPortfolioPath(entry.pdf)) {
      console.warn('Credencial incompleta o con rutas incorrectas', entry);
      continue;
    }

    const item = template.content.cloneNode(true);
    const image = item.querySelector('img');
    const name = item.querySelector('[data-nombre]');
    const language = entry.idioma || (name ? 'es' : 'en');

    if (name) {
      name.textContent = entry.nombre;
      name.lang = language;
      item.querySelector('[data-tipo]').textContent = entry.tipo || 'Curso';
    } else {
      image.alt = entry.nombre;
      image.lang = language;
    }
    image.src = entry.imagen;
    const index = documents.length;
    documents.push({ nombre: entry.nombre, pdf: entry.pdf, idioma: language });
    item.querySelector('button').addEventListener('click', () => openPdf(documents, index));
    items.append(item);
  }

  const count = documents.length;
  section.querySelector('ul').replaceChildren(items);
  section.querySelector('[role="status"]').textContent =
    count === 1 ? '1 credencial en PDF' : `${count} credenciales en PDF`;
}

async function loadCredentials(section, file) {
  const path = `./${section.id}.json`;
  try {
    const response = file ? new Response(file) : await fetch(path, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const entries = await response.json();
    if (!Array.isArray(entries)) throw new TypeError('Se esperaba una lista de credenciales.');
    renderCredentials(section, entries);
    section.querySelector('label').hidden = true;
  } catch (error) {
    section.querySelector('[role="status"]').textContent = 'No se pudo cargar la lista.';
    console.error(`Error al leer ${path}`, error);
  }
}

const galleries = [...document.querySelectorAll('[data-credenciales]')];

async function setupGallery(section) {
  document.querySelector(`a[href="#${section.id}"]`).hidden = false;
  section.hidden = false;

  // Al abrir el HTML con doble clic, el navegador restringe la lectura de archivos vecinos.
  if (location.protocol === 'file:') {
    section.querySelector('label').hidden = false;
    section.querySelector('input').addEventListener('change', (event) => {
      const [file] = event.target.files;
      if (file) loadCredentials(section, file);
    });
    return;
  }
  await loadCredentials(section);
}

Promise.all(galleries.map(setupGallery)).then(() => {
  // La posición de la última sección depende de la altura de la primera galería.
  const target = galleries.find(section => location.hash === `#${section.id}`);
  target?.scrollIntoView({ behavior: 'instant' });
});

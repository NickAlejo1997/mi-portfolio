const pdfDialog = document.querySelector('#visor-pdf');
const pdfStage = document.querySelector('#pagina-pdf');
const pdfLoading = document.querySelector('#cargando-pdf');
const pdfError = document.querySelector('#error-pdf');
const retryPdf = document.querySelector('#reintentar-pdf');
const zoomControls = document.querySelector('#zoom-pdf');
const pageControls = document.querySelector('#paginacion-pdf');
const documentControls = document.querySelector('#navegacion-pdf');
const [previousPdf, nextPdf] = documentControls.querySelectorAll('button');
const [zoomOut, fitPage, zoomIn] = zoomControls.querySelectorAll('button');
const [previousPage, nextPage] = pageControls.querySelectorAll('button');
const zoomLevels = [1, 1.25, 1.5, 2, 2.5, 3, 4];
let zoomIndex = 0;
let pdfInUse = false;
let swipeStart = null;

function setPdfZoom(index) {
  swipeStart = null;
  const factor = zoomLevels[index] / zoomLevels[zoomIndex];
  const centerX = pdfStage.scrollLeft + pdfStage.clientWidth / 2;
  const centerY = pdfStage.scrollTop + pdfStage.clientHeight / 2;
  zoomIndex = index;
  pdfStage.style.setProperty('--zoom', zoomLevels[index]);
  pdfStage.scrollTo(centerX * factor - pdfStage.clientWidth / 2, centerY * factor - pdfStage.clientHeight / 2);
  fitPage.textContent = `${zoomLevels[index] * 100} %`;
  zoomOut.disabled = index === 0;
  zoomIn.disabled = index === zoomLevels.length - 1;
}

zoomOut.addEventListener('click', () => setPdfZoom(zoomIndex - 1));
fitPage.addEventListener('click', () => setPdfZoom(0));
zoomIn.addEventListener('click', () => setPdfZoom(zoomIndex + 1));

// El visor y el navegador pueden aplicar zoom de forma independiente.
function canSwipePdf() {
  return pdfDialog.open && (zoomControls.hidden || zoomIndex === 0) &&
    (window.visualViewport?.scale ?? 1) <= 1;
}

// Escuchar en el diálogo permite cancelar el gesto si el segundo dedo cae fuera del PDF.
pdfDialog.addEventListener('touchstart', event => {
  swipeStart = null;
  if (event.touches.length !== 1 || !canSwipePdf() ||
      !pdfStage.contains(event.target) || event.target.closest('button')) return;
  swipeStart = event.touches[0];
}, { passive: true });

pdfDialog.addEventListener('touchcancel', () => {
  swipeStart = null;
}, { passive: true });

pdfStage.addEventListener('touchend', event => {
  const start = swipeStart;
  swipeStart = null;
  if (!start || event.touches.length || !canSwipePdf()) return;
  const end = event.changedTouches[0];
  if (end.identifier !== start.identifier) return;

  const dx = end.clientX - start.clientX;
  const dy = end.clientY - start.clientY;
  const threshold = Math.min(80, Math.max(44, pdfStage.clientWidth * 0.14));
  if (Math.abs(dx) < threshold || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  (dx < 0 ? nextPdf : previousPdf).click();
}, { passive: true });

// Si el toque ya cerró el visor, evita que el navegador envíe otro clic a la tarjeta del fondo.
pdfDialog.addEventListener('touchend', event => {
  if (event.target === pdfDialog && !pdfDialog.open && event.cancelable) {
    event.preventDefault();
  }
}, { passive: false });

// Compatibilidad con navegadores que aún no admiten closedby="any".
if (!('closedBy' in pdfDialog)) {
  pdfDialog.addEventListener('click', event => {
    if (event.target !== pdfDialog) return;
    const rect = pdfDialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) pdfDialog.close();
  });
}

pdfDialog.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target === pdfStage && pdfStage.scrollWidth > pdfStage.clientWidth) return;
  const button = event.key === 'ArrowLeft' ? previousPdf : event.key === 'ArrowRight' ? nextPdf : null;
  if (!button || button.disabled) return;
  event.preventDefault();
  button.click();
});

function openPdf(documents, startIndex) {
  // El atributo open desaparece antes de que el evento close termine de limpiar el visor.
  if (pdfInUse) return;

  let index = startIndex;
  let currentLoad;

  function selectPdf(position) {
    if (position < 0 || position >= documents.length) return;
    // Un PDF que termine de cargar tarde no debe reemplazar al seleccionado.
    currentLoad?.abort();
    currentLoad = new AbortController();
    index = position;

    const focused = document.activeElement;
    previousPdf.disabled = index === 0;
    nextPdf.disabled = index === documents.length - 1;
    if (focused === previousPdf && previousPdf.disabled) nextPdf.focus();
    if (focused === nextPdf && nextPdf.disabled) previousPdf.focus();
    documentControls.querySelector('span').textContent = `PDF ${index + 1} de ${documents.length}`;
    renderPdf(documents[index], currentLoad.signal);
  }

  previousPdf.onclick = () => selectPdf(index - 1);
  nextPdf.onclick = () => selectPdf(index + 1);
  retryPdf.onclick = () => {
    pdfStage.focus({ preventScroll: true });
    selectPdf(index);
  };
  selectPdf(startIndex);
  pdfDialog.showModal();
  pdfInUse = true;
  pdfDialog.addEventListener('close', () => {
    currentLoad.abort();
    previousPdf.onclick = nextPdf.onclick = retryPdf.onclick = null;
    swipeStart = null;
    pdfStage.replaceChildren();
    pdfInUse = false;
  }, { once: true });
}

function showPdfContent(content) {
  swipeStart = null;
  pdfStage.setAttribute('aria-busy', String(content === pdfLoading));
  pdfStage.replaceChildren(content);
  pdfStage.scrollTo(0, 0);
}

async function renderPdf({ nombre, pdf, idioma }, signal) {
  const title = document.querySelector('#titulo-pdf');
  title.textContent = nombre;
  title.lang = idioma;
  document.querySelector('#descargar-pdf').href = pdf;
  zoomControls.hidden = true;
  pageControls.hidden = true;

  // El protocolo file: restringe los módulos y las peticiones de PDF.js.
  if (location.protocol === 'file:') {
    const frame = document.createElement('iframe');
    frame.title = nombre;
    frame.src = pdf;
    showPdfContent(frame);
    return;
  }

  showPdfContent(pdfLoading);
  try {
    const pdfjs = await import('./assets/pdfjs/pdf.min.js');
    if (signal.aborted) return;
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./assets/pdfjs/pdf.worker.min.js', document.baseURI).href;
    const task = pdfjs.getDocument({ url: pdf, isEvalSupported: false });
    signal.addEventListener('abort', () => {
      previousPage.onclick = nextPage.onclick = null;
      task.destroy();
    }, { once: true });
    const doc = await task.promise;
    if (signal.aborted) return;

    async function showPage(number) {
      previousPage.disabled = nextPage.disabled = true;
      const page = await doc.getPage(number);
      if (signal.aborted) return;
      const { width, height } = page.getViewport({ scale: 1 });
      // Limitar la resolución mantiene el consumo de memoria acotado al ampliar.
      const viewport = page.getViewport({ scale: 2560 / Math.max(width, height) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.style.setProperty('--ratio', width / height);
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', `${nombre}, página ${number} de ${doc.numPages}`);
      await page.render({ canvas, viewport }).promise;
      if (signal.aborted) return;
      showPdfContent(canvas);
      setPdfZoom(0);
      zoomControls.hidden = false;
      pageControls.hidden = doc.numPages === 1;
      pageControls.querySelector('span').textContent = `Página ${number} de ${doc.numPages}`;
      previousPage.disabled = number === 1;
      nextPage.disabled = number === doc.numPages;
      previousPage.onclick = () => showPage(number - 1).catch(showError);
      nextPage.onclick = () => showPage(number + 1).catch(showError);
    }

    await showPage(1);
  } catch (error) {
    showError(error);
  }

  function showError(error) {
    if (signal.aborted) return;
    console.error('No se pudo mostrar el PDF', error);
    zoomControls.hidden = pageControls.hidden = true;
    showPdfContent(pdfError);
  }
}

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
let activeCarousel = null;
let prepareAdjacentPdf = null;
let commitAdjacentPdf = null;
let pdfjsPromise;
const pdfPageObserver = new ResizeObserver(entries => {
  for (const { target } of entries) {
    const art = target.firstElementChild;
    const width = Number(target.dataset.viewportWidth);
    if (art && width) art.style.transform = `scale(${target.clientWidth / width})`;
  }
});

function setPdfZoom(index) {
  swipeStart = null;
  const factor = zoomLevels[index] / zoomLevels[zoomIndex];
  const centerX = pdfStage.scrollLeft + pdfStage.clientWidth / 2;
  const centerY = pdfStage.scrollTop + pdfStage.clientHeight / 2;
  zoomIndex = index;
  updatePdfTouchAction();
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
    pdfStage.getAttribute('aria-busy') !== 'true' &&
    (window.visualViewport?.scale ?? 1) <= 1;
}

// Reserva el desplazamiento horizontal solo mientras el documento está ajustado.
function updatePdfTouchAction() {
  pdfStage.style.touchAction = canSwipePdf() ? 'pan-y pinch-zoom' : 'auto';
}

window.visualViewport?.addEventListener('resize', updatePdfTouchAction);

// Escuchar en el diálogo permite cancelar el gesto si el segundo dedo cae fuera del PDF.
pdfDialog.addEventListener('touchstart', event => {
  swipeStart = null;
  if (activeCarousel || event.touches.length !== 1 || !canSwipePdf() ||
      !pdfStage.contains(event.target) || event.target.closest('a, button, input, select, textarea')) return;
  const touch = event.touches[0];
  swipeStart = {
    id: touch.identifier,
    x: touch.clientX,
    y: touch.clientY,
    panel: pdfStage.firstElementChild
  };
}, { passive: true });

pdfDialog.addEventListener('touchcancel', () => {
  swipeStart = null;
  if (activeCarousel) settleCarousel(activeCarousel, false);
}, { passive: true });

pdfStage.addEventListener('touchmove', event => {
  if (!swipeStart || event.touches.length !== 1 || !canSwipePdf()) return;
  const touch = event.touches[0];
  if (touch.identifier !== swipeStart.id) return;

  const dx = touch.clientX - swipeStart.x;
  const dy = touch.clientY - swipeStart.y;
  if (!activeCarousel) {
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    activeCarousel = {
      panel: swipeStart.panel,
      direction: dx < 0 ? 1 : -1,
      offset: dx,
      preview: null,
      ready: null,
      finishing: false
    };
  }
  if (activeCarousel.finishing) return;
  event.preventDefault();
  moveCarousel(activeCarousel, dx);
}, { passive: false });

pdfStage.addEventListener('touchend', event => {
  const start = swipeStart;
  swipeStart = null;
  if (!start || event.touches.length) return;
  const end = event.changedTouches[0];
  if (end.identifier !== start.id || !activeCarousel) return;
  const direction = activeCarousel.direction;
  const threshold = Math.min(120, Math.max(54, pdfStage.clientWidth * 0.18));
  void settleCarousel(activeCarousel, Math.abs(activeCarousel.offset) >= threshold);
  if (direction === 0) activeCarousel = null;
}, { passive: true });

function moveCarousel(state, offset) {
  const direction = offset < 0 ? 1 : -1;
  if (direction !== state.direction) {
    removeCarouselPanel(state.preview);
    state.preview = null;
    state.ready = null;
    state.direction = direction;
  }
  state.offset = offset;
  state.panel.style.willChange = 'transform';
  state.panel.style.transform = `translate3d(${offset}px, 0, 0)`;
  if (state.preview) {
    state.preview.style.transform = `translate3d(${direction * pdfStage.clientWidth + offset}px, 0, 0)`;
    return;
  }
  if (state.ready) return;
  const selected = direction < 0 ? previousPdf : nextPdf;
  if (selected.disabled || !prepareAdjacentPdf) return;
  const index = Number(documentControls.querySelector('span').textContent.match(/PDF (\d+)/)?.[1]) - 1;
  const target = index + direction;
  const intent = { direction, target };
  state.intent = intent;
  state.ready = prepareAdjacentPdf(target).then(preview => {
    if (activeCarousel !== state || state.intent !== intent) return null;
    state.preview = createPreviewPanel(preview);
    state.preview.style.transform =
      `translate3d(${direction * pdfStage.clientWidth + state.offset}px, 0, 0)`;
    state.preview.style.willChange = 'transform';
    pdfStage.append(state.preview);
    return state.preview;
  }).catch(() => null);
}

async function settleCarousel(state, commit) {
  if (!state || state.finishing) return;
  state.finishing = true;
  if (commit && state.ready) await state.ready;
  if (activeCarousel !== state) return;
  const preview = state.preview;
  const direction = state.direction;
  const valid = commit && preview && !((direction < 0 ? previousPdf : nextPdf).disabled);
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : valid ? 190 : 140;
  const currentX = state.offset;
  const previewX = direction * pdfStage.clientWidth + currentX;
  const finalCurrent = valid ? -direction * pdfStage.clientWidth : 0;
  const finalPreview = valid ? 0 : direction * pdfStage.clientWidth;
  await Promise.all([
    animateCarouselPanel(state.panel, currentX, finalCurrent, duration),
    preview ? animateCarouselPanel(preview, previewX, finalPreview, duration) : Promise.resolve()
  ]);
  if (activeCarousel !== state) return;
  if (valid) {
    removeCarouselPanel(state.panel);
    state.panel.style.willChange = state.panel.style.transform = '';
    preview.style.position = 'relative';
    preview.style.inset = 'auto';
    preview.style.transform = '';
    preview.style.willChange = '';
    activeCarousel = null;
    commitAdjacentPdf?.(direction < 0 ? -1 : 1, preview);
    return;
  }
  removeCarouselPanel(preview);
  activeCarousel = null;
  state.panel.style.position = 'relative';
  state.panel.style.inset = 'auto';
  state.panel.style.willChange = state.panel.style.transform = '';
}

function removeCarouselPanel(panel) {
  if (!panel) return;
  for (const frame of panel.querySelectorAll('.pdf-page-frame')) pdfPageObserver.unobserve(frame);
  panel.remove();
}

function animateCarouselPanel(panel, from, to, duration) {
  const finalTransform = `translate3d(${to}px, 0, 0)`;
  if (!duration || !panel.animate) {
    panel.style.transform = finalTransform;
    return Promise.resolve();
  }
  const animation = panel.animate(
    [{ transform: `translate3d(${from}px, 0, 0)` }, { transform: finalTransform }],
    { duration, easing: 'cubic-bezier(.2,.75,.25,1)' }
  );
  return animation.finished.catch(() => {}).then(() => {
    panel.style.transform = finalTransform;
  });
}

function createPreviewPanel(preview) {
  const panel = document.createElement('div');
  panel.className = 'pdf-carousel-panel';
  panel.setAttribute('aria-hidden', 'true');
  panel.style.position = 'absolute';
  panel.style.inset = '0';
  const frame = createPdfPageFrame(preview.canvas, preview.viewport, false);
  panel.append(frame);
  return panel;
}

function createPagePanel(frame) {
  const panel = document.createElement('div');
  panel.className = 'pdf-carousel-panel';
  panel.append(frame);
  return panel;
}

function createPdfPageFrame(canvas, viewport, annotationLayer) {
  const frame = document.createElement('div');
  frame.className = 'pdf-page-frame';
  frame.style.setProperty('--ratio', viewport.width / viewport.height);
  frame.dataset.viewportWidth = viewport.width;
  const art = document.createElement('div');
  art.className = 'pdf-page-art';
  art.style.width = `${viewport.width}px`;
  art.style.height = `${viewport.height}px`;
  canvas.className = 'pdf-page-canvas';
  art.append(canvas);
  if (annotationLayer) art.append(annotationLayer);
  frame.append(art);
  pdfPageObserver.observe(frame);
  return frame;
}

function loadPdfJs() {
  return pdfjsPromise ||= import('./assets/pdfjs/pdf.min.js').then(pdfjs => {
    pdfjs.GlobalWorkerOptions.workerSrc =
      new URL('./assets/pdfjs/pdf.worker.min.js', document.baseURI).href;
    return pdfjs;
  });
}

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
  const loadingTasks = new Map();
  const documentsByIndex = new Map();
  const previews = new Map();

  async function loadDocument(position) {
    if (documentsByIndex.has(position)) return documentsByIndex.get(position);
    const pdfjs = await loadPdfJs();
    let task = loadingTasks.get(position);
    if (!task) {
      task = pdfjs.getDocument({ url: documents[position].pdf, isEvalSupported: false });
      loadingTasks.set(position, task);
    }
    try {
      const doc = await task.promise;
      documentsByIndex.set(position, doc);
      return doc;
    } catch (error) {
      loadingTasks.delete(position);
      documentsByIndex.delete(position);
      throw error;
    }
  }

  async function preparePreview(position) {
    if (position < 0 || position >= documents.length) return null;
    if (previews.has(position)) return previews.get(position);
    const preview = (async () => {
      const doc = await loadDocument(position);
      const page = await doc.getPage(1);
      const { width, height } = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: 900 / Math.max(width, height) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvas, viewport }).promise;
      return { canvas, viewport };
    })().catch(error => {
      previews.delete(position);
      throw error;
    });
    previews.set(position, preview);
    return preview;
  }

  function pruneCaches(center) {
    for (const [position, task] of loadingTasks) {
      if (Math.abs(position - center) <= 1) continue;
      task.destroy();
      loadingTasks.delete(position);
      documentsByIndex.delete(position);
    }
    for (const position of previews.keys()) {
      if (Math.abs(position - center) > 1) previews.delete(position);
    }
  }

  function selectPdf(position, carriedPreview = null) {
    if (position < 0 || position >= documents.length) return;
    const direction = Math.sign(position - index);
    // Un PDF que termine de cargar tarde no debe reemplazar al seleccionado.
    currentLoad?.abort();
    currentLoad = new AbortController();
    index = position;
    pruneCaches(index);

    const focused = document.activeElement;
    previousPdf.disabled = index === 0;
    nextPdf.disabled = index === documents.length - 1;
    if (focused === previousPdf && previousPdf.disabled) nextPdf.focus();
    if (focused === nextPdf && nextPdf.disabled) previousPdf.focus();
    documentControls.querySelector('span').textContent = `PDF ${index + 1} de ${documents.length}`;
    renderPdf({
      ...documents[index],
      getDocument: () => loadDocument(index)
    }, currentLoad.signal, direction, carriedPreview);
  }

  previousPdf.onclick = () => selectPdf(index - 1);
  nextPdf.onclick = () => selectPdf(index + 1);
  prepareAdjacentPdf = preparePreview;
  commitAdjacentPdf = (direction, panel) => selectPdf(index + direction, panel);
  retryPdf.onclick = () => {
    pdfStage.focus({ preventScroll: true });
    selectPdf(index);
  };
  selectPdf(startIndex);
  pdfDialog.showModal();
  updatePdfTouchAction();
  pdfInUse = true;
  pdfDialog.addEventListener('close', () => {
    currentLoad.abort();
    previousPdf.onclick = nextPdf.onclick = retryPdf.onclick = null;
    swipeStart = null;
    showPdfContent(document.createElement('div'));
    for (const task of loadingTasks.values()) task.destroy();
    loadingTasks.clear();
    documentsByIndex.clear();
    previews.clear();
    prepareAdjacentPdf = commitAdjacentPdf = null;
    pdfPageObserver.disconnect();
    activeCarousel = null;
    pdfInUse = false;
  }, { once: true });
}

function showPdfContent(content) {
  swipeStart = null;
  for (const frame of pdfStage.querySelectorAll('.pdf-page-frame')) {
    if (!content.contains(frame)) pdfPageObserver.unobserve(frame);
  }
  pdfStage.setAttribute('aria-busy', String(content === pdfLoading));
  pdfStage.replaceChildren(content);
  pdfStage.scrollTo(0, 0);
  updatePdfTouchAction();
}

function slidePdf(direction, entering, signal) {
  if (!direction || !pdfStage.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const center = { transform: 'translateX(0)', opacity: 1 };
  const side = { transform: `translateX(${direction * (entering ? 55 : -55)}%)`, opacity: 0 };
  const slide = pdfStage.animate(entering ? [side, center] : [center, side], {
    duration: entering ? 250 : 150,
    easing: entering ? 'cubic-bezier(.2,.75,.25,1)' : 'ease-in'
  });
  const cancel = () => slide.cancel();
  const cleanup = () => signal.removeEventListener('abort', cancel);
  signal.addEventListener('abort', cancel, { once: true });
  return slide.finished.then(cleanup, cleanup);
}

async function renderPdf({ nombre, pdf, idioma, getDocument }, signal, direction, carriedPreview = null) {
  const title = document.querySelector('#titulo-pdf');
  title.textContent = nombre;
  title.lang = idioma;
  document.querySelector('#descargar-pdf').href = pdf;
  zoomControls.hidden = true;
  pageControls.hidden = true;
  pdfStage.setAttribute('aria-busy', 'true');
  swipeStart = null;
  const exit = carriedPreview ? null : slidePdf(direction, false, signal);

  // El protocolo file: restringe los módulos y las peticiones de PDF.js.
  if (location.protocol === 'file:') {
    await exit;
    if (signal.aborted) return;
    const frame = document.createElement('iframe');
    frame.title = nombre;
    frame.src = pdf;
    showPdfContent(createPagePanel(frame));
    if (!carriedPreview) slidePdf(direction, true, signal);
    return;
  }

  // La descarga empieza durante la salida del PDF anterior.
  const loading = Promise.resolve(exit).then(() => {
    if (signal.aborted || carriedPreview) return;
    showPdfContent(pdfLoading);
    updatePdfTouchAction();
    if (exit) pdfLoading.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: 100, duration: 120, fill: 'backwards'
    });
  });
  try {
    const pdfjs = await loadPdfJs();
    if (signal.aborted) return;
    const doc = await getDocument();
    if (signal.aborted) return;
    const linkService = {
      addLinkAttributes(link, url) {
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      },
      getDestinationHash: () => '#',
      getAnchorUrl: () => '#',
      goToDestination: async destination => {
        const resolved = typeof destination === 'string'
          ? await doc.getDestination(destination)
          : destination;
        if (!resolved?.length) return;
        const target = Number.isInteger(resolved[0])
          ? resolved[0]
          : await doc.getPageIndex(resolved[0]);
        void showPage(target + 1);
      },
      executeNamedAction(action) {
        if (action === 'NextPage') void showPage(currentPage + 1);
        if (action === 'PrevPage') void showPage(currentPage - 1);
        if (action === 'FirstPage') void showPage(1);
        if (action === 'LastPage') void showPage(doc.numPages);
      }
    };
    let currentPage = 1;
    let pageRenderTask = null;

    async function showPage(number, slideDirection = 0) {
      if (number < 1 || number > doc.numPages) return;
      pageRenderTask?.cancel();
      previousPage.disabled = nextPage.disabled = true;
      currentPage = number;
      const page = await doc.getPage(number);
      if (signal.aborted) return;
      const { width, height } = page.getViewport({ scale: 1 });
      // Limitar la resolución mantiene el consumo de memoria acotado al ampliar.
      const viewport = page.getViewport({ scale: 2560 / Math.max(width, height) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', `${nombre}, página ${number} de ${doc.numPages}`);
      const annotationDiv = document.createElement('div');
      annotationDiv.className = 'annotationLayer pdf-annotation-layer';
      const annotationViewport = viewport.clone({ dontFlip: true });
      const annotationLayer = new pdfjs.AnnotationLayer({
        div: annotationDiv,
        page,
        viewport: annotationViewport,
        annotationStorage: doc.annotationStorage,
        linkService
      });
      const annotationsPromise = page.getAnnotations();
      pageRenderTask = page.render({ canvas, viewport });
      await Promise.all([pageRenderTask.promise, annotationsPromise.then(annotations =>
        annotationLayer.render({ annotations, renderForms: true }))]);
      await loading;
      if (signal.aborted) return;
      showPdfContent(createPagePanel(createPdfPageFrame(canvas, viewport, annotationDiv)));
      setPdfZoom(0);
      if (!carriedPreview) slidePdf(slideDirection, true, signal);
      zoomControls.hidden = false;
      pageControls.hidden = doc.numPages === 1;
      pageControls.querySelector('span').textContent = `Página ${number} de ${doc.numPages}`;
      previousPage.disabled = number === 1;
      nextPage.disabled = number === doc.numPages;
      previousPage.onclick = () => showPage(number - 1).catch(showError);
      nextPage.onclick = () => showPage(number + 1).catch(showError);
    }

    await showPage(1, direction);
  } catch (error) {
    showError(error);
  }

  async function showError(error) {
    await loading;
    if (signal.aborted) return;
    if (error?.name === 'RenderingCancelledException') return;
    console.error('No se pudo mostrar el PDF', error);
    zoomControls.hidden = pageControls.hidden = true;
    showPdfContent(pdfError);
  }
}

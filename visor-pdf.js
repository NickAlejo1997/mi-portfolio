const pdfDialog = document.querySelector('#visor-pdf');
const pdfStage = document.querySelector('#pagina-pdf');
const pdfStatus = pdfStage.querySelector('[role="status"]');
const zoomControls = document.querySelector('#zoom-pdf');
const pageControls = document.querySelector('#paginacion-pdf');
const [zoomOut, fitPage, zoomIn] = zoomControls.querySelectorAll('button');
const [previousPage, nextPage] = pageControls.querySelectorAll('button');
const zoomLevels = [1, 1.25, 1.5, 2, 2.5, 3, 4];
let zoomIndex = 0;
let pdfInUse = false;

function setPdfZoom(index) {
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

async function openPdf({ nombre, pdf }, language) {
  // El atributo open desaparece antes de que el evento close termine de limpiar el visor.
  if (pdfInUse) return;

  const title = document.querySelector('#titulo-pdf');
  title.textContent = nombre;
  title.lang = language;
  document.querySelector('#descargar-pdf').href = pdf;
  pdfStatus.textContent = 'Cargando documento…';
  pdfStage.replaceChildren(pdfStatus);
  zoomControls.hidden = true;
  pageControls.hidden = true;
  pdfDialog.showModal();
  pdfInUse = true;

  let task;
  let closed = false;
  pdfDialog.addEventListener('close', () => {
    closed = true;
    previousPage.onclick = nextPage.onclick = null;
    pdfStage.replaceChildren();
    task?.destroy();
    pdfInUse = false;
  }, { once: true });

  // El protocolo file: restringe los módulos y las peticiones de PDF.js.
  if (location.protocol === 'file:') {
    const frame = document.createElement('iframe');
    frame.title = nombre;
    frame.src = pdf;
    pdfStage.replaceChildren(frame);
    return;
  }

  try {
    const pdfjs = await import('./assets/pdfjs/pdf.min.js');
    if (closed) return;
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./assets/pdfjs/pdf.worker.min.js', document.baseURI).href;
    task = pdfjs.getDocument({ url: pdf, isEvalSupported: false });
    const doc = await task.promise;
    if (closed) return;

    async function showPage(number) {
      previousPage.disabled = nextPage.disabled = true;
      const page = await doc.getPage(number);
      if (closed) return;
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
      if (closed) return;
      pdfStage.replaceChildren(canvas);
      setPdfZoom(0);
      zoomControls.hidden = false;
      pageControls.hidden = doc.numPages === 1;
      pageControls.querySelector('span').textContent = `${number} / ${doc.numPages}`;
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
    if (closed) return;
    console.error('No se pudo mostrar el PDF', error);
    zoomControls.hidden = pageControls.hidden = true;
    pdfStatus.textContent = 'No se pudo mostrar la vista previa. Puedes descargar el PDF para abrirlo.';
    pdfStage.replaceChildren(pdfStatus);
  }
}

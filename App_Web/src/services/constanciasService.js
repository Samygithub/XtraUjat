import {
  collection, doc,
  getDoc, setDoc, addDoc, deleteDoc, updateDoc,
  query, where, orderBy,
  onSnapshot, getDocs, serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase.js';

const COL_CONFIG      = 'constancias_config';
const COL_CONSTANCIAS = 'constancias';

// ── Configuración global ──────────────────────────────────
export async function getConfigConstancias() {
  const snap = await getDoc(doc(db, COL_CONFIG, 'global'));
  if (!snap.exists()) return {
    urlFormato: '', urlFirma: '',
    nombreResponsable: '', cargoResponsable: '', direccion: '',
  };
  return { id: 'global', ...snap.data() };
}

export function suscribirConfigConstancias(callback) {
  return onSnapshot(doc(db, COL_CONFIG, 'global'), (snap) => {
    callback(!snap.exists() ? {
      urlFormato: '', urlFirma: '',
      nombreResponsable: '', cargoResponsable: '', direccion: '',
    } : { id: 'global', ...snap.data() });
  });
}

export async function guardarConfigConstancias(data) {
  await setDoc(doc(db, COL_CONFIG, 'global'), {
    ...data, updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function toggleConstanciaItem(coleccion, itemId, habilitada) {
  await updateDoc(doc(db, coleccion, itemId), {
    constanciaHabilitada: habilitada,
  });
}

export function generarFolio() {
  const anio   = new Date().getFullYear();
  const random = Math.floor(10000 + Math.random() * 90000);
  return `XU-${anio}-${random}`;
}

export async function crearConstancia(datos) {
  const q = query(
    collection(db, COL_CONSTANCIAS),
    where('usuarioId', '==', datos.usuarioId),
    where('itemId',    '==', datos.itemId),
  );
  const existe = await getDocs(q);
  if (!existe.empty) return { id: existe.docs[0].id, ...existe.docs[0].data() };

  const folio = generarFolio();
  const ref   = await addDoc(collection(db, COL_CONSTANCIAS), {
    folio, ...datos,
    fechaEmision: serverTimestamp(),
    creadoEn:     serverTimestamp(),
  });
  return { id: ref.id, folio, ...datos };
}

export function suscribirConstancias(callback) {
  const q = query(collection(db, COL_CONSTANCIAS), orderBy('creadoEn', 'desc'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
}

export async function eliminarConstancia(id) {
  await deleteDoc(doc(db, COL_CONSTANCIAS, id));
}

// ── Convertir URL a Base64 para evitar CORS en html2canvas ──
async function urlToBase64(url) {
  if (!url) return '';
  try {
    const resp = await fetch(url, { mode: 'cors' });
    if (!resp.ok) return url;
    const blob = await resp.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

// ── Generar PDF de constancia ────────────────────────────────
// Estrategia:
//   1. Descargar el HTML desde la URL configurada
//   2. Reemplazar variables {{...}}
//   3. Convertir TODAS las imágenes (Imgur + firma) a Base64
//   4. Inyectar CSS que fuerza .cert a píxeles fijos (1056×816)
//      para que html2canvas capture el 100% del certificado
//   5. Renderizar en iframe visible pero fuera del viewport
//   6. Capturar con html2canvas y exportar con jsPDF landscape
export async function generarConstanciaPDF(datos, config) {
  const {
    nombreAlumno  = '', matricula    = '', carrera      = '',
    folio         = '', nombreEvento = '', fechaInicio  = '',
    fechaFin      = '', totalHoras   = '',
  } = datos;

  const {
    urlFormato        = '',
    urlFirma          = '',
    nombreResponsable = '',
    cargoResponsable  = '',
    direccion         = '',
  } = config;

  if (!urlFormato) {
    throw new Error('No hay URL del formato configurada en Constancias → Configuración');
  }

  // 1. Descargar HTML
  const resp = await fetch(urlFormato, { cache: 'no-store' });
  if (!resp.ok) throw new Error('No se pudo descargar el formato HTML. Verifica la URL en Configuración.');
  let html = await resp.text();

  // 1b. Descargar e inyectar inline TODOS los <link rel="stylesheet"> externos.
  //     Cuando se usa srcdoc, las rutas relativas (ej: "constancia.css") no se
  //     resuelven → el CSS nunca llega → .cert queda sin estilos → html2canvas
  //     solo captura los elementos position:absolute (el marco verde).
  const baseUrl = urlFormato.substring(0, urlFormato.lastIndexOf('/') + 1);
  const linkRegex = /<link[^>]+rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*\/?>/gi;
  const cssPromises = [];
  let linkMatch;
  while ((linkMatch = linkRegex.exec(html)) !== null) {
    const href = linkMatch[1];
    const cssUrl = href.startsWith('http') ? href : baseUrl + href;
    const fullTag = linkMatch[0];
    cssPromises.push(
      fetch(cssUrl, { cache: 'no-store' })
        .then(r => r.ok ? r.text() : '')
        .then(cssText => ({ fullTag, cssText }))
        .catch(() => ({ fullTag, cssText: '' }))
    );
  }
  const cssResults = await Promise.all(cssPromises);
  for (const { fullTag, cssText } of cssResults) {
    if (cssText) {
      html = html.replace(fullTag, `<style>${cssText}</style>`);
    }
  }

  // 2. Reemplazar variables {{...}}
  // Las variables del párrafo se inyectan con color verde inline
  const verde = '#075C0C';
  const varsPárrafo = { nombreEvento, fechaInicio, fechaFin, totalHoras };
  for (const [key, val] of Object.entries(varsPárrafo)) {
    html = html.replaceAll(
      `{{${key}}}`,
      `<span style="color:${verde}">${val || ''}</span>`
    );
  }
  const varsTexto = {
    nombreAlumno, matricula, carrera, folio,
    nombreResponsable, cargoResponsable,
    dependencia: direccion, urlFirma,
  };
  for (const [key, val] of Object.entries(varsTexto)) {
    html = html.replaceAll(`{{${key}}}`, val || '');
  }

  // 3. Convertir TODAS las imágenes externas a Base64 (evita CORS)
  const imgRegex  = /src="(https?:\/\/[^"]+)"/g;
  const urlsUnicas = [...new Set([...html.matchAll(imgRegex)].map(m => m[1]))];
  const b64map = {};
  await Promise.all(urlsUnicas.map(async (url) => {
    b64map[url] = await urlToBase64(url);
  }));
  for (const [url, b64] of Object.entries(b64map)) {
    html = html.replaceAll(`src="${url}"`, `src="${b64}"`);
  }

  // 4. Insertar firma si existe
  if (urlFirma) {
    const firmaB64 = b64map[urlFirma] || await urlToBase64(urlFirma);
    html = html.replace(
      '<div class="firma-espacio"></div>',
      `<img src="${firmaB64}" class="firma-img" alt="Firma" />`
    );
  }

  // 5. Parsear el HTML y extraer solo el contenido del <body>
  //    para insertarlo directamente en el DOM principal.
  //    html2canvas funciona correctamente cuando captura el documento principal,
  //    pero falla con espacios cuando opera dentro de un iframe/srcdoc.
  const parser = new DOMParser();
  const parsedDoc = parser.parseFromString(html, 'text/html');

  // Extraer e inyectar los <style> del documento parseado
  const styles = parsedDoc.querySelectorAll('style');
  const styleContainer = document.createElement('div');
  styleContainer.id = '__cert_styles__';
  styles.forEach(s => {
    const st = document.createElement('style');
    st.textContent = s.textContent;
    styleContainer.appendChild(st);
  });

  // Inyectar CSS override para fijar dimensiones
  const overrideStyle = document.createElement('style');
  overrideStyle.id = '__cert_override__';
  overrideStyle.textContent = `
    #__cert_wrapper__ {
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      width: 1056px !important;
      height: 816px !important;
      overflow: hidden !important;
      z-index: -9999 !important;
      opacity: 0 !important;
      pointer-events: none !important;
      background: #fff !important;
    }
    #__cert_wrapper__ .cert {
      width:    1056px !important;
      height:   816px  !important;
      transform: none  !important;
      margin:   0      !important;
      box-shadow: none !important;
      overflow: hidden !important;
      position: relative !important;
    }
  `;
  styleContainer.appendChild(overrideStyle);
  document.head.appendChild(styleContainer);

  // Extraer el .cert del body parseado
  const certEl = parsedDoc.querySelector('.cert');
  if (!certEl) throw new Error('No se encontró el elemento .cert en la plantilla HTML.');

  // Crear wrapper e insertar en el DOM principal
  const wrapper = document.createElement('div');
  wrapper.id = '__cert_wrapper__';
  wrapper.appendChild(certEl);
  document.body.appendChild(wrapper);

  try {
    // Esperar fuentes e imágenes
    await new Promise(r => setTimeout(r, 2500));

    // 6. Capturar con html2canvas — opera sobre el DOM principal
    const { default: html2canvas } = await import('html2canvas');
    const canvas = await html2canvas(certEl, {
      scale:           2,
      useCORS:         false,
      allowTaint:      true,
      backgroundColor: '#ffffff',
      width:           1056,
      height:          816,
      windowWidth:     1056,
      windowHeight:    816,
      logging:         false,
      imageTimeout:    0,
      x:               0,
      y:               0,
    });

    // 7. Exportar como PDF landscape 279×216mm
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit:        'mm',
      format:      [279, 216],
    });
    const imgData = canvas.toDataURL('image/jpeg', 0.97);
    pdf.addImage(imgData, 'JPEG', 0, 0, 279, 216);
    pdf.save(`Constancia_${folio || 'XU'}.pdf`);
  } finally {
    // Limpiar del DOM
    if (document.body.contains(wrapper))   document.body.removeChild(wrapper);
    if (document.head.contains(styleContainer)) document.head.removeChild(styleContainer);
  }
}

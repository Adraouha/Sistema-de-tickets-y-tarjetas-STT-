/* ══════════════════════════════════════════════════
   STT – script.js
   ══════════════════════════════════════════════════ */

const STORAGE_KEY = 'stt_app_data';
const NAV_KEY = 'stt_active_section';
const HTML_TO_IMAGE_CDN = 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.13/+esm';

/** Opciones de exportación (pixelRatio ≈ escala de html2canvas) */
const EXPORT_IMAGE_OPTS = {
  pixelRatio: 3,
  cacheBust: true,
  quality: 1,
};

const MAX_FOTO_BYTES = 2 * 1024 * 1024;

let ultimoTextoMascota = '';
let petFotoDataUrl = null;
let htmlToImageModule = null;

async function cargarHtmlToImage() {
  if (!htmlToImageModule) {
    htmlToImageModule = await import(HTML_TO_IMAGE_CDN);
  }
  return htmlToImageModule;
}

// ── Utilidades ─────────────────────────────────
function formatearFecha(isoDate) {
  if (!isoDate) return '— — —';
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

function formatearAnio(isoDate) {
  if (!isoDate) return '______';
  return isoDate.split('-')[0];
}

function calcularEdadDesdeNacimiento(isoDate) {
  if (!isoDate) return null;
  const nac = new Date(isoDate + 'T00:00:00');
  const hoy = new Date();
  let edad = hoy.getFullYear() - nac.getFullYear();
  const mesDiff = hoy.getMonth() - nac.getMonth();
  if (mesDiff < 0 || (mesDiff === 0 && hoy.getDate() < nac.getDate())) {
    edad--;
  }
  return Math.max(0, edad);
}

function actualizarEdadDesdeNacimiento() {
  const nacimiento = document.getElementById('petNacimiento').value;
  const inputEdad = document.getElementById('petEdad');
  const edad = calcularEdadDesdeNacimiento(nacimiento);

  if (edad !== null) {
    inputEdad.value = edad;
    inputEdad.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    inputEdad.value = '';
  }
}

function redimensionarImagen(dataUrl, maxAncho = 480) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(1, maxAncho / img.width);
      const w = Math.round(img.width * ratio);
      const h = Math.round(img.height * ratio);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => reject(new Error('No se pudo procesar la imagen'));
    img.src = dataUrl;
  });
}

function aplicarFotoEnVistaPrevia(dataUrl) {
  const img = document.getElementById('petFotoPreviewImg');
  const placeholder = document.getElementById('petFotoPlaceholder');
  const btnQuitar = document.getElementById('btnQuitarFoto');

  if (dataUrl) {
    img.src = dataUrl;
    img.classList.remove('hidden');
    placeholder.classList.add('hidden');
    btnQuitar.classList.remove('hidden');
  } else {
    img.src = '';
    img.classList.add('hidden');
    placeholder.classList.remove('hidden');
    btnQuitar.classList.add('hidden');
  }
}

function aplicarFotoEnTarjeta(dataUrl, emoji) {
  const img = document.getElementById('petAvatarImg');
  const emojiEl = document.getElementById('petAvatarEmoji');
  const avatar = document.getElementById('petAvatar');

  if (dataUrl) {
    img.src = dataUrl;
    img.alt = `Foto de ${document.getElementById('petNombre').value.trim() || 'la mascota'}`;
    img.classList.remove('hidden');
    emojiEl.classList.add('hidden');
    avatar.classList.add('has-photo');
  } else {
    img.src = '';
    img.classList.add('hidden');
    emojiEl.textContent = emoji;
    emojiEl.classList.remove('hidden');
    avatar.classList.remove('has-photo');
  }
}

function generarLineaMrz(nombre, chip) {
  const id = chip.replace(/[^A-Z0-9]/gi, '').toUpperCase().padEnd(12, '<').slice(0, 12);
  const nom = nombre.replace(/[^A-Z]/gi, '').toUpperCase().padEnd(14, '<').slice(0, 14);
  return `IDESP${id}<<${nom}<<<<<<<<<<<<`;
}

function limpiarFotoMascota() {
  petFotoDataUrl = null;
  document.getElementById('petFoto').value = '';
  aplicarFotoEnVistaPrevia(null);
  aplicarFotoEnTarjeta(null, obtenerEmojiMascota());
}

function generarNumeroEntrada(nombre, fecha, fila, asiento) {
  const base = `${nombre}${fecha}${fila}${asiento}`.replace(/\s/g, '').toUpperCase();
  let hash = 0;
  for (let i = 0; i < base.length; i++) {
    hash = (hash * 31 + base.charCodeAt(i)) % 1000000;
  }
  const num = String(hash).padStart(6, '0');
  return `${num.slice(0, 3)}-${num.slice(3)}`;
}

function sanitizarNombreArchivo(texto) {
  return texto.replace(/[^a-zA-Z0-9_áéíóúñÁÉÍÓÚÑ]/g, '_').slice(0, 40) || 'entrada';
}

function showToast(mensaje, tipo = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast-${tipo}`;
  toast.textContent = mensaje;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('visible'));
  setTimeout(() => {
    toast.classList.remove('visible');
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

function setBotonCargando(btn, cargando) {
  if (!btn) return;
  btn.disabled = cargando;
  btn.classList.toggle('is-loading', cargando);
  if (cargando) {
    btn.dataset.originalText = btn.textContent;
  } else if (btn.dataset.originalText) {
    delete btn.dataset.originalText;
  }
}

async function descargarComoImagen(elemento, nombreArchivo) {
  const originalTransform = elemento.style.transform;
  elemento.style.transform = 'none';

  try {
    const { toPng } = await cargarHtmlToImage();
    const dataUrl = await toPng(elemento, {
      ...EXPORT_IMAGE_OPTS,
      style: {
        transform: 'none',
        margin: '0',
      },
    });

    const link = document.createElement('a');
    link.download = nombreArchivo;
    link.href = dataUrl;
    link.click();
    showToast('Imagen descargada correctamente');
  } catch (err) {
    console.error('Error al exportar:', err);
    showToast('No se pudo generar la imagen. Inténtalo de nuevo.', 'error');
    throw err;
  } finally {
    elemento.style.transform = originalTransform;
  }
}

function mostrarAcciones(contenedor) {
  contenedor.classList.remove('hidden');
  void contenedor.offsetWidth;
  contenedor.classList.add('visible');
}

function guardarEnLocalStorage() {
  const data = {
    ticket: {
      pelicula: document.getElementById('ticketPelicula').value,
      nombre: document.getElementById('ticketNombre').value,
      fecha: document.getElementById('ticketFecha').value,
      fila: document.getElementById('ticketFila').value,
      asiento: document.getElementById('ticketAsiento').value,
    },
    pet: {
      nombre: document.getElementById('petNombre').value,
      chip: document.getElementById('petChip').value,
      raza: document.getElementById('petRaza').value,
      tipo: document.getElementById('petTipo').value,
      nacimiento: document.getElementById('petNacimiento').value,
      edad: document.getElementById('petEdad').value,
      color: document.getElementById('petColor').value,
      dueno: document.getElementById('petDueno').value,
      comida: document.getElementById('petComida').value,
      habilidad: document.getElementById('petHabilidad').value,
      descripcion: document.getElementById('petDescripcion').value,
      foto: petFotoDataUrl,
    },
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (_) {
    try {
      const sinFoto = { ...data, pet: { ...data.pet, foto: null } };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sinFoto));
    } catch (_) { /* quota exceeded */ }
  }
}

function cargarDesdeLocalStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);

    if (data.ticket) {
      const t = data.ticket;
      if (t.pelicula) document.getElementById('ticketPelicula').value = t.pelicula;
      if (t.nombre) document.getElementById('ticketNombre').value = t.nombre;
      if (t.fecha) document.getElementById('ticketFecha').value = t.fecha;
      if (t.fila) document.getElementById('ticketFila').value = t.fila;
      if (t.asiento) document.getElementById('ticketAsiento').value = t.asiento;
    }

    if (data.pet) {
      const p = data.pet;
      if (p.nombre) document.getElementById('petNombre').value = p.nombre;
      if (p.chip) document.getElementById('petChip').value = p.chip;
      if (p.raza) document.getElementById('petRaza').value = p.raza;
      if (p.tipo) document.getElementById('petTipo').value = p.tipo;
      if (p.nacimiento) document.getElementById('petNacimiento').value = p.nacimiento;
      if (p.color) document.getElementById('petColor').value = p.color;
      if (p.dueno) document.getElementById('petDueno').value = p.dueno;
      if (p.comida) document.getElementById('petComida').value = p.comida;
      if (p.habilidad) document.getElementById('petHabilidad').value = p.habilidad;
      if (p.descripcion) document.getElementById('petDescripcion').value = p.descripcion;
      actualizarEdadDesdeNacimiento();
      if (p.foto) {
        petFotoDataUrl = p.foto;
        aplicarFotoEnVistaPrevia(p.foto);
      }
      actualizarContadorDescripcion();
      dispararActualizacionBlanks();
    }
  } catch (_) { /* datos corruptos */ }
}

function dispararActualizacionBlanks() {
  Object.keys(petInputs).forEach((inputId) => {
    const input = document.getElementById(inputId);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  const desc = document.getElementById('petDescripcion');
  desc.dispatchEvent(new Event('input', { bubbles: true }));
}

// ── Navegación entre secciones ─────────────────
const navButtons = document.querySelectorAll('.nav-btn');
const sections = document.querySelectorAll('.module');

function activarSeccion(target) {
  navButtons.forEach((b) => {
    b.classList.toggle('active', b.dataset.section === target);
  });
  sections.forEach((sec) => sec.classList.remove('active'));
  document.getElementById(target === 'ticket' ? 'sectionTicket' : 'sectionMascota').classList.add('active');
  try {
    localStorage.setItem(NAV_KEY, target);
  } catch (_) { /* ignore */ }
}

navButtons.forEach((btn) => {
  btn.addEventListener('click', () => activarSeccion(btn.dataset.section));
});

const seccionGuardada = localStorage.getItem(NAV_KEY);
if (seccionGuardada === 'mascota') {
  activarSeccion('mascota');
}

// Fecha mínima del ticket: hoy
const ticketFechaInput = document.getElementById('ticketFecha');
const hoyISO = new Date().toISOString().split('T')[0];
ticketFechaInput.min = hoyISO;

// Límite de nacimiento mascota
const petNacimientoInput = document.getElementById('petNacimiento');
petNacimientoInput.max = hoyISO;
petNacimientoInput.min = '1990-01-01';

petNacimientoInput.addEventListener('change', () => {
  actualizarEdadDesdeNacimiento();
  guardarEnLocalStorage();
});

// Guardar borradores al escribir
document.querySelectorAll('#ticketForm input, #petForm input, #petForm select, #petForm textarea').forEach((el) => {
  el.addEventListener('input', guardarEnLocalStorage);
  el.addEventListener('change', guardarEnLocalStorage);
});

cargarDesdeLocalStorage();


// ══════════════════════════════════════════════════
//  MÓDULO 1 – TICKET DE CINE
// ══════════════════════════════════════════════════

const ticketForm = document.getElementById('ticketForm');

ticketForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const pelicula = document.getElementById('ticketPelicula').value.trim();
  const nombre = document.getElementById('ticketNombre').value.trim();
  const fecha = document.getElementById('ticketFecha').value;
  const fila = document.getElementById('ticketFila').value.trim().toUpperCase();
  const asiento = document.getElementById('ticketAsiento').value;
  const fechaFormateada = formatearFecha(fecha);
  const numeroEntrada = generarNumeroEntrada(nombre, fecha, fila, asiento);

  document.getElementById('tPelicula').textContent = pelicula;
  document.getElementById('tNombre').textContent = nombre;
  document.getElementById('tFecha').textContent = fechaFormateada;
  document.getElementById('tFila').textContent = fila;
  document.getElementById('tAsiento').textContent = asiento;
  document.getElementById('tFilaStub').textContent = fila;
  document.getElementById('tAsientoStub').textContent = asiento;
  document.getElementById('tEntrada').textContent = numeroEntrada;

  const ticket = document.getElementById('ticketPreview');
  ticket.classList.remove('filled');
  void ticket.offsetWidth;
  ticket.classList.add('filled');

  mostrarAcciones(document.getElementById('ticketActions'));
  guardarEnLocalStorage();
  showToast('¡Entrada generada! Ya puedes descargarla o imprimirla.');
});

document.getElementById('btnResetTicket').addEventListener('click', () => {
  ticketForm.reset();
  document.getElementById('ticketActions').classList.add('hidden');
  document.getElementById('ticketActions').classList.remove('visible');
  ['tPelicula', 'tNombre', 'tFecha', 'tFila', 'tAsiento', 'tEntrada'].forEach((id) => {
    document.getElementById(id).textContent = '— — —';
  });
  document.getElementById('tFila').textContent = '—';
  document.getElementById('tAsiento').textContent = '—';
  document.getElementById('tFilaStub').textContent = '—';
  document.getElementById('tAsientoStub').textContent = '—';
  document.getElementById('ticketPreview').classList.remove('filled');
  guardarEnLocalStorage();
  showToast('Formulario de ticket reiniciado', 'info');
});

const btnPrintTicket = document.getElementById('btnPrintTicket');
const btnDownloadTicket = document.getElementById('btnDownloadTicket');

btnPrintTicket.addEventListener('click', () => window.print());

btnDownloadTicket.addEventListener('click', async () => {
  const ticket = document.getElementById('ticketPreview');
  const nombreUsuario = document.getElementById('tNombre').textContent.trim();
  const nombreArchivo = `Ticket_Cine_${sanitizarNombreArchivo(nombreUsuario)}.png`;

  setBotonCargando(btnDownloadTicket, true);
  try {
    await descargarComoImagen(ticket, nombreArchivo);
  } finally {
    setBotonCargando(btnDownloadTicket, false);
  }
});


// ══════════════════════════════════════════════════
//  MÓDULO 2 – TARJETA DE MASCOTA
// ══════════════════════════════════════════════════

const petForm = document.getElementById('petForm');

const petInputs = {
  petNombre: 'blankNombre',
  petTipo: 'blankTipo',
  petRaza: 'blankRaza',
  petChip: 'blankChip',
  petNacimiento: 'blankNacimiento',
  petEdad: 'blankEdad',
  petColor: 'blankColor',
  petDueno: 'blankDueno',
  petComida: 'blankComida',
  petHabilidad: 'blankHabilidad',
};

Object.entries(petInputs).forEach(([inputId, blankId]) => {
  const input = document.getElementById(inputId);
  const blank = document.getElementById(blankId);

  const updateBlank = () => {
    let val = input.value.trim();
    if (inputId === 'petNacimiento' && val) {
      val = formatearFecha(val);
    }
    if (inputId === 'petEdad' && val) {
      val = `${val} año(s)`;
    }
    if (inputId === 'petTipo' && val) {
      const opt = input.options[input.selectedIndex];
      val = opt ? opt.textContent.trim() : val;
    }
    if (val) {
      blank.textContent = val;
      blank.classList.add('filled');
    } else {
      blank.textContent = '______';
      blank.classList.remove('filled');
    }
  };

  input.addEventListener('input', updateBlank);
  input.addEventListener('change', updateBlank);
});

function actualizarContadorDescripcion() {
  const textarea = document.getElementById('petDescripcion');
  const counter = document.getElementById('petDescripcionCounter');
  const len = textarea.value.length;
  const max = textarea.maxLength;
  counter.textContent = `${len} / ${max}`;
  counter.classList.toggle('near-limit', len > max * 0.85);
}

const petDescripcion = document.getElementById('petDescripcion');
const blankDescripcion = document.getElementById('blankDescripcion');
const blankDescWrap = document.getElementById('blankDescWrap');

petDescripcion.addEventListener('input', () => {
  actualizarContadorDescripcion();
  const val = petDescripcion.value.trim();
  if (val) {
    blankDescWrap.style.display = 'inline';
    blankDescripcion.textContent = val;
    blankDescripcion.classList.add('filled');
  } else {
    blankDescWrap.style.display = 'none';
    blankDescripcion.textContent = '______';
    blankDescripcion.classList.remove('filled');
  }
  guardarEnLocalStorage();
});

blankDescWrap.style.display = 'none';

function obtenerEmojiMascota() {
  const select = document.getElementById('petTipo');
  const option = select.options[select.selectedIndex];
  return (option && option.dataset.emoji) ? option.dataset.emoji : '🐾';
}

function construirTextoMascota(datos) {
  const {
    nombre, tipoTexto, raza, chip, color, edad, dueno, comida, habilidad,
    descripcion, fechaNac,
  } = datos;

  let texto = `¡Hola! Me llamo ${nombre} y soy un/a ${tipoTexto}, raza ${raza}, de color ${color}. `;
  texto += `Mi número de chip es ${chip}. `;
  if (fechaNac) {
    texto += `Nací el ${fechaNac} y tengo ${edad} año(s). `;
  } else {
    texto += `Tengo ${edad} año(s). `;
  }
  texto += `Mi humano favorito es ${dueno}. Mi comida favorita es ${comida} y mi habilidad especial es ${habilidad}.`;
  if (descripcion) {
    texto += ` ${descripcion}`;
  }
  texto += ' Soy tu compañero/a fiel y siempre estaré a tu lado.';
  return texto;
}

document.getElementById('petFoto').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    showToast('Selecciona un archivo de imagen válido', 'error');
    e.target.value = '';
    return;
  }
  if (file.size > MAX_FOTO_BYTES) {
    showToast('La imagen no puede superar 2 MB', 'error');
    e.target.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = async () => {
    try {
      petFotoDataUrl = await redimensionarImagen(reader.result);
      aplicarFotoEnVistaPrevia(petFotoDataUrl);
      guardarEnLocalStorage();
      showToast('Foto cargada correctamente');
    } catch {
      showToast('No se pudo procesar la imagen', 'error');
      limpiarFotoMascota();
    }
  };
  reader.readAsDataURL(file);
});

document.getElementById('btnQuitarFoto').addEventListener('click', () => {
  limpiarFotoMascota();
  guardarEnLocalStorage();
  showToast('Foto eliminada', 'info');
});

petForm.addEventListener('submit', (e) => {
  e.preventDefault();

  actualizarEdadDesdeNacimiento();

  const nombre = document.getElementById('petNombre').value.trim();
  const chip = document.getElementById('petChip').value.trim();
  const raza = document.getElementById('petRaza').value.trim();
  const tipoSelect = document.getElementById('petTipo');
  const tipoTexto = tipoSelect.value;
  const nacimiento = document.getElementById('petNacimiento').value;
  const edad = document.getElementById('petEdad').value;
  const color = document.getElementById('petColor').value.trim();
  const dueno = document.getElementById('petDueno').value.trim();
  const comida = document.getElementById('petComida').value.trim();
  const habilidad = document.getElementById('petHabilidad').value.trim();
  const descripcion = document.getElementById('petDescripcion').value.trim();
  const tipoEmoji = obtenerEmojiMascota();
  const fechaNac = formatearFecha(nacimiento);

  if (!nacimiento || edad === '') {
    showToast('Indica la fecha de nacimiento para calcular la edad', 'error');
    return;
  }

  const textoFinal = construirTextoMascota({
    nombre, tipoTexto, raza, chip, color, edad, dueno, comida, habilidad, descripcion,
    fechaNac: nacimiento ? fechaNac : null,
  });
  ultimoTextoMascota = textoFinal;

  aplicarFotoEnTarjeta(petFotoDataUrl, tipoEmoji);
  document.getElementById('pcNombre').textContent = nombre.toUpperCase();
  document.getElementById('pcTipo').textContent = tipoTexto;
  document.getElementById('pcRaza').textContent = raza;
  document.getElementById('pcChip').textContent = chip;
  document.getElementById('pcNacimiento').textContent = fechaNac;
  document.getElementById('pcEdad').textContent = `${edad} año(s)`;
  document.getElementById('pcColor').textContent = color;
  document.getElementById('pcDueno').textContent = dueno;
  document.getElementById('pcMrz').textContent = generarLineaMrz(nombre, chip);

  const card = document.getElementById('petCard');
  card.classList.remove('hidden');
  card.classList.remove('filled');
  void card.offsetWidth;
  card.classList.add('filled');

  document.getElementById('templatePreview').classList.add('collapsed');

  mostrarAcciones(document.getElementById('petActions'));
  guardarEnLocalStorage();
  showToast('¡DNI de mascota generado! Descárgalo o imprímelo.');

  card.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

document.getElementById('btnResetPet').addEventListener('click', () => {
  petForm.reset();
  limpiarFotoMascota();
  blankDescWrap.style.display = 'none';
  actualizarContadorDescripcion();
  dispararActualizacionBlanks();

  document.getElementById('petCard').classList.add('hidden');
  document.getElementById('petCard').classList.remove('filled');
  document.getElementById('templatePreview').classList.remove('collapsed');
  document.getElementById('petActions').classList.add('hidden');
  document.getElementById('petActions').classList.remove('visible');
  ultimoTextoMascota = '';
  guardarEnLocalStorage();
  showToast('Formulario de mascota reiniciado', 'info');
});

document.getElementById('btnPrintPet').addEventListener('click', () => {
  document.body.classList.add('printing-pet');
  window.print();
});

window.addEventListener('afterprint', () => {
  document.body.classList.remove('printing-pet');
});

document.getElementById('btnDownloadPet').addEventListener('click', async () => {
  const card = document.getElementById('petCard');
  const nombre = document.getElementById('pcNombre').textContent.trim();
  const nombreArchivo = `Tarjeta_${sanitizarNombreArchivo(nombre)}.png`;
  const btn = document.getElementById('btnDownloadPet');

  setBotonCargando(btn, true);
  try {
    await descargarComoImagen(card, nombreArchivo);
  } finally {
    setBotonCargando(btn, false);
  }
});

document.getElementById('btnCopyPetText').addEventListener('click', async () => {
  if (!ultimoTextoMascota) {
    showToast('Genera la tarjeta antes de copiar el texto', 'error');
    return;
  }
  try {
    await navigator.clipboard.writeText(ultimoTextoMascota);
    showToast('Texto copiado al portapapeles');
  } catch {
    showToast('No se pudo copiar. Selecciona el texto manualmente.', 'error');
  }
});

actualizarContadorDescripcion();

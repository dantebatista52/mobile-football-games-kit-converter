const PP_ORIGIN = "https://www.photopea.com";
const THEME_STORAGE_KEY = "kit_converter_theme";

const ppFrame = document.getElementById("pp-frame");
const togglePpFrameBtn = document.getElementById("toggle-pp-frame-btn");

// Selector simple (1 imagen)
const singleKitInputContainer = document.getElementById("single-kit-input");
const kitInput = document.getElementById("kit-input");
const fileLabel = document.getElementById("file-label");

// Selector dual (FIFA 16 -> Football League: primero torso, luego shorts)
const fifa16InputsContainer = document.getElementById("fifa16-inputs");
const fifaTorsoInput = document.getElementById("fifa-torso-input");
const fifaTorsoLabel = document.getElementById("fifa-torso-label");
const fifaShortsDropzone = document.getElementById("fifa-shorts-dropzone");
const fifaShortsInput = document.getElementById("fifa-shorts-input");
const fifaShortsLabel = document.getElementById("fifa-shorts-label");

const convertBtn = document.getElementById("convert-btn");
const statusText = document.getElementById("status-text");
const previewBox = document.getElementById("preview-box");
const previewImg = document.getElementById("preview-img");
const downloadLink = document.getElementById("download-link");

const modeTabsContainer = document.getElementById("mode-tabs");
const modeBadgeEl = document.getElementById("mode-badge");
const modeTitleEl = document.getElementById("mode-title");
const modeDescriptionEl = document.getElementById("mode-description");
const sidebarModeNameEl = document.getElementById("sidebar-mode-name");

const themeToggleBtn = document.getElementById("theme-toggle");
const themeIconEl = document.getElementById("theme-icon");
const themeLabelEl = document.getElementById("theme-label");

const sidebarEl = document.getElementById("social-sidebar");
const sidebarToggleBtn = document.getElementById("sidebar-toggle");
const sidebarBackdropEl = document.getElementById("sidebar-backdrop");

// Controles específicos de dorsales para FTS 15
const ftsDorsalsPanel = document.getElementById("fts-dorsals-panel");
const dorsalShirtColorInput = document.getElementById("dorsal-shirt-color");
const dorsalShortsColorInput = document.getElementById("dorsal-shorts-color");
const shirtColorHexEl = document.getElementById("shirt-color-hex");
const shortsColorHexEl = document.getElementById("shorts-color-hex");

// Controles específicos de capas para Football League (PES 21 -> FL)
const flLayersPanel = document.getElementById("fl-layers-panel");
const flCuerpoVisibleInput = document.getElementById("fl-cuerpo-visible");
const flCuerpoPaintInput = document.getElementById("fl-cuerpo-paint");
const flCuerpoColorInput = document.getElementById("fl-cuerpo-color");
const flCuerpoHexEl = document.getElementById("fl-cuerpo-hex");

const flPantalonVisibleInput = document.getElementById("fl-pantalon-visible");
const flPantalonPaintInput = document.getElementById("fl-pantalon-paint");
const flPantalonColorInput = document.getElementById("fl-pantalon-color");
const flPantalonHexEl = document.getElementById("fl-pantalon-hex");

const flTorsoVisibleInput = document.getElementById("fl-torso-visible");
const flTorsoPaintInput = document.getElementById("fl-torso-paint");
const flTorsoColorInput = document.getElementById("fl-torso-color");
const flTorsoHexEl = document.getElementById("fl-torso-hex");

const flApplyLayersBtn = document.getElementById("fl-apply-layers-btn");

let activeModeId = getInitialModeId();
let templateBuffer = null;
let actionsBuffer = null;
let selectedKitFile = null;
let torsoKitFile = null;
let shortsKitFile = null;
let engineReady = false;
let isProcessing = false;
let ftsDorsalsReady = false;
let flLayersReady = false;
let ppFrameVisible = false;
let inspectTimer = null;
let loadToken = 0;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getInitialModeId() {
  const params = new URLSearchParams(window.location.search);
  const requested = params.get("mode");
  if (requested && CONVERSION_MODES[requested]) {
    return requested;
  }
  return DEFAULT_MODE_ID;
}

function isDualKitMode(mode = CONVERSION_MODES[activeModeId]) {
  return Boolean(mode && mode.requiresDualKit);
}

// --- Visibilidad temporal del iframe de Photopea ---
function setPhotopeaFrameVisible(visible) {
  ppFrameVisible = Boolean(visible);
  if (!ppFrame) return;

  if (ppFrameVisible) {
    ppFrame.classList.remove("w-0", "h-0", "opacity-0", "pointer-events-none");
    ppFrame.classList.add(
      "w-[90vw]",
      "max-w-4xl",
      "h-[75vh]",
      "opacity-100",
      "pointer-events-auto"
    );
    if (togglePpFrameBtn) togglePpFrameBtn.textContent = "Ocultar Photopea";
  } else {
    ppFrame.classList.add("w-0", "h-0", "opacity-0", "pointer-events-none");
    ppFrame.classList.remove(
      "w-[90vw]",
      "max-w-4xl",
      "h-[75vh]",
      "opacity-100",
      "pointer-events-auto"
    );
    if (togglePpFrameBtn) togglePpFrameBtn.textContent = "Mostrar Photopea";
  }
}

if (togglePpFrameBtn) {
  togglePpFrameBtn.addEventListener("click", () => {
    setPhotopeaFrameVisible(!ppFrameVisible);
  });
}

function clearInspectTimer() {
  if (inspectTimer) {
    clearTimeout(inspectTimer);
    inspectTimer = null;
  }
}

// --- Tema claro / oscuro ---
function applyTheme(theme) {
  const normalized = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", normalized);
  localStorage.setItem(THEME_STORAGE_KEY, normalized);

  if (normalized === "light") {
    themeIconEl.textContent = "🌙";
    themeLabelEl.textContent = "Tema oscuro";
  } else {
    themeIconEl.textContent = "☀️";
    themeLabelEl.textContent = "Tema claro";
  }
}

themeToggleBtn.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme") || "dark";
  applyTheme(current === "dark" ? "light" : "dark");
});

// --- Barra lateral móvil ---
function setSidebarOpen(isOpen) {
  if (isOpen) {
    sidebarEl.classList.remove("-translate-x-full");
    sidebarBackdropEl.classList.remove("hidden");
  } else {
    sidebarEl.classList.add("-translate-x-full");
    sidebarBackdropEl.classList.add("hidden");
  }
}

sidebarToggleBtn.addEventListener("click", () => {
  const isClosed = sidebarEl.classList.contains("-translate-x-full");
  setSidebarOpen(isClosed);
});

sidebarBackdropEl.addEventListener("click", () => setSidebarOpen(false));

// --- Selectores de color de dorsales (FTS 15) ---
function syncDorsalHexLabels() {
  if (shirtColorHexEl && dorsalShirtColorInput) {
    shirtColorHexEl.textContent = dorsalShirtColorInput.value.toUpperCase();
  }
  if (shortsColorHexEl && dorsalShortsColorInput) {
    shortsColorHexEl.textContent = dorsalShortsColorInput.value.toUpperCase();
  }
}

function resetFtsDorsalsPanel() {
  ftsDorsalsReady = false;
  if (ftsDorsalsPanel) {
    ftsDorsalsPanel.style.display = "none";
  }
}

function handleFtsDorsalColorChange() {
  syncDorsalHexLabels();
  if (activeModeId !== "pes21-fts15" || !ftsDorsalsReady || isProcessing) return;

  isProcessing = true;
  convertBtn.disabled = true;
  statusText.textContent = "Actualizando colores de dorsales...";

  applyFtsDorsalColors({
    ppWin: ppFrame.contentWindow,
    ppOrigin: PP_ORIGIN,
    shirtHex: dorsalShirtColorInput.value,
    shortsHex: dorsalShortsColorInput.value
  });
}

if (dorsalShirtColorInput) {
  dorsalShirtColorInput.addEventListener("input", handleFtsDorsalColorChange);
}
if (dorsalShortsColorInput) {
  dorsalShortsColorInput.addEventListener("input", handleFtsDorsalColorChange);
}
syncDorsalHexLabels();

// --- Controles de capas (Football League) ---
function syncFlHexLabels() {
  if (flCuerpoHexEl && flCuerpoColorInput) {
    flCuerpoHexEl.textContent = flCuerpoColorInput.value.toUpperCase();
  }
  if (flPantalonHexEl && flPantalonColorInput) {
    flPantalonHexEl.textContent = flPantalonColorInput.value.toUpperCase();
  }
  if (flTorsoHexEl && flTorsoColorInput) {
    flTorsoHexEl.textContent = flTorsoColorInput.value.toUpperCase();
  }
}

function resetFlLayersPanel() {
  flLayersReady = false;
  if (flLayersPanel) {
    flLayersPanel.style.display = "none";
  }
}

function handleFlLayersApply() {
  syncFlHexLabels();
  if (activeModeId !== "pes21-fl" || !flLayersReady || isProcessing) return;

  isProcessing = true;
  convertBtn.disabled = true;
  if (flApplyLayersBtn) flApplyLayersBtn.disabled = true;
  statusText.textContent = "Aplicando cambios en capas de Football League...";

  applyLayerColors({
    ppWin: ppFrame.contentWindow,
    ppOrigin: PP_ORIGIN,
    layerUpdates: [
      {
        name: "CuerpoCompleto",
        visible: flCuerpoVisibleInput ? flCuerpoVisibleInput.checked : true,
        applyColor: flCuerpoPaintInput ? flCuerpoPaintInput.checked : false,
        color: flCuerpoColorInput ? flCuerpoColorInput.value : "#ff0000"
      },
      {
        name: "Pantalón",
        visible: flPantalonVisibleInput ? flPantalonVisibleInput.checked : false,
        applyColor: flPantalonPaintInput ? flPantalonPaintInput.checked : false,
        color: flPantalonColorInput ? flPantalonColorInput.value : "#ff0000"
      },
      {
        name: "Torso",
        visible: flTorsoVisibleInput ? flTorsoVisibleInput.checked : false,
        applyColor: flTorsoPaintInput ? flTorsoPaintInput.checked : false,
        color: flTorsoColorInput ? flTorsoColorInput.value : "#ff0000"
      }
    ]
  });
}

if (flCuerpoColorInput) flCuerpoColorInput.addEventListener("input", syncFlHexLabels);
if (flPantalonColorInput) flPantalonColorInput.addEventListener("input", syncFlHexLabels);
if (flTorsoColorInput) flTorsoColorInput.addEventListener("input", syncFlHexLabels);
if (flApplyLayersBtn) flApplyLayersBtn.addEventListener("click", handleFlLayersApply);
syncFlHexLabels();

// --- Selección de kits después de haber elegido el modo ---
function setShortsStepEnabled(enabled) {
  if (!fifaShortsInput || !fifaShortsDropzone || !fifaShortsLabel) return;

  fifaShortsInput.disabled = !enabled;
  if (enabled) {
    fifaShortsDropzone.classList.remove("opacity-50", "pointer-events-none");
    fifaShortsDropzone.classList.add("cursor-pointer", "hover:border-brand-sky");
    if (!shortsKitFile) {
      fifaShortsLabel.textContent = "Seleccioná el tren inferior PNG";
      fifaShortsLabel.style.color = "var(--text-muted)";
    }
  } else {
    fifaShortsDropzone.classList.add("opacity-50", "pointer-events-none");
    fifaShortsDropzone.classList.remove("cursor-pointer", "hover:border-brand-sky");
    fifaShortsLabel.textContent = "Primero cargá el tren superior";
    fifaShortsLabel.style.color = "var(--text-muted)";
  }
}

function clearAllKitSelections() {
  selectedKitFile = null;
  torsoKitFile = null;
  shortsKitFile = null;

  if (kitInput) kitInput.value = "";
  if (fileLabel) fileLabel.textContent = "Ningún archivo elegido";

  if (fifaTorsoInput) fifaTorsoInput.value = "";
  if (fifaShortsInput) fifaShortsInput.value = "";
  if (fifaTorsoLabel) {
    fifaTorsoLabel.textContent = "Obligatorio primero";
  }
  setShortsStepEnabled(false);
}

function syncInputVisibilityForMode(mode) {
  const dual = isDualKitMode(mode);
  if (singleKitInputContainer) {
    singleKitInputContainer.style.display = dual ? "none" : "block";
  }
  if (fifa16InputsContainer) {
    fifa16InputsContainer.style.display = dual ? "block" : "none";
  }
}

function hasRequiredFilesForMode(mode = CONVERSION_MODES[activeModeId]) {
  if (isDualKitMode(mode)) {
    return Boolean(torsoKitFile && shortsKitFile);
  }
  return Boolean(selectedKitFile);
}

// --- Barra superior de modos (Paso 1: elegir modo de conversión) ---
function renderModeTabs() {
  modeTabsContainer.innerHTML = "";

  Object.values(CONVERSION_MODES).forEach((mode) => {
    const isActive = mode.id === activeModeId;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = mode.tabLabel;
    btn.setAttribute("aria-current", isActive ? "page" : "false");
    btn.className =
      "shrink-0 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition cursor-pointer border";

    if (isActive) {
      btn.className += " bg-brand-gold border-brand-gold";
      btn.style.color = "var(--btn-primary-text)";
    } else {
      btn.style.backgroundColor = "var(--bg-surface-alt)";
      btn.style.borderColor = "var(--border-subtle)";
      btn.style.color = "var(--text-main)";
    }

    btn.addEventListener("click", () => selectMode(mode.id));
    modeTabsContainer.appendChild(btn);
  });
}

function updateModeHeader(mode) {
  modeBadgeEl.textContent = mode.badge;
  modeTitleEl.textContent = mode.title;
  modeDescriptionEl.textContent = mode.description;
  sidebarModeNameEl.textContent = mode.tabLabel;
  document.title = `${mode.tabLabel} — Mobile Football Games Kit Converter by Kits PLS Argentina`;
}

async function selectMode(modeId) {
  if (!CONVERSION_MODES[modeId]) return;

  activeModeId = modeId;
  const mode = CONVERSION_MODES[modeId];

  const url = new URL(window.location.href);
  url.searchParams.set("mode", modeId);
  window.history.replaceState({}, "", url.toString());

  clearInspectTimer();
  isProcessing = false;
  clearAllKitSelections();
  resetFtsDorsalsPanel();
  resetFlLayersPanel();
  previewBox.style.display = "none";
  downloadLink.style.display = "none";
  setSidebarOpen(false);

  syncInputVisibilityForMode(mode);
  renderModeTabs();
  updateModeHeader(mode);
  await loadModeAssets(mode);
}

// --- Carga de recursos del modo ---
async function loadModeAssets(mode) {
  const currentToken = ++loadToken;
  templateBuffer = null;
  actionsBuffer = null;
  convertBtn.disabled = true;

  try {
    statusText.textContent = `Cargando recursos de ${mode.tabLabel}...`;
    const [psdRes, atnRes] = await Promise.all([
      fetch(mode.templateUrl),
      fetch(mode.actionsUrl)
    ]);

    if (!psdRes.ok || !atnRes.ok) {
      throw new Error(`Faltan archivos en assets para ${mode.id}`);
    }

    const [psdBuf, atnBuf] = await Promise.all([
      psdRes.arrayBuffer(),
      atnRes.arrayBuffer()
    ]);

    if (currentToken !== loadToken) return;

    templateBuffer = psdBuf;
    actionsBuffer = atnBuf;
    checkReadyState();
  } catch (err) {
    if (currentToken !== loadToken) return;
    statusText.textContent = `No se pudieron cargar los archivos de ${mode.tabLabel}. Verificá los nombres en ./assets/.`;
    convertBtn.textContent = "Convertir Kit";
  }
}

ppFrame.addEventListener("load", () => {
  setTimeout(() => {
    engineReady = true;
    checkReadyState();
  }, 1500);
});

function checkReadyState() {
  if (isProcessing) return;

  const mode = CONVERSION_MODES[activeModeId];
  if (engineReady && templateBuffer && actionsBuffer) {
    if (isDualKitMode(mode)) {
      if (!torsoKitFile) {
        statusText.textContent = "Modo listo. Ahora elegí primero el tren superior (torso_fifa16).";
      } else if (!shortsKitFile) {
        statusText.textContent = "Ahora elegí el tren inferior (shorts_fifa16).";
      } else {
        statusText.textContent = "Listo. Ambos kits cargados en orden para convertir.";
      }
    } else {
      statusText.textContent = "Modo listo. Ahora elegí un kit PNG para convertir.";
    }

    convertBtn.textContent = "Convertir Kit";
    convertBtn.disabled = !hasRequiredFilesForMode(mode);
  } else if (templateBuffer && actionsBuffer && !engineReady) {
    statusText.textContent = "Iniciando motor de edición...";
    convertBtn.disabled = true;
  }
}

// --- Paso 2A: Selección del archivo PNG (modos simples) ---
kitInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  if (file.type !== "image/png") {
    statusText.textContent = "Por favor, seleccioná un archivo en formato PNG.";
    kitInput.value = "";
    selectedKitFile = null;
    fileLabel.textContent = "Ningún archivo elegido";
    convertBtn.disabled = true;
    return;
  }

  selectedKitFile = file;
  fileLabel.textContent = file.name;
  resetFtsDorsalsPanel();
  resetFlLayersPanel();
  previewBox.style.display = "none";
  downloadLink.style.display = "none";
  checkReadyState();
});

// --- Paso 2B: Selección ordenada de 2 PNG (FIFA 16 -> Football League) ---
if (fifaTorsoInput) {
  fifaTorsoInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== "image/png") {
      statusText.textContent = "El tren superior debe ser un archivo PNG.";
      fifaTorsoInput.value = "";
      torsoKitFile = null;
      shortsKitFile = null;
      if (fifaShortsInput) fifaShortsInput.value = "";
      if (fifaTorsoLabel) fifaTorsoLabel.textContent = "Obligatorio primero";
      setShortsStepEnabled(false);
      convertBtn.disabled = true;
      return;
    }

    torsoKitFile = file;
    if (fifaTorsoLabel) fifaTorsoLabel.textContent = file.name;

    shortsKitFile = null;
    if (fifaShortsInput) fifaShortsInput.value = "";
    setShortsStepEnabled(true);

    previewBox.style.display = "none";
    downloadLink.style.display = "none";
    checkReadyState();
  });
}

if (fifaShortsInput) {
  fifaShortsInput.addEventListener("change", (e) => {
    if (!torsoKitFile) {
      statusText.textContent = "Primero debés cargar el tren superior.";
      fifaShortsInput.value = "";
      setShortsStepEnabled(false);
      return;
    }

    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== "image/png") {
      statusText.textContent = "El tren inferior debe ser un archivo PNG.";
      fifaShortsInput.value = "";
      shortsKitFile = null;
      if (fifaShortsLabel) {
        fifaShortsLabel.textContent = "Seleccioná el tren inferior PNG";
        fifaShortsLabel.style.color = "var(--text-muted)";
      }
      convertBtn.disabled = true;
      return;
    }

    shortsKitFile = file;
    if (fifaShortsLabel) {
      fifaShortsLabel.textContent = file.name;
      fifaShortsLabel.style.color = "";
      fifaShortsLabel.className = "text-brand-sky ml-1";
    }

    previewBox.style.display = "none";
    downloadLink.style.display = "none";
    checkReadyState();
  });
}

// --- Respuestas de Photopea ---
window.addEventListener("message", (event) => {
  if (event.origin !== PP_ORIGIN) return;

  if (event.data instanceof ArrayBuffer) {
    clearInspectTimer();

    const blob = new Blob([event.data], { type: "image/png" });
    const url = URL.createObjectURL(blob);

    const mode = CONVERSION_MODES[activeModeId];
    const suffix = mode ? mode.id.toUpperCase().replace(/[^A-Z0-9]+/g, "_") : "CONVERTIDO";
    const sourceFile = isDualKitMode(mode) ? torsoKitFile : selectedKitFile;
    const baseName = sourceFile
      ? sourceFile.name.replace(/\.[^/.]+$/, "")
      : "kit";

    previewImg.src = url;
    downloadLink.href = url;
    downloadLink.download = `${baseName}_${suffix}.png`;

    previewBox.style.display = "block";
    downloadLink.style.display = "block";
    statusText.textContent = "¡Conversión completada con éxito!";

    if (activeModeId === "pes21-fts15" && ftsDorsalsPanel) {
      ftsDorsalsReady = true;
      ftsDorsalsPanel.style.display = "block";
      resetFlLayersPanel();
    } else if (activeModeId === "pes21-fl" && flLayersPanel) {
      flLayersReady = true;
      flLayersPanel.style.display = "block";
      resetFtsDorsalsPanel();
    } else {
      resetFtsDorsalsPanel();
      resetFlLayersPanel();
    }

    isProcessing = false;
    convertBtn.disabled = false;
    if (flApplyLayersBtn) flApplyLayersBtn.disabled = false;
    convertBtn.textContent = "Convertir otro Kit";
  } else if (typeof event.data === "string" && event.data.startsWith("ERROR_PP:")) {
    clearInspectTimer();
    setPhotopeaFrameVisible(true);
    statusText.textContent = "Ocurrió un error al procesar el kit en el editor. Se abrió Photopea para revisar.";
    console.error(event.data);
    isProcessing = false;
    convertBtn.disabled = false;
    if (flApplyLayersBtn) flApplyLayersBtn.disabled = false;
    convertBtn.textContent = "Reintentar";
  }
});

function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// --- Flujo principal de conversión ---
convertBtn.addEventListener("click", async () => {
  const mode = CONVERSION_MODES[activeModeId];
  if (!mode || !templateBuffer || !actionsBuffer || isProcessing) return;
  if (!hasRequiredFilesForMode(mode)) return;

  clearInspectTimer();
  isProcessing = true;
  convertBtn.disabled = true;
  if (flApplyLayersBtn) flApplyLayersBtn.disabled = true;
  convertBtn.textContent = "Convirtiendo...";
  resetFtsDorsalsPanel();
  resetFlLayersPanel();
  previewBox.style.display = "none";
  downloadLink.style.display = "none";

  const ppWin = ppFrame.contentWindow;

  try {
    statusText.textContent = "Cargando plantilla base...";
    ppWin.postMessage(`
      while (app.documents.length > 0) {
        app.activeDocument.close(SaveOptions.DONOTSAVECHANGES);
      }
    `, PP_ORIGIN);
    await delay(400);

    ppWin.postMessage(templateBuffer.slice(0), PP_ORIGIN);
    await delay(1200);

    const dual = isDualKitMode(mode);
    const kitDataUrl = !dual && selectedKitFile
      ? await fileToDataURL(selectedKitFile)
      : null;
    const torsoDataUrl = dual && torsoKitFile
      ? await fileToDataURL(torsoKitFile)
      : null;
    const shortsDataUrl = dual && shortsKitFile
      ? await fileToDataURL(shortsKitFile)
      : null;

    inspectTimer = setTimeout(() => {
      if (isProcessing) {
        setPhotopeaFrameVisible(true);
        statusText.textContent =
          "Tardó más de lo esperado: se mostró Photopea para revisar si hay algún aviso o error en la acción.";
      }
    }, 5000);

    await mode.executeConversion({
      ppWin,
      ppOrigin: PP_ORIGIN,
      selectedKitFile,
      kitDataUrl,
      torsoKitFile,
      shortsKitFile,
      torsoDataUrl,
      shortsDataUrl,
      templateBuffer,
      actionsBuffer,
      shirtColor: dorsalShirtColorInput ? dorsalShirtColorInput.value : "#ffffff",
      shortsColor: dorsalShortsColorInput ? dorsalShortsColorInput.value : "#ffffff",
      setStatus: (msg) => {
        statusText.textContent = msg;
      },
      delay
    });
  } catch (err) {
    clearInspectTimer();
    setPhotopeaFrameVisible(true);
    statusText.textContent = err.message || "Error inesperado durante la conversión.";
    console.error(err);
    isProcessing = false;
    convertBtn.disabled = false;
    if (flApplyLayersBtn) flApplyLayersBtn.disabled = false;
    convertBtn.textContent = "Reintentar";
  }
});

// --- Inicialización ---
applyTheme(localStorage.getItem(THEME_STORAGE_KEY) || "dark");
syncInputVisibilityForMode(CONVERSION_MODES[activeModeId]);
setShortsStepEnabled(false);
renderModeTabs();
updateModeHeader(CONVERSION_MODES[activeModeId]);
loadModeAssets(CONVERSION_MODES[activeModeId]);

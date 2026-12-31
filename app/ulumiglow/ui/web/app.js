/* =====================================================================
   UlumiGlow - comportamiento de la interfaz
   Habla con Python a través de window.pywebview.api (ver ui/window.py).
   ===================================================================== */

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const api = () => window.pywebview.api;
const root = document.documentElement.style;

let cfg = null;        // config actual (espejo de config.json)
let monitors = [];

// ---------- Guardado con espera (los sliders mandan muchos cambios) ----------
let pending = {}, saveTimer = null;
function save(patch) {
  Object.assign(cfg, patch);
  Object.assign(pending, patch);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { api().set_config(pending); pending = {}; }, 120);
}

// ---------- Utilidades de color ----------
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const toHex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

function hsvToHex(h, s, v = 1) {
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return toHex(f(5) * 255, f(3) * 255, f(1) * 255);
}
function hexToHsv(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: max ? d / max : 0 };
}

// ---------- Encendido y modos ----------
function renderPower() {
  $("#power").textContent = cfg.enabled ? "Encendida" : "Apagada";
  $("#power").setAttribute("aria-pressed", cfg.enabled);
}
function renderMode() {
  document.body.dataset.mode = cfg.mode;
  $$(".mode").forEach((b) => b.classList.toggle("active", b.dataset.mode === cfg.mode));
  renderStrip();
  if (cfg.mode === "ambilight") loadShot();
}
// Con un preset se prende ese lado; en cualquier otro caso, toda la tira.
function renderStrip() {
  const side = cfg.mode === "ambilight" ? cfg.zone.preset : "full";
  const all = side === "full" || side === "custom";
  $$(".edge").forEach((e) => e.classList.toggle("lit", all || e.dataset.preset === side));
  $("#glow").className = "glow " + (all ? "" : side);
}
function showSettings(on) {
  document.body.classList.toggle("show-settings", on);
  $("#btn-settings").textContent = on ? "Listo" : "Ajustes";
}
$("#power").onclick = () => { save({ enabled: !cfg.enabled }); renderPower(); };
$$(".mode").forEach((b) => {
  b.dataset.label = b.textContent;
  b.onclick = () => { save({ mode: b.dataset.mode, enabled: true }); showSettings(false); renderPower(); renderMode(); };
});
$("#btn-settings").onclick = () => showSettings(!document.body.classList.contains("show-settings"));

// ---------- Pantalla: zona de captura ----------
const presetRect = (preset, d) => ({
  top: { x: 0, y: 0, w: 1, h: d },
  bottom: { x: 0, y: 1 - d, w: 1, h: d },
  left: { x: 0, y: 0, w: d, h: 1 },
  right: { x: 1 - d, y: 0, w: d, h: 1 },
  full: { x: 0, y: 0, w: 1, h: 1 },
}[preset]);

function setZone(preset, rect) {
  save({ zone: { ...cfg.zone, preset, ...(rect || presetRect(preset, cfg.zone.depth)) } });
  renderZone();
}
function renderZone() {
  const z = cfg.zone, depth = Math.round(z.depth * 100);
  Object.assign($("#zone").style, { left: z.x * 100 + "%", top: z.y * 100 + "%", width: z.w * 100 + "%", height: z.h * 100 + "%" });
  $("#depth").value = depth;
  $("#depth-out").textContent = depth + " %";
  $("#depth-field").classList.toggle("off", z.preset === "full" || z.preset === "custom");
  $("#depth").disabled = z.preset === "full" || z.preset === "custom";
  $("#btn-full").setAttribute("aria-pressed", z.preset === "full");
  renderStrip();
}
$("#btn-full").onclick = () => setZone("full");
$$(".edge").forEach((e) => (e.onclick = () => {
  const changed = cfg.mode !== "ambilight" || !cfg.enabled;
  if (changed) { save({ mode: "ambilight", enabled: true }); renderPower(); renderMode(); }
  setZone(e.dataset.preset);
}));
$("#depth").oninput = (e) => {
  cfg.zone.depth = e.target.value / 100;
  setZone(cfg.zone.preset);
};

// La pantalla dibujada respeta la proporción del monitor elegido.
function renderMonitors() {
  const sel = $("#monitor");
  sel.innerHTML = monitors.map((m) =>
    `<option value="${m.index}">Pantalla ${m.index}, ${m.width} × ${m.height}</option>`).join("");
  sel.value = cfg.monitor;
  const m = monitors.find((m) => m.index === cfg.monitor) || monitors[0];
  if (!m) return;
  const w = Math.min(414, (228 * m.width) / m.height);
  root.setProperty("--sw", w + "px");
  root.setProperty("--sh", (w * m.height) / m.width + "px");
}
$("#monitor").onchange = (e) => { save({ monitor: +e.target.value }); renderMonitors(); loadShot(); };

async function loadShot() {
  try { $("#shot").src = await api().get_screenshot(cfg.monitor); } catch (e) { /* sin captura */ }
}
$("#refresh-shot").onclick = loadShot;

// ---------- Arrastrar sobre la pantalla: marca una zona o elige un color ----------
(function dragScreen() {
  const screen = $("#screen");
  let start = null, rect = null;
  const point = (e) => {
    const r = screen.getBoundingClientRect();
    return { x: clamp((e.clientX - r.left) / r.width, 0, 1), y: clamp((e.clientY - r.top) / r.height, 0, 1) };
  };
  const move = (e) => {
    if (!start) return;
    const p = point(e);
    if (cfg.mode === "fixed") return setFixed(hsvToHex(Math.min(p.x * 360, 359), 1 - p.y), p);
    const w = Math.abs(start.x - p.x), h = Math.abs(start.y - p.y);
    if (w < 0.02 || h < 0.02) return;   // un clic suelto no cambia la zona
    rect = { x: Math.min(start.x, p.x), y: Math.min(start.y, p.y), w, h };
    Object.assign(cfg.zone, rect, { preset: "custom" });
    renderZone();
  };
  screen.onpointerdown = (e) => {
    if (cfg.mode === "audio" || document.body.classList.contains("intro")) return;
    start = point(e); rect = null;
    screen.setPointerCapture(e.pointerId);
    if (cfg.mode === "fixed") move(e);
  };
  screen.onpointermove = move;
  screen.onpointerup = screen.onpointercancel = () => {
    if (rect) setZone("custom", rect);
    start = rect = null;
  };
})();

// ---------- Color fijo ----------
const SWATCHES = ["#2f7bff", "#22c3ee", "#2ee26a", "#ffd400", "#ff7a1a", "#ff2a3d", "#8a4dff", "#ffffff"];
$("#swatches").innerHTML = SWATCHES.map((c) =>
  `<button class="swatch" data-color="${c}" style="--c:${c}" title="${c}" aria-label="${c}"></button>`).join("");
$$(".swatch").forEach((s) => (s.onclick = () => setFixed(s.dataset.color)));

function setFixed(hex, at) {
  save({ fixed_color: hex.toLowerCase() });
  renderFixed(at);
}
function renderFixed(at) {
  const hex = cfg.fixed_color, { h, s } = hexToHsv(hex);
  const p = at || { x: h / 360, y: 1 - s };
  Object.assign($("#knob").style, { left: p.x * 100 + "%", top: p.y * 100 + "%", background: hex });
  if (document.activeElement !== $("#hex")) $("#hex").value = hex;
  $$(".swatch").forEach((b) => b.classList.toggle("active", b.dataset.color === hex));
}
$("#hex").oninput = (e) => {
  const v = "#" + e.target.value.trim().replace(/^#/, "");
  if (/^#[0-9a-f]{6}$/i.test(v)) setFixed(v);
};

// ---------- Audio: los últimos latidos que se mandaron a la tira ----------
const beats = Array.from({ length: 20 }, () => ({ level: 0, color: "transparent" }));
$("#bars").innerHTML = beats.map(() => "<i></i>").join("");
function renderBeats(level, color) {
  beats.push({ level, color });
  beats.shift();
  $$("#bars i").forEach((bar, i) => {
    bar.style.height = beats[i].level * 100 + "%";
    bar.style.background = beats[i].color;
  });
}

// ---------- Ajustes ----------
function renderGeneral() {
  $("#brightness").value = cfg.brightness;
  $("#bright-out").textContent = cfg.brightness + " %";
  $("#curve").value = cfg.curve;
}
$("#brightness").oninput = (e) => { save({ brightness: +e.target.value }); renderGeneral(); };
$("#curve").onchange = (e) => save({ curve: e.target.value });

function renderPorts(ports) {
  const list = [...new Set([...ports, cfg.port].filter(Boolean))];
  $("#port").innerHTML = `<option value="">Automático</option>` + list.map((p) => `<option>${p}</option>`).join("");
  $("#port").value = cfg.port;
}
$("#port").onfocus = async () => renderPorts(await api().get_ports());
$("#port").onchange = (e) => save({ port: e.target.value });

// ---------- Ventana ----------
$("#btn-hide").onclick = () => api().hide();
$("#btn-min").onclick = () => api().minimize();
$("#new-version").onclick = () => api().open_release();

// ---------- Estado en vivo (color que se está enviando) ----------
async function poll() {
  try {
    const st = await api().get_status();
    // Cómo se ve ese PWM a ojo: intensidad por un lado, color a brillo pleno por el otro
    const seen = st.rgb.map((c) => (c / 255) ** (1 / 2.2));
    const max = Math.max(...seen), level = st.enabled ? max : 0;
    const color = max ? toHex(...seen.map((c) => (c * 255) / max)) : "#51629e";
    root.setProperty("--live", color);
    root.setProperty("--level", level.toFixed(3));
    $("#device-status").textContent = st.status;
    $("#device").classList.toggle("ok", st.connected);
    $("#new-version").hidden = !st.new_version;
    $("#new-version").textContent = `Hay una versión nueva: ${st.new_version}`;
    if (st.mode === "audio") renderBeats(level, color);
    if (st.enabled !== cfg.enabled || st.mode !== cfg.mode) {   // cambió desde la bandeja
      cfg.enabled = st.enabled; cfg.mode = st.mode;
      renderPower(); renderMode();
    }
  } catch (e) { /* la ventana se está cerrando */ }
  setTimeout(poll, cfg.mode === "audio" ? 80 : 200);
}

// ---------- Intro ----------
function startIntro() {
  const body = document.body.classList;
  body.add("intro");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) body.add("done");
  const close = () => body.remove("intro", "done");
  $("#intro-skip").onclick = () => body.add("done");
  $("#intro-config").onclick = close;
  $("#intro-tray").onclick = () => { api().hide(); close(); };
}

// ---------- Arranque ----------
async function init() {
  const state = await api().get_state();
  cfg = state.config;
  monitors = state.monitors;
  $("#version").textContent = "Versión " + state.version;
  if (state.intro) startIntro();
  renderMonitors(); renderPower(); renderMode(); renderZone(); renderFixed(); renderGeneral();
  renderPorts(state.ports);
  poll();
}

if (window.pywebview && window.pywebview.api) init();
else window.addEventListener("pywebviewready", init, { once: true });

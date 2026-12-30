'use strict';

// Tabla de records local (top 5, mejor combo y líneas máximas) guardada en localStorage.
const Records = (() => {
  const KEY = 'records';
  const MAX_ENTRIES = 5;
  const NAME_LENGTH = 12;
  const DEFAULT_NAME = 'Anónimo';

  const panel = document.getElementById('gameover-records');
  const notice = document.getElementById('record-notice');
  const form = document.getElementById('record-form');
  const input = document.getElementById('record-name');

  let data = sanitize(null);
  let pending = null;  // partida que entra en el top y aún no se ha guardado
  let highlight = -1;  // fila recién guardada
  let writeFailed = false;

  function count(v) {
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  }

  function cleanName(v) {
    return (typeof v === 'string' ? v.trim().slice(0, NAME_LENGTH) : '') || DEFAULT_NAME;
  }

  // Descarta cualquier cosa que no tenga la forma esperada
  function sanitize(raw) {
    const top = (Array.isArray(raw?.top) ? raw.top : [])
      .filter(e => e && count(e.score) > 0)
      .map(e => ({ name: cleanName(e.name), score: count(e.score), lines: count(e.lines), level: count(e.level) || 1 }))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_ENTRIES);
    return { top, bestCombo: count(raw?.bestCombo), maxLines: count(raw?.maxLines) };
  }

  // Se relee antes de modificar para no pisar lo guardado desde otra pestaña
  function load() {
    if (writeFailed) return; // lo almacenado está atrasado respecto a la memoria
    let stored;
    try { stored = localStorage.getItem(KEY); } catch (e) { return; } // sin almacenamiento: queda la copia en memoria
    try { data = sanitize(JSON.parse(stored)); } catch (e) { data = sanitize(null); }
  }

  function store() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      writeFailed = false;
    } catch (e) {
      writeFailed = true;
    }
  }

  function qualifies(score) {
    return score > 0 && (data.top.length < MAX_ENTRIES || score > data.top[MAX_ENTRIES - 1].score);
  }

  function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function row(cellTag, values) {
    const tr = element('tr');
    values.forEach(v => tr.append(element(cellTag, '', v)));
    return tr;
  }

  function buildTable() {
    const table = element('table', 'records-table');
    const head = element('thead');
    head.append(row('th', ['#', 'Nombre', 'Puntos', 'Líneas', 'Nivel']));
    const body = element('tbody');
    data.top.forEach((e, i) => {
      const tr = row('td', [i + 1, e.name, e.score.toLocaleString(), e.lines, e.level]);
      if (i === highlight) tr.className = 'record-new';
      body.append(tr);
    });
    table.append(head, body);
    return table;
  }

  function hideEntry() {
    form.classList.add('hidden');
    notice.classList.add('hidden');
  }

  function render() {
    document.querySelectorAll('[data-records]').forEach(slot => {
      const reset = element('button', 'records-reset', 'Borrar records');
      reset.type = 'button';
      reset.addEventListener('click', () => {
        reset.blur();
        if (!confirm('¿Borrar todos los records? Esta acción no se puede deshacer.')) return;
        data = sanitize(null);
        pending = null; // la marca sin guardar también se borra
        highlight = -1;
        hideEntry();
        store();
        render();
      });
      slot.replaceChildren(
        element('p', 'records-title', 'RÉCORDS'),
        data.top.length ? buildTable() : element('p', 'records-empty', 'Todavía no hay records'),
        element('p', 'records-stats', `Mejor combo: ${data.bestCombo} · Líneas máx.: ${data.maxLines}`),
        reset,
      );
    });
  }

  function save() {
    if (!pending) return;
    const entry = { name: cleanName(input.value), ...pending };
    pending = null;
    load();
    // a igualdad de puntos, la marca más antigua queda por delante
    let pos = data.top.findIndex(e => e.score < entry.score);
    if (pos === -1) pos = data.top.length;
    data.top.splice(pos, 0, entry);
    data.top.length = Math.min(data.top.length, MAX_ENTRIES);
    highlight = pos < MAX_ENTRIES ? pos : -1;
    store();
    hideEntry();
    render();
  }

  function gameOver({ score, lines, level, combo }) {
    load();
    data.bestCombo = Math.max(data.bestCombo, combo);
    data.maxLines = Math.max(data.maxLines, lines);
    store();

    highlight = -1;
    pending = qualifies(score) ? { score, lines, level } : null;
    input.value = '';
    form.classList.toggle('hidden', !pending);
    notice.classList.toggle('hidden', !pending);
    panel.classList.remove('hidden');
    render();
    if (pending) input.focus();
  }

  // Si se reinicia sin guardar, la marca se guarda con lo que haya escrito
  function newGame() {
    save();
    highlight = -1;
    panel.classList.add('hidden');
    render();
  }

  input.maxLength = NAME_LENGTH;
  // evita que un Space mantenido al terminar la partida llene el campo
  input.addEventListener('input', () => { input.value = input.value.trimStart(); });
  // una tecla que seguía pulsada al terminar la partida no escribe en el campo
  input.addEventListener('keydown', e => {
    if (e.repeat && e.key.length === 1) e.preventDefault();
  });
  // cerrar o recargar sin guardar tampoco pierde la marca
  window.addEventListener('pagehide', save);
  form.addEventListener('submit', e => {
    e.preventDefault();
    save();
  });

  load();
  render();

  return { gameOver, newGame };
})();

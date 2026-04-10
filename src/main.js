import { parseCron } from './parser.js';
import { nextRuns, formatInTz } from './nextRuns.js';
import { explain } from './explain.js';
import { MESSAGES, DISPLAY_TZS, tzById } from './i18n.js';

const $ = (id) => document.getElementById(id);

const state = {
  cron: '*/5 * * * *',
  sourceTz: 'JST',
  lang: 'ja',
};

function readQuery() {
  const q = new URLSearchParams(location.search);
  if (q.has('cron')) state.cron = q.get('cron');
  if (q.has('tz')) state.sourceTz = q.get('tz');
  if (q.has('lang')) state.lang = q.get('lang');
}

function writeQuery() {
  const q = new URLSearchParams();
  q.set('cron', state.cron);
  q.set('tz', state.sourceTz);
  q.set('lang', state.lang);
  const url = `${location.pathname}?${q.toString()}`;
  history.replaceState(null, '', url);
  return location.origin + url;
}

function applyMessages() {
  const m = MESSAGES[state.lang];
  document.title = m.title;
  document.documentElement.lang = state.lang;
  $('title').textContent = m.title;
  $('subtitle').textContent = m.subtitle;
  $('cron-label').textContent = m.cronLabel;
  $('tz-label').textContent = m.sourceTzLabel;
  $('lang-label').textContent = m.langLabel;
  $('share-btn').textContent = m.share;
  $('explanation-heading').textContent = m.explanationHeading;
  $('next-heading').textContent = m.nextRunsHeading;
  $('footer').textContent = m.footer;

  const theadIndex = document.querySelector('#next-table thead th.index-col');
  if (theadIndex) theadIndex.textContent = m.indexCol;
}

function buildTzHeaders() {
  const row = document.querySelector('#next-table thead tr');
  row.innerHTML = '';
  const th0 = document.createElement('th');
  th0.className = 'index-col';
  th0.textContent = MESSAGES[state.lang].indexCol;
  row.appendChild(th0);
  for (const tz of DISPLAY_TZS) {
    const th = document.createElement('th');
    th.textContent = tz.label;
    if (tz.id === state.sourceTz) th.classList.add('source-tz');
    row.appendChild(th);
  }
}

function buildSourceTzOptions() {
  const sel = $('source-tz');
  sel.innerHTML = '';
  for (const tz of DISPLAY_TZS) {
    const opt = document.createElement('option');
    opt.value = tz.id;
    opt.textContent = tz.label;
    if (tz.id === state.sourceTz) opt.selected = true;
    sel.appendChild(opt);
  }
}

function buildLangOptions() {
  const sel = $('lang-select');
  sel.innerHTML = '';
  for (const lang of ['ja', 'en']) {
    const opt = document.createElement('option');
    opt.value = lang;
    opt.textContent = lang.toUpperCase();
    if (lang === state.lang) opt.selected = true;
    sel.appendChild(opt);
  }
}

function render() {
  applyMessages();
  buildSourceTzOptions();
  buildLangOptions();
  buildTzHeaders();

  $('cron-input').value = state.cron;

  const m = MESSAGES[state.lang];
  const errBox = $('error');
  const tableWrap = $('table-wrap');
  const explBox = $('explanation');

  const { ast, error } = parseCron(state.cron);
  if (error) {
    errBox.textContent = `${m.errorPrefix}: ${error}`;
    errBox.hidden = false;
    tableWrap.hidden = true;
    explBox.innerHTML = '';
    writeQuery();
    return;
  }
  errBox.hidden = true;

  // Explanation
  explBox.innerHTML = '';
  const fields = explain(ast, state.lang);
  for (const f of fields) {
    const row = document.createElement('div');
    row.className = 'expl-row';
    const label = document.createElement('span');
    label.className = 'expl-label';
    label.textContent = f.label;
    const text = document.createElement('span');
    text.className = 'expl-text';
    text.textContent = f.text;
    row.appendChild(label);
    row.appendChild(text);
    explBox.appendChild(row);
  }

  // Next runs
  const source = tzById(state.sourceTz);
  const runs = nextRuns(ast, source.iana, Date.now(), 10);
  const tbody = document.querySelector('#next-table tbody');
  tbody.innerHTML = '';

  if (runs.length === 0) {
    const row = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = DISPLAY_TZS.length + 1;
    td.className = 'no-matches';
    td.textContent = m.noMatches;
    row.appendChild(td);
    tbody.appendChild(row);
  } else {
    runs.forEach((ms, i) => {
      const tr = document.createElement('tr');
      const idx = document.createElement('td');
      idx.className = 'index-col';
      idx.textContent = String(i + 1);
      tr.appendChild(idx);
      for (const tz of DISPLAY_TZS) {
        const td = document.createElement('td');
        td.textContent = formatInTz(ms, tz.iana);
        if (tz.id === state.sourceTz) td.classList.add('source-tz');
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    });
  }

  tableWrap.hidden = false;
  writeQuery();
}

function wireEvents() {
  $('cron-input').addEventListener('input', (e) => {
    state.cron = e.target.value;
    render();
  });
  $('source-tz').addEventListener('change', (e) => {
    state.sourceTz = e.target.value;
    render();
  });
  $('lang-select').addEventListener('change', (e) => {
    state.lang = e.target.value;
    render();
  });
  $('share-btn').addEventListener('click', async () => {
    const url = writeQuery();
    try {
      await navigator.clipboard.writeText(url);
      const m = MESSAGES[state.lang];
      const btn = $('share-btn');
      const orig = btn.textContent;
      btn.textContent = m.shared;
      setTimeout(() => (btn.textContent = orig), 1500);
    } catch (e) {
      // ignore clipboard failures
    }
  });
}

readQuery();
wireEvents();
render();

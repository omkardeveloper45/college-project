/* ============================================================
   PIṄGALA'S CHANDAḤŚĀSTRA — script.js
   All logic is vanilla JavaScript. No frameworks, no libraries.
   Sections:
     1. Utilities (toast, validation, binary/pattern helpers)
     2. Loading screen + binary rain background
     3. Theme toggle + nav burger
     4. Prastāra Generator + Pattern Counter
     5. Binary Calculator
     6. Decimal <-> Pingala Converters
     7. Pattern Search
     8. Pattern Statistics
     9. Test Case Simulator
   ============================================================ */

/* ---------- global state shared across sections ---------- */
const state = {
  lastGenerated: [],   // array of {decimal, binary, pattern}
  lastN: 0
};

const MAX_N = 10; // safety cap so 2^n stays small & responsive

/* ============================================================
   1. UTILITIES
   ============================================================ */

/** Show a small toast notification. type: 'error' | 'success' | 'info' */
function showToast(message, type = 'error') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

/**
 * Validate an integer field for n (syllable count).
 * Rejects: empty, letters, negative, zero, decimals, n > MAX_N.
 * Returns a number, or null (and shows a toast) if invalid.
 */
function validateN(raw, { allowZero = false } = {}) {
  const trimmed = String(raw).trim();
  if (trimmed === '') {
    showToast('Please enter a value for n — the field cannot be empty.');
    return null;
  }
  if (!/^-?\d+$/.test(trimmed)) {
    showToast('n must be a whole number. Letters and symbols are not allowed.');
    return null;
  }
  const value = parseInt(trimmed, 10);
  if (value < 0) {
    showToast('n cannot be negative. Please enter a positive whole number.');
    return null;
  }
  if (value === 0 && !allowZero) {
    showToast('n must be at least 1.');
    return null;
  }
  if (value > MAX_N) {
    showToast(`n is too large for this generator. Please enter a value from 1 to ${MAX_N}.`);
    return null;
  }
  return value;
}

/** Validate a binary string: only 0s and 1s, not empty. */
function validateBinary(raw) {
  const trimmed = String(raw).trim();
  if (trimmed === '') {
    showToast('Please enter a binary number.');
    return null;
  }
  if (!/^[01]+$/.test(trimmed)) {
    showToast('Binary numbers may only contain the digits 0 and 1.');
    return null;
  }
  if (trimmed.length > 20) {
    showToast('Please keep binary input to 20 digits or fewer.');
    return null;
  }
  return trimmed;
}

/** Validate a decimal (non-negative integer) string. */
function validateDecimal(raw) {
  const trimmed = String(raw).trim();
  if (trimmed === '') {
    showToast('Please enter a decimal number.');
    return null;
  }
  if (!/^\d+$/.test(trimmed)) {
    showToast('Decimal number must be a non-negative whole number.');
    return null;
  }
  return parseInt(trimmed, 10);
}

/**
 * Validate and normalise a Laghu/Guru pattern string.
 * Accepts letters L and G, case-insensitive, with or without spaces.
 * Returns an array of 'L'/'G', or null on failure.
 */
function validatePattern(raw) {
  const trimmed = String(raw).trim();
  if (trimmed === '') {
    showToast('Please enter a pattern using L (Laghu) and G (Guru).');
    return null;
  }
  const cleaned = trimmed.replace(/\s+/g, '').toUpperCase();
  if (!/^[LG]+$/.test(cleaned)) {
    showToast('A pattern may only contain the letters L (Laghu) and G (Guru).');
    return null;
  }
  if (cleaned.length > 20) {
    showToast('Please keep patterns to 20 symbols or fewer.');
    return null;
  }
  return cleaned.split('');
}

/** Convert a bit-string ('0'/'1') to an array of 'L'/'G'. */
function bitsToPattern(bits) {
  return bits.split('').map(b => (b === '0' ? 'L' : 'G'));
}

/** Convert an array/string of 'L'/'G' to a bit-string. */
function patternToBits(patternArr) {
  return patternArr.map(p => (p === 'L' ? '0' : '1')).join('');
}

/** Zero-pad a binary string produced by Number.toString(2) to length n. */
function toBinaryPadded(num, n) {
  return num.toString(2).padStart(n, '0');
}

/** Count Guru (G) and Laghu (L) occurrences in a pattern array/string. */
function countGL(patternArr) {
  const arr = Array.isArray(patternArr) ? patternArr : patternArr.split('');
  const guru = arr.filter(c => c === 'G').length;
  const laghu = arr.filter(c => c === 'L').length;
  return { guru, laghu };
}

/** Trigger a text file download in the browser. */
function downloadTextFile(filename, text) {
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Copy text to the clipboard with a toast confirmation. */
function copyToClipboard(text, label = 'Output') {
  navigator.clipboard.writeText(text).then(
    () => showToast(`${label} copied to clipboard.`, 'success'),
    () => showToast('Could not copy — please copy manually.')
  );
}

/* ============================================================
   2. LOADING SCREEN + BINARY RAIN
   ============================================================ */

window.addEventListener('load', () => {
  const loader = document.getElementById('loading-screen');
  setTimeout(() => loader.classList.add('hide'), 550);
});

(function buildBinaryRain() {
  const rain = document.getElementById('binary-rain');
  if (!rain) return;
  const cols = 40;
  const rowsPerCol = 18;
  let html = '';
  for (let c = 0; c < cols; c++) {
    let colStr = '';
    for (let r = 0; r < rowsPerCol; r++) {
      colStr += Math.random() > 0.5 ? '1' : '0';
    }
    html += colStr.split('').join('\n') + '   ';
  }
  rain.textContent = html;
})();

/* ============================================================
   3. THEME TOGGLE + NAV BURGER
   ============================================================ */

(function themeInit() {
  const saved = localStorage.getItem('pingala-theme');
  if (saved === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  const btn = document.getElementById('theme-toggle');
  btn.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('pingala-theme', 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('pingala-theme', 'dark');
    }
  });
})();

(function navInit() {
  const burger = document.getElementById('nav-burger');
  const nav = document.getElementById('site-nav');
  burger.addEventListener('click', () => nav.classList.toggle('open'));
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));
})();

/* ============================================================
   4. PRASTĀRA GENERATOR + PATTERN COUNTER
   ============================================================ */

function renderVisualization(rows) {
  const viz = document.getElementById('gen-viz');
  viz.innerHTML = '';
  rows.forEach((row, idx) => {
    const wrap = document.createElement('div');
    wrap.className = 'viz-pattern';
    wrap.style.animationDelay = `${Math.min(idx * 25, 600)}ms`;
    row.pattern.split(' ').forEach(sym => {
      const cell = document.createElement('span');
      cell.className = 'viz-cell ' + (sym === 'G' ? 'g' : 'l');
      cell.title = sym === 'G' ? 'Guru' : 'Laghu';
      wrap.appendChild(cell);
    });
    viz.appendChild(wrap);
  });
}

function renderGenTable(rows) {
  const tbody = document.getElementById('gen-tbody');
  tbody.innerHTML = '';
  rows.forEach((row, idx) => {
    const tr = document.createElement('tr');
    tr.className = 'row-appear';
    tr.style.animationDelay = `${Math.min(idx * 15, 500)}ms`;
    tr.innerHTML = `<td>${row.decimal}</td><td>${row.binary}</td><td>${row.pattern}</td>`;
    tbody.appendChild(tr);
  });
}

function generatePatterns(n) {
  const total = Math.pow(2, n);
  const rows = [];
  for (let i = 0; i < total; i++) {
    const binary = toBinaryPadded(i, n);
    const pattern = bitsToPattern(binary).join(' ');
    rows.push({ decimal: i, binary, pattern });
  }
  return rows;
}

function runGenerator(n) {
  const rows = generatePatterns(n);
  state.lastGenerated = rows;
  state.lastN = n;

  document.getElementById('gen-summary').classList.remove('hidden');
  document.getElementById('sum-n').textContent = n;
  document.getElementById('sum-formula').textContent = `2^${n}`;
  document.getElementById('sum-total').textContent = rows.length;

  renderGenTable(rows);
  renderVisualization(rows);
  document.getElementById('gen-toolbar').classList.remove('hidden');

  updateCounter(n, rows);
  updateStatistics(rows);
  showToast(`Generated ${rows.length} patterns for n = ${n}.`, 'success');
}

document.getElementById('gen-generate').addEventListener('click', () => {
  const n = validateN(document.getElementById('gen-n').value);
  if (n === null) return;
  runGenerator(n);
});

document.getElementById('gen-example').addEventListener('click', () => {
  document.getElementById('gen-n').value = 3;
  runGenerator(3);
});

document.getElementById('gen-clear').addEventListener('click', () => {
  document.getElementById('gen-n').value = '';
  document.getElementById('gen-summary').classList.add('hidden');
  document.getElementById('gen-toolbar').classList.add('hidden');
  document.getElementById('gen-viz').innerHTML = '';
  document.getElementById('gen-tbody').innerHTML =
    '<tr class="empty-row"><td colspan="3">Enter a value for n and click "Generate Patterns" to begin.</td></tr>';
  state.lastGenerated = [];
  state.lastN = 0;
  updateCounter(0, []);
  updateStatistics([]);
  document.getElementById('ctr-inspect-box').innerHTML =
    '<span class="muted">Pick a row index to see its Guru / Laghu breakdown here.</span>';
});

/* export helpers for the generator table */
function buildPlainTextOutput() {
  const { lastN, lastGenerated } = state;
  let out = `Piṅgala Prastāra Output\nSyllables (n) = ${lastN}\nFormula used = 2^${lastN}\nTotal Patterns = ${lastGenerated.length}\n\n`;
  out += 'Decimal\tBinary\tPattern\n';
  lastGenerated.forEach(r => { out += `${r.decimal}\t${r.binary}\t${r.pattern}\n`; });
  return out;
}

document.getElementById('gen-copy').addEventListener('click', () => {
  if (!state.lastGenerated.length) { showToast('Nothing to copy yet — generate patterns first.'); return; }
  copyToClipboard(buildPlainTextOutput(), 'Table');
});

document.getElementById('gen-download').addEventListener('click', () => {
  if (!state.lastGenerated.length) { showToast('Nothing to download yet — generate patterns first.'); return; }
  downloadTextFile(`pingala_prastara_n${state.lastN}.txt`, buildPlainTextOutput());
  showToast('Download started.', 'success');
});

document.getElementById('gen-csv').addEventListener('click', () => {
  if (!state.lastGenerated.length) { showToast('Nothing to export yet — generate patterns first.'); return; }
  let csv = 'Decimal,Binary,Pattern\n';
  state.lastGenerated.forEach(r => { csv += `${r.decimal},${r.binary},"${r.pattern}"\n`; });
  downloadTextFile(`pingala_prastara_n${state.lastN}.csv`, csv);
  showToast('CSV export started.', 'success');
});

document.getElementById('gen-print').addEventListener('click', () => {
  if (!state.lastGenerated.length) { showToast('Nothing to print yet — generate patterns first.'); return; }
  window.print();
});

/* ---- Pattern Counter ---- */
function updateCounter(n, rows) {
  document.getElementById('ctr-n').textContent = n || '–';
  document.getElementById('ctr-possible').textContent = n ? Math.pow(2, n) : '–';
  document.getElementById('ctr-length').textContent = n || '–';
  document.getElementById('ctr-digits').textContent = n ? n * Math.pow(2, n) : '–';
}

document.getElementById('ctr-pick-btn').addEventListener('click', () => {
  const box = document.getElementById('ctr-inspect-box');
  if (!state.lastGenerated.length) {
    showToast('Generate a set of patterns first, then inspect a row.');
    return;
  }
  const raw = document.getElementById('ctr-pick').value.trim();
  if (!/^\d+$/.test(raw)) { showToast('Please enter a valid row index (whole number).'); return; }
  const idx = parseInt(raw, 10);
  if (idx < 0 || idx >= state.lastGenerated.length) {
    showToast(`Row index must be between 0 and ${state.lastGenerated.length - 1}.`);
    return;
  }
  const row = state.lastGenerated[idx];
  const { guru, laghu } = countGL(row.pattern.split(' '));
  box.innerHTML = `Pattern <strong>${row.pattern}</strong><br>` +
    `Guru = ${guru} &nbsp;|&nbsp; Laghu = ${laghu} &nbsp;|&nbsp; Length = ${row.pattern.split(' ').length}`;
});

/* ============================================================
   5. BINARY CALCULATOR
   ============================================================ */

document.getElementById('bc-run').addEventListener('click', () => {
  const bin = validateBinary(document.getElementById('bc-input').value);
  if (bin === null) return;

  const decimal = parseInt(bin, 2);
  const patternArr = bitsToPattern(bin);
  const pattern = patternArr.join(' ');
  const reverse = [...patternArr].reverse().join(' ');
  const { guru, laghu } = countGL(patternArr);
  const parity = guru % 2 === 0 ? 'Even' : 'Odd';

  document.getElementById('bc-result').classList.remove('hidden');
  document.getElementById('bc-decimal').textContent = decimal;
  document.getElementById('bc-pattern').textContent = pattern;
  document.getElementById('bc-reverse').textContent = reverse;
  document.getElementById('bc-guru').textContent = guru;
  document.getElementById('bc-laghu').textContent = laghu;
  document.getElementById('bc-parity').textContent = `${parity} (${guru} Guru)`;
});

document.getElementById('bc-example').addEventListener('click', () => {
  document.getElementById('bc-input').value = '10101';
  document.getElementById('bc-run').click();
});

document.getElementById('bc-clear').addEventListener('click', () => {
  document.getElementById('bc-input').value = '';
  document.getElementById('bc-result').classList.add('hidden');
});

/* ============================================================
   6. DECIMAL <-> PIṄGALA CONVERTERS
   ============================================================ */

/* Decimal -> Pingala */
document.getElementById('d2p-run').addEventListener('click', () => {
  const decimal = validateDecimal(document.getElementById('d2p-decimal').value);
  if (decimal === null) return;
  const length = validateN(document.getElementById('d2p-length').value);
  if (length === null) return;

  const maxForLength = Math.pow(2, length) - 1;
  if (decimal > maxForLength) {
    showToast(`${decimal} needs more than ${length} bits. Max value for length ${length} is ${maxForLength}.`);
    return;
  }
  const binary = toBinaryPadded(decimal, length);
  const pattern = bitsToPattern(binary).join(' ');

  document.getElementById('d2p-result').classList.remove('hidden');
  document.getElementById('d2p-binary').textContent = binary;
  document.getElementById('d2p-pattern').textContent = pattern;
});

document.getElementById('d2p-example').addEventListener('click', () => {
  document.getElementById('d2p-decimal').value = 13;
  document.getElementById('d2p-length').value = 4;
  document.getElementById('d2p-run').click();
});

/* Pingala -> Binary */
document.getElementById('p2b-run').addEventListener('click', () => {
  const patternArr = validatePattern(document.getElementById('p2b-pattern').value);
  if (patternArr === null) return;
  const binary = patternToBits(patternArr);
  const decimal = parseInt(binary, 2);

  document.getElementById('p2b-result').classList.remove('hidden');
  document.getElementById('p2b-binary').textContent = binary;
  document.getElementById('p2b-decimal').textContent = decimal;
});

document.getElementById('p2b-example').addEventListener('click', () => {
  document.getElementById('p2b-pattern').value = 'L G G L';
  document.getElementById('p2b-run').click();
});

/* ============================================================
   7. PATTERN SEARCH (Uddiṣṭa)
   ============================================================ */

document.getElementById('ps-run').addEventListener('click', () => {
  const patternArr = validatePattern(document.getElementById('ps-pattern').value);
  if (patternArr === null) return;
  const binary = patternToBits(patternArr);
  const decimal = parseInt(binary, 2);
  const position = decimal; // 0-indexed position within Prastāra of this length

  document.getElementById('ps-result').classList.remove('hidden');
  document.getElementById('ps-binary').textContent = binary;
  document.getElementById('ps-decimal').textContent = decimal;
  document.getElementById('ps-position').textContent =
    `${position} (0-indexed) / ${position + 1} (1-indexed) of ${Math.pow(2, patternArr.length)}`;
});

document.getElementById('ps-example').addEventListener('click', () => {
  document.getElementById('ps-pattern').value = 'L G L G';
  document.getElementById('ps-run').click();
});

document.getElementById('ps-clear').addEventListener('click', () => {
  document.getElementById('ps-pattern').value = '';
  document.getElementById('ps-result').classList.add('hidden');
});

/* ============================================================
   8. PATTERN STATISTICS
   ============================================================ */

function updateStatistics(rows) {
  let totalGuru = 0, totalLaghu = 0;
  const chart = document.getElementById('st-chart');
  chart.innerHTML = '';

  rows.forEach(row => {
    const { guru, laghu } = countGL(row.pattern.split(' '));
    totalGuru += guru;
    totalLaghu += laghu;
  });

  const count = rows.length;
  document.getElementById('st-guru').textContent = totalGuru;
  document.getElementById('st-laghu').textContent = totalLaghu;
  document.getElementById('st-avg-guru').textContent = count ? (totalGuru / count).toFixed(2) : '0';
  document.getElementById('st-avg-laghu').textContent = count ? (totalLaghu / count).toFixed(2) : '0';
  document.getElementById('st-current').textContent = count;

  /* mini bar chart: guru-count distribution across generated patterns */
  if (count && count <= 64) {
    rows.forEach(row => {
      const { guru } = countGL(row.pattern.split(' '));
      const bar = document.createElement('div');
      bar.className = 'bar';
      const pct = row.pattern.split(' ').length ? (guru / row.pattern.split(' ').length) * 100 : 0;
      bar.style.height = `${Math.max(pct, 4)}%`;
      bar.title = `${row.pattern}: ${guru} Guru`;
      chart.appendChild(bar);
    });
  }
}

/* ============================================================
   9. TEST CASE SIMULATOR
   ============================================================ */

const TEST_CASES = [
  { id: 1, n: 1 },
  { id: 2, n: 2 },
  { id: 3, n: 3 },
  { id: 4, n: 4 },
  { id: 5, n: 5 },
  { id: 6, n: 0, label: 'n = 0 (edge case)', special: 'zero' },
  { id: 7, n: -1, label: 'n = -1 (invalid)', special: 'negative' },
  { id: 8, n: 'a', label: 'n = "a" (invalid)', special: 'letters' },
  { id: 9, n: '', label: 'n = "" (invalid)', special: 'empty' },
  { id: 10, n: 11, label: 'n = 11 (exceeds limit)', special: 'toolarge' }
];

function buildTestCaseOutput(tc) {
  if (tc.special === 'zero') {
    return 'n = 0 is not a meaningful meter length.\nExpected behaviour: rejected by validation ("n must be at least 1").';
  }
  if (tc.special === 'negative') {
    return 'n = -1\nExpected behaviour: rejected by validation ("n cannot be negative").';
  }
  if (tc.special === 'letters') {
    return 'n = "a"\nExpected behaviour: rejected by validation ("n must be a whole number").';
  }
  if (tc.special === 'empty') {
    return 'n = "" (empty input)\nExpected behaviour: rejected by validation ("field cannot be empty").';
  }
  if (tc.special === 'toolarge') {
    return `n = 11\nExpected behaviour: rejected by validation ("n is too large for this generator, please enter 1 to ${MAX_N}").`;
  }
  const rows = generatePatterns(tc.n);
  let out = `Input n = ${tc.n}\nTotal Patterns = 2^${tc.n} = ${rows.length}\n\n`;
  rows.forEach(r => { out += `${r.decimal}\t${r.binary}\t${r.pattern}\n`; });
  return out;
}

(function buildTestCaseUI() {
  const list = document.getElementById('testcase-list');
  const output = document.getElementById('testcase-output');

  TEST_CASES.forEach(tc => {
    const btn = document.createElement('button');
    btn.className = 'tc-btn';
    btn.textContent = tc.label || `Test ${tc.id}: n = ${tc.n}`;
    btn.addEventListener('click', () => {
      list.querySelectorAll('.tc-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      output.textContent = buildTestCaseOutput(tc);
    });
    list.appendChild(btn);
  });
})();

/* ============================================================
   Initial paint: give the statistics / counter sensible zeros
   ============================================================ */
updateCounter(0, []);
updateStatistics([]);

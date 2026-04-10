// Cron expression parser.
// Returns { ast } on success or { error } on failure. Never throws.
//
// Supported syntax:
//   5 fields: minute hour day-of-month month day-of-week
//   Operators: *, */n, a-b, a-b/n, a,b,c, combinations
//   Specials:  @yearly @annually @monthly @weekly @daily @midnight @hourly
//   dow: 0-6 (Sun=0); 7 is normalized to 0

const FIELDS = ['minute', 'hour', 'dom', 'month', 'dow'];
const RANGES = {
  minute: [0, 59],
  hour: [0, 23],
  dom: [1, 31],
  month: [1, 12],
  dow: [0, 7],
};

const SPECIALS = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
};

export function parseCron(input) {
  if (typeof input !== 'string') return { error: 'input must be a string' };
  const trimmed = input.trim();
  if (!trimmed) return { error: 'empty expression' };

  const expanded = SPECIALS[trimmed.toLowerCase()] ?? trimmed;
  const parts = expanded.split(/\s+/);
  if (parts.length !== 5) {
    return { error: `expected 5 fields, got ${parts.length}` };
  }

  const ast = { raw: parts.slice() };
  for (let i = 0; i < 5; i++) {
    const field = FIELDS[i];
    const [lo, hi] = RANGES[field];
    const result = parseField(parts[i], lo, hi);
    if (result.error) {
      return { error: `${field}: ${result.error}` };
    }
    let set = result.set;
    if (field === 'dow') {
      // Normalize 7 (some crons) to 0 (Sunday).
      const normalized = new Set();
      for (const v of set) normalized.add(v === 7 ? 0 : v);
      set = normalized;
    }
    ast[field] = set;
    ast[field + 'IsStar'] = parts[i] === '*';
  }
  return { ast };
}

function parseField(str, lo, hi) {
  const set = new Set();
  for (const piece of str.split(',')) {
    const res = parsePiece(piece, lo, hi);
    if (res.error) return res;
    for (const v of res.values) set.add(v);
  }
  if (set.size === 0) return { error: 'no values' };
  return { set };
}

function parsePiece(piece, lo, hi) {
  if (!piece) return { error: 'empty term' };

  let step = 1;
  let rangePart = piece;
  const slashIdx = piece.indexOf('/');
  if (slashIdx !== -1) {
    rangePart = piece.slice(0, slashIdx);
    const stepStr = piece.slice(slashIdx + 1);
    const stepNum = Number(stepStr);
    if (!Number.isInteger(stepNum) || stepNum <= 0) {
      return { error: `invalid step: ${stepStr}` };
    }
    step = stepNum;
  }

  let rLo, rHi;
  if (rangePart === '*') {
    rLo = lo;
    rHi = hi;
  } else if (rangePart.includes('-')) {
    const [aStr, bStr] = rangePart.split('-');
    const a = Number(aStr);
    const b = Number(bStr);
    if (!Number.isInteger(a) || !Number.isInteger(b)) {
      return { error: `invalid range: ${rangePart}` };
    }
    rLo = a;
    rHi = b;
  } else {
    const n = Number(rangePart);
    if (!Number.isInteger(n)) {
      return { error: `not a number: ${rangePart}` };
    }
    if (step === 1) {
      if (n < lo || n > hi) {
        return { error: `${n} out of range [${lo},${hi}]` };
      }
      return { values: [n] };
    }
    // "N/step" means N, N+step, ..., up to hi.
    rLo = n;
    rHi = hi;
  }

  if (rLo < lo || rHi > hi) {
    return { error: `range ${rLo}-${rHi} out of bounds [${lo},${hi}]` };
  }
  if (rLo > rHi) {
    return { error: `range ${rLo}-${rHi} is inverted` };
  }

  const values = [];
  for (let v = rLo; v <= rHi; v += step) values.push(v);
  return { values };
}

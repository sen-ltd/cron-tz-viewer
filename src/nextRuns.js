// Given a parsed cron AST, a source IANA timezone, and a starting instant,
// compute the next N execution instants (as UTC epoch ms).
//
// The cron expression is evaluated in the wall clock of `sourceTz`. The
// returned instants are absolute moments — the caller is responsible for
// re-formatting them into whichever display timezones they need.

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
// Upper bound on loop iterations. A leap-year-only match like `0 0 29 2 *`
// needs ~4 years × ~365 day-steps per 10 matches = ~15k, so 20k gives
// comfortable headroom while keeping truly impossible inputs from hanging
// the UI for more than ~1 second.
const MAX_ITERATIONS = 20_000;

export function nextRuns(ast, sourceTz, fromMs, count) {
  if (!ast || !ast.minute) return [];

  const results = [];
  // Start at the minute after `fromMs`, rounded down to the minute.
  let t = Math.floor(fromMs / MINUTE) * MINUTE + MINUTE;

  let iterations = 0;
  while (results.length < count && iterations++ < MAX_ITERATIONS) {
    const wc = wallClock(t, sourceTz);

    // When a field mismatches we snap forward to the start of the next
    // larger unit. Without snapping, residual minutes/hours carry over
    // and we drift past valid matches (e.g. 00:01 UTC → missed 00:00).
    if (!ast.month.has(wc.month)) {
      t += DAY - (wc.hour * HOUR + wc.minute * MINUTE);
      continue;
    }
    if (!dayMatches(ast, wc.day, wc.dow)) {
      t += DAY - (wc.hour * HOUR + wc.minute * MINUTE);
      continue;
    }
    if (!ast.hour.has(wc.hour)) {
      t += HOUR - (wc.minute * MINUTE);
      continue;
    }
    if (!ast.minute.has(wc.minute)) {
      t += MINUTE;
      continue;
    }

    results.push(t);
    t += MINUTE;
  }

  return results;
}

// Standard cron day-matching semantics:
//   - Both dom and dow are `*`:       always match
//   - Only dom restricted:            match on day-of-month
//   - Only dow restricted:            match on day-of-week
//   - Both restricted (non-`*`):      match if EITHER matches (OR)
function dayMatches(ast, dom, dow) {
  const domStar = ast.domIsStar;
  const dowStar = ast.dowIsStar;
  if (domStar && dowStar) return true;
  if (domStar) return ast.dow.has(dow);
  if (dowStar) return ast.dom.has(dom);
  return ast.dom.has(dom) || ast.dow.has(dow);
}

const DOW_MAP = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

// Convert a UTC epoch-ms to wall clock components in `tz` using Intl.
export function wallClock(utcMs, tz) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    weekday: 'short',
    hourCycle: 'h23',
  });
  const parts = fmt.formatToParts(new Date(utcMs));
  const get = (type) => parts.find((p) => p.type === type).value;
  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    hour: Number(get('hour')),
    minute: Number(get('minute')),
    dow: DOW_MAP[get('weekday')],
  };
}

// Format a UTC epoch-ms for display in a given tz (YYYY-MM-DD HH:mm).
export function formatInTz(utcMs, tz) {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const parts = fmt.formatToParts(new Date(utcMs));
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
}

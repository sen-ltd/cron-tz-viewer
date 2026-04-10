// Produce a short human-readable explanation for each cron field.
// Returns an array of { field, text } in the display order.

const ORDER = ['minute', 'hour', 'dom', 'month', 'dow'];

const LABELS = {
  ja: {
    minute: '分',
    hour: '時',
    dom: '日',
    month: '月',
    dow: '曜日',
    every: '毎',
    everyMinute: '毎分',
    everyHour: '毎時',
    everyDay: '毎日',
    everyMonth: '毎月',
    everyDow: '毎曜日',
    at: '時点',
    list: (values) => values.join(', '),
    range: (a, b) => `${a}〜${b}`,
    step: (n) => `${n}刻み`,
    minuteEvery: (n) => `${n}分ごと`,
    hourEvery: (n) => `${n}時間ごと`,
    dowNames: ['日', '月', '火', '水', '木', '金', '土'],
    monthNames: [
      '1月', '2月', '3月', '4月', '5月', '6月',
      '7月', '8月', '9月', '10月', '11月', '12月',
    ],
  },
  en: {
    minute: 'minute',
    hour: 'hour',
    dom: 'day of month',
    month: 'month',
    dow: 'day of week',
    every: 'every',
    everyMinute: 'every minute',
    everyHour: 'every hour',
    everyDay: 'every day',
    everyMonth: 'every month',
    everyDow: 'any weekday',
    at: '',
    list: (values) => values.join(', '),
    range: (a, b) => `${a}–${b}`,
    step: (n) => `every ${n}`,
    minuteEvery: (n) => `every ${n} minutes`,
    hourEvery: (n) => `every ${n} hours`,
    dowNames: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    monthNames: [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ],
  },
};

export function explain(ast, lang = 'ja') {
  const L = LABELS[lang] ?? LABELS.ja;
  return ORDER.map((field) => ({
    field,
    label: L[field],
    text: explainField(field, ast, L),
  }));
}

function explainField(field, ast, L) {
  const raw = ast.raw[fieldIndex(field)];
  const set = ast[field];

  if (raw === '*') {
    switch (field) {
      case 'minute': return L.everyMinute;
      case 'hour': return L.everyHour;
      case 'dom': return L.everyDay;
      case 'month': return L.everyMonth;
      case 'dow': return L.everyDow;
    }
  }

  // Detect simple "*/n" step patterns for nicer phrasing.
  const stepMatch = raw.match(/^\*\/(\d+)$/);
  if (stepMatch) {
    const n = Number(stepMatch[1]);
    if (field === 'minute') return L.minuteEvery(n);
    if (field === 'hour') return L.hourEvery(n);
    return L.step(n);
  }

  // Day-of-week: render as names.
  if (field === 'dow') {
    const names = Array.from(set).sort((a, b) => a - b).map((v) => L.dowNames[v]);
    return L.list(names);
  }

  // Month: render as names.
  if (field === 'month') {
    const names = Array.from(set).sort((a, b) => a - b).map((v) => L.monthNames[v - 1]);
    return L.list(names);
  }

  // Otherwise: just the raw values sorted.
  const values = Array.from(set).sort((a, b) => a - b);
  return L.list(values);
}

function fieldIndex(field) {
  return ORDER.indexOf(field);
}

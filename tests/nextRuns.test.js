import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCron } from '../src/parser.js';
import { nextRuns, wallClock, formatInTz } from '../src/nextRuns.js';

// All "from" times use a fixed anchor so results are deterministic.
// Anchor: 2026-01-01 00:00:00 UTC
const ANCHOR_UTC = Date.UTC(2026, 0, 1, 0, 0, 0);

function runsFor(cron, tz, from = ANCHOR_UTC, count = 5) {
  const { ast, error } = parseCron(cron);
  assert.ok(ast, `parse failed: ${error}`);
  return nextRuns(ast, tz, from, count);
}

test('*/5 * * * * in UTC from epoch anchor → every 5 minutes', () => {
  const runs = runsFor('*/5 * * * *', 'UTC', ANCHOR_UTC, 3);
  assert.equal(runs.length, 3);
  assert.equal(formatInTz(runs[0], 'UTC'), '2026-01-01 00:05');
  assert.equal(formatInTz(runs[1], 'UTC'), '2026-01-01 00:10');
  assert.equal(formatInTz(runs[2], 'UTC'), '2026-01-01 00:15');
});

test('0 0 * * * in UTC → daily midnight UTC', () => {
  const runs = runsFor('0 0 * * *', 'UTC', ANCHOR_UTC, 3);
  assert.equal(formatInTz(runs[0], 'UTC'), '2026-01-02 00:00');
  assert.equal(formatInTz(runs[1], 'UTC'), '2026-01-03 00:00');
  assert.equal(formatInTz(runs[2], 'UTC'), '2026-01-04 00:00');
});

test('0 0 * * * in JST → JST midnight (which is 15:00 UTC prev day)', () => {
  const runs = runsFor('0 0 * * *', 'Asia/Tokyo', ANCHOR_UTC, 2);
  // The next JST midnight after 2026-01-01 09:00 JST is 2026-01-02 00:00 JST = 2026-01-01 15:00 UTC
  assert.equal(formatInTz(runs[0], 'Asia/Tokyo'), '2026-01-02 00:00');
  assert.equal(formatInTz(runs[0], 'UTC'), '2026-01-01 15:00');
  assert.equal(formatInTz(runs[1], 'Asia/Tokyo'), '2026-01-03 00:00');
});

test('0 9 * * 1-5 in JST → 9am on weekdays, JST', () => {
  // Anchor 2026-01-01 00:00 UTC = 2026-01-01 09:00 JST (Thursday).
  // Next run should be Thursday 2026-01-01 09:00 JST? No — nextRuns starts strictly after `fromMs`.
  // Wall clock in JST at anchor = 2026-01-01 09:00. We want next match STRICTLY after anchor.
  // Minute must be 0 and hour must be 9; anchor already is 09:00 so next is 2026-01-02 09:00 JST (Friday).
  const runs = runsFor('0 9 * * 1-5', 'Asia/Tokyo', ANCHOR_UTC, 3);
  assert.equal(formatInTz(runs[0], 'Asia/Tokyo'), '2026-01-02 09:00'); // Fri
  assert.equal(formatInTz(runs[1], 'Asia/Tokyo'), '2026-01-05 09:00'); // Mon (skip weekend)
  assert.equal(formatInTz(runs[2], 'Asia/Tokyo'), '2026-01-06 09:00'); // Tue
});

test('@weekly in UTC → next Sunday midnight UTC', () => {
  // 2026-01-01 is a Thursday. Next Sunday is 2026-01-04.
  const runs = runsFor('@weekly', 'UTC', ANCHOR_UTC, 2);
  assert.equal(formatInTz(runs[0], 'UTC'), '2026-01-04 00:00');
  assert.equal(formatInTz(runs[1], 'UTC'), '2026-01-11 00:00');
});

test('@yearly in UTC → next Jan 1 midnight', () => {
  // Anchor is already Jan 1 00:00, so next is Jan 1 00:00 of next year.
  const runs = runsFor('@yearly', 'UTC', ANCHOR_UTC, 2);
  assert.equal(formatInTz(runs[0], 'UTC'), '2027-01-01 00:00');
  assert.equal(formatInTz(runs[1], 'UTC'), '2028-01-01 00:00');
});

test('monthly on 15th at 03:30 in UTC', () => {
  const runs = runsFor('30 3 15 * *', 'UTC', ANCHOR_UTC, 2);
  assert.equal(formatInTz(runs[0], 'UTC'), '2026-01-15 03:30');
  assert.equal(formatInTz(runs[1], 'UTC'), '2026-02-15 03:30');
});

test('dow + dom OR semantics: 0 0 1 * 0', () => {
  // Match on the 1st of the month OR on Sundays.
  const runs = runsFor('0 0 1 * 0', 'UTC', ANCHOR_UTC, 5);
  // 2026-01-01 Thu — already 00:00 UTC, strictly after → skip
  // 2026-01-04 Sun 00:00 (dow=0)
  // 2026-01-11 Sun
  // 2026-01-18 Sun
  // 2026-01-25 Sun
  // 2026-02-01 Sun (both dow=0 and dom=1)
  assert.equal(formatInTz(runs[0], 'UTC'), '2026-01-04 00:00');
  assert.equal(formatInTz(runs[1], 'UTC'), '2026-01-11 00:00');
  assert.equal(formatInTz(runs[2], 'UTC'), '2026-01-18 00:00');
  assert.equal(formatInTz(runs[3], 'UTC'), '2026-01-25 00:00');
  assert.equal(formatInTz(runs[4], 'UTC'), '2026-02-01 00:00');
});

test('same instant shown in JST and UTC differs by 9 hours', () => {
  const runs = runsFor('0 * * * *', 'UTC', ANCHOR_UTC, 1);
  const utcStr = formatInTz(runs[0], 'UTC');
  const jstStr = formatInTz(runs[0], 'Asia/Tokyo');
  // UTC 01:00 → JST 10:00
  assert.equal(utcStr, '2026-01-01 01:00');
  assert.equal(jstStr, '2026-01-01 10:00');
});

test('wallClock returns correct dow for known date', () => {
  // 2026-01-01 is Thursday → dow = 4
  const wc = wallClock(ANCHOR_UTC, 'UTC');
  assert.equal(wc.year, 2026);
  assert.equal(wc.month, 1);
  assert.equal(wc.day, 1);
  assert.equal(wc.dow, 4);
});

test('impossible combination returns empty array within bound', () => {
  // Feb 30 doesn't exist. Should return [] rather than loop forever.
  const { ast } = parseCron('0 0 30 2 *');
  const runs = nextRuns(ast, 'UTC', ANCHOR_UTC, 3);
  assert.deepEqual(runs, []);
});

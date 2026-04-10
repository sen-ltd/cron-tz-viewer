import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCron } from '../src/parser.js';
import { explain } from '../src/explain.js';

function explainCron(input, lang) {
  const { ast } = parseCron(input);
  return explain(ast, lang);
}

function fieldText(result, field) {
  return result.find((r) => r.field === field).text;
}

test('all wildcards (ja)', () => {
  const r = explainCron('* * * * *', 'ja');
  assert.equal(fieldText(r, 'minute'), '毎分');
  assert.equal(fieldText(r, 'hour'), '毎時');
  assert.equal(fieldText(r, 'dom'), '毎日');
});

test('all wildcards (en)', () => {
  const r = explainCron('* * * * *', 'en');
  assert.equal(fieldText(r, 'minute'), 'every minute');
  assert.equal(fieldText(r, 'hour'), 'every hour');
});

test('step syntax (ja)', () => {
  const r = explainCron('*/5 * * * *', 'ja');
  assert.equal(fieldText(r, 'minute'), '5分ごと');
});

test('step syntax (en)', () => {
  const r = explainCron('*/5 * * * *', 'en');
  assert.equal(fieldText(r, 'minute'), 'every 5 minutes');
});

test('dow names (ja)', () => {
  const r = explainCron('0 0 * * 1-5', 'ja');
  assert.equal(fieldText(r, 'dow'), '月, 火, 水, 木, 金');
});

test('dow names (en)', () => {
  const r = explainCron('0 0 * * 1-5', 'en');
  assert.equal(fieldText(r, 'dow'), 'Mon, Tue, Wed, Thu, Fri');
});

test('month names (ja)', () => {
  const r = explainCron('0 0 1 1,7 *', 'ja');
  assert.equal(fieldText(r, 'month'), '1月, 7月');
});

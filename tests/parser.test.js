import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCron } from '../src/parser.js';

function okAst(input) {
  const r = parseCron(input);
  assert.ok(r.ast, `expected ok, got error: ${r.error}`);
  return r.ast;
}

function errMsg(input) {
  const r = parseCron(input);
  assert.ok(r.error, `expected error, got ast`);
  return r.error;
}

test('all wildcards', () => {
  const ast = okAst('* * * * *');
  assert.equal(ast.minute.size, 60);
  assert.equal(ast.hour.size, 24);
  assert.equal(ast.dom.size, 31);
  assert.equal(ast.month.size, 12);
  assert.equal(ast.dow.size, 7);
  assert.equal(ast.minuteIsStar, true);
  assert.equal(ast.dowIsStar, true);
});

test('daily midnight', () => {
  const ast = okAst('0 0 * * *');
  assert.deepEqual([...ast.minute], [0]);
  assert.deepEqual([...ast.hour], [0]);
  assert.equal(ast.domIsStar, true);
});

test('step syntax */15', () => {
  const ast = okAst('*/15 * * * *');
  assert.deepEqual([...ast.minute].sort((a, b) => a - b), [0, 15, 30, 45]);
});

test('range + dow list', () => {
  const ast = okAst('0 9-17 * * 1-5');
  assert.deepEqual([...ast.hour].sort((a, b) => a - b), [9, 10, 11, 12, 13, 14, 15, 16, 17]);
  assert.deepEqual([...ast.dow].sort((a, b) => a - b), [1, 2, 3, 4, 5]);
});

test('list of values', () => {
  const ast = okAst('0 0 1,15 * *');
  assert.deepEqual([...ast.dom].sort((a, b) => a - b), [1, 15]);
});

test('starts-at step N/n', () => {
  const ast = okAst('5/10 * * * *');
  assert.deepEqual([...ast.minute].sort((a, b) => a - b), [5, 15, 25, 35, 45, 55]);
});

test('range with step', () => {
  const ast = okAst('0-30/5 * * * *');
  assert.deepEqual([...ast.minute].sort((a, b) => a - b), [0, 5, 10, 15, 20, 25, 30]);
});

test('@daily expands', () => {
  const ast = okAst('@daily');
  assert.deepEqual([...ast.minute], [0]);
  assert.deepEqual([...ast.hour], [0]);
  assert.equal(ast.domIsStar, true);
});

test('@hourly expands', () => {
  const ast = okAst('@hourly');
  assert.deepEqual([...ast.minute], [0]);
  assert.equal(ast.hourIsStar, true);
});

test('@weekly expands', () => {
  const ast = okAst('@weekly');
  assert.deepEqual([...ast.dow], [0]);
});

test('@yearly expands', () => {
  const ast = okAst('@yearly');
  assert.deepEqual([...ast.month], [1]);
  assert.deepEqual([...ast.dom], [1]);
});

test('dow 7 normalizes to 0', () => {
  const ast = okAst('0 0 * * 7');
  assert.deepEqual([...ast.dow], [0]);
});

test('empty input → error', () => {
  assert.match(errMsg(''), /empty/);
});

test('wrong field count → error', () => {
  assert.match(errMsg('* * *'), /5 fields/);
});

test('out of range → error', () => {
  assert.match(errMsg('60 * * * *'), /minute/);
  assert.match(errMsg('* 24 * * *'), /hour/);
  assert.match(errMsg('* * 32 * *'), /dom/);
  assert.match(errMsg('* * * 13 *'), /month/);
});

test('invalid step → error', () => {
  assert.match(errMsg('*/0 * * * *'), /step/);
});

test('inverted range → error', () => {
  assert.match(errMsg('* 17-9 * * *'), /inverted|out of bounds/);
});

test('non-number → error', () => {
  assert.match(errMsg('abc * * * *'), /number/);
});

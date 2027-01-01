'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { pagesEnabled } = require('../scripts/check-pages-status.cjs');

const ok = value => Response.json(value);
const status = code => new Response(null, { status: code });
const noWait = async () => {};

test('only an explicit has_pages boolean can enable or skip deployment', async () => {
  for (const enabled of [true, false]) {
    assert.equal(await pagesEnabled(() => ok({ has_pages: enabled })), enabled);
  }
  for (const invalid of [null, {}, { has_pages: 'false' }]) {
    await assert.rejects(pagesEnabled(() => ok(invalid)), /has_pages/);
  }
});
test('permission, rate-limit and missing repository errors are not disabled Pages', async () => {
  for (const code of [401, 403, 404, 429]) {
    let calls = 0;
    await assert.rejects(pagesEnabled(() => { calls++; return status(code); }, noWait), new RegExp(String(code)));
    assert.equal(calls, 1);
  }
});
test('retries transient service and transport errors but fails on exhaustion', async () => {
  let calls = 0;
  assert.equal(await pagesEnabled(() => {
    if (++calls === 1) throw new Error('connection reset');
    return calls === 2 ? status(503) : ok({ has_pages: true });
  }, noWait), true);
  assert.equal(calls, 3);
  for (const fail of [() => status(502), () => { throw new Error('timeout'); }]) {
    calls = 0;
    await assert.rejects(pagesEnabled(() => { calls++; return fail(); }, noWait), /status request failed/);
    assert.equal(calls, 3);
  }
});

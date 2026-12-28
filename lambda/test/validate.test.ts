import { test } from 'node:test';
import assert from 'node:assert';
import { cleanTitle } from '../src/validate';

test('trims a title', () => assert.equal(cleanTitle('  hi '), 'hi'));
test('rejects empty and long titles', () => {
  assert.throws(() => cleanTitle(' '));
  assert.throws(() => cleanTitle('x'.repeat(201)));
});

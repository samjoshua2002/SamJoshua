import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('the sign-in page draws the same pictures as the game', () => {
  assert.equal(read('server/keycloak/theme/chess/login/resources/js/avatar.js'), read('src/play/avatar.js'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const styles = readFileSync(new URL('../app/brand-ci.css', import.meta.url), 'utf8');

test('product colour controls keep a circular shape at every breakpoint', () => {
  assert.match(
    styles,
    /\.large-swatches button,\s*\.color-nav button\s*\{[^}]*width:\s*44px[^}]*height:\s*44px[^}]*min-width:\s*44px[^}]*min-height:\s*44px[^}]*aspect-ratio:\s*1[^}]*border-radius:\s*50%/s,
  );
});

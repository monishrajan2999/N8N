import test from 'node:test';
import assert from 'node:assert/strict';
import { htmlBlocks, sanitizeHtml } from '../backend/src/htmlBlocks.js';

test('html blocks keep layout tags and drop scripts, handlers and links', () => {
  const page =
    '<div class="form-group html"><h3>TCS</h3><script>alert(1)</script><table onclick="x()"><tr><th colspan="3" style="x">A</th></tr><tr><td><a href="javascript:x">b</a></td></tr></table><input type="hidden" id="field-0" /></div>';
  assert.deepEqual(htmlBlocks(page), ['<h3>TCS</h3><table><tr><th colspan="3">A</th></tr><tr><td>b</td></tr></table>']);
});

test('sanitizeHtml removes event attributes and unknown tags', () => {
  assert.equal(sanitizeHtml('<p onmouseover="x">hi<img src=x onerror=y></p>'), '<p>hi</p>');
});

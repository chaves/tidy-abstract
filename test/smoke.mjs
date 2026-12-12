// Runs the built package with plain Node.js, without any dev tool: checks that dist/ works on the
// oldest supported runtimes. Usage: pnpm build && node test/smoke.mjs
import assert from 'node:assert/strict';
import { repairText, tidyAbstract, tidyAbstractWithReport } from '../dist/index.js';

const cases = [
	['The e\x0bect of\nﬁrms on ``trust\'\' is clear.', 'The effect of firms on “trust” is clear.'],
	['a regression dis-\ncontinuity design and a risk-\npooling scheme of the past', 'a regression discontinuity design and a risk-pooling scheme of the past'],
	['firms -- the key -- gain $\\alpha_t \\leq 2$, 50\\%', 'firms—the key—gain αₜ ≤ 2, 50%'],
	['Ã©conomie &amp; <i>Société</i>', 'économie & Société'],
	['from $20 to $215 at https://x.org/a--b', 'from $20 to $215 at https://x.org/a--b']
];
for (const [input, output] of cases) {
	assert.equal(tidyAbstract(input), output);
	assert.equal(tidyAbstract(output), output);
}
assert.equal(repairText("Gr\\'egoire\nM\\\"uller"), 'Grégoire\nMüller');
assert.deepEqual(tidyAbstractWithReport('Clean.'), { text: 'Clean.', changed: false, fixes: [], warnings: [] });
console.log(`smoke test passed on Node.js ${process.version}`);

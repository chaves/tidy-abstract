// Runs the cleaner over a corpus of real abstracts and reports what it changes.
//
//   pnpm corpus path/to/corpus.json [--show 20]
//
// The corpus is a JSON array of strings, or of objects with an "abstract" (or "text") field.
// Real abstracts are often unpublished: keep corpora outside the repository or in corpus/,
// which is ignored by git. Never commit them, nor paste them into issues or tests.
import { readFileSync } from 'node:fs';
import { tidyAbstract, tidyAbstractWithReport } from '../src/index.js';

const [path, ...rest] = process.argv.slice(2);
if (!path) {
	console.error('usage: pnpm corpus <corpus.json> [--show N]');
	process.exit(2);
}
const show = rest[0] === '--show' ? Number(rest[1] ?? 10) : 0;

const raw: unknown[] = JSON.parse(readFileSync(path, 'utf8'));
const texts = raw
	.map((r) => (typeof r === 'string' ? r : ((r as Record<string, unknown>).abstract ?? (r as Record<string, unknown>).text)))
	.filter((t): t is string => typeof t === 'string' && t.trim() !== '');

const fixes = new Map<string, number>();
const warnings = new Map<string, number>();
let changed = 0;
let unstable = 0;
let slowest = 0;
const shown: string[] = [];
for (const text of texts) {
	const start = performance.now();
	const r = tidyAbstractWithReport(text);
	slowest = Math.max(slowest, performance.now() - start);
	if (r.changed) changed++;
	for (const f of r.fixes) fixes.set(f, (fixes.get(f) ?? 0) + 1);
	for (const w of r.warnings) warnings.set(w, (warnings.get(w) ?? 0) + 1);
	if (tidyAbstract(r.text) !== r.text) {
		unstable++;
		shown.push(`UNSTABLE\n${r.text}\n---\n${tidyAbstract(r.text)}`);
	} else if (r.fixes.length && shown.length < show) shown.push(`${text}\n--- ${r.fixes.join(', ')}\n${r.text}`);
}

const table = (m: Map<string, number>) =>
	[...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => `  ${k.padEnd(24)} ${n}`).join('\n') || '  none';
console.log(`${texts.length} abstracts, ${changed} changed, ${unstable} unstable, slowest ${slowest.toFixed(1)} ms`);
console.log(`fixes:\n${table(fixes)}\nwarnings:\n${table(warnings)}`);
if (shown.length) console.log(`\n${shown.join('\n\n========\n\n')}`);
process.exitCode = unstable ? 1 : 0;

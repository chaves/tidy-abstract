// Properties that must hold for any input, checked on clean texts, dirty texts and hostile ones.
import { describe, expect, it } from 'vitest';
import { tidyAbstract, tidyAbstractWithReport } from '../src/index.js';

// Well-formed abstracts: tidying must leave them exactly as they are.
const CLEAN = [
	'We study how relational contracts shape the boundaries of the firm. Using 1,000 contracts from 2001–2020, we find that trust—not courts—matters most.',
	'Prices rose from $20 to $215 per visit (p < 0.05), i.e. by 975%; see https://example.org/data---v2/file_1.pdf or write to a--b@example.org.',
	'Nous étudions les « communs » en Île-de-France : quelles règles ? Les résultats, publiés en 2023, sont nuancés.',
	'Die „Ordnungspolitik“ der Bundesrepublik wird oft überschätzt. ¿Por qué? Porque Łódź y São Paulo difieren.',
	'Three channels matter:\n- credit,\n- labour,\n- trade.\n\nA second paragraph with the U.S. and the E.U., e.g. in 1990s.',
	'The well-known risk-pooling argument is self-enforcing; co-operation is pre-existing. It’s the firms’ “best” choice.',
	'中国的制度变迁与企业治理。 Institutions in China evolve.',
	'x<y and a -> b are not tags; neither is <<this>> unless it is a pair.'.replace('<<this>>', 'this'),
	'TBA ------------------------------',
	'Pre- and post-war short- or long-term contracts, two- to three-fold; see e.g.Smith on U.S.Policy.',
	'Keywords: none here, as this is the first word of a sentence about Keywords.'
];

// Damaged texts, one per kind of damage
const DIRTY = [
	'This paper asks whether a strong guild acts as a brake. I\ncompare towns with and without a charter in a regression dis-\ncontinuity framework.',
	'The e\u000bect of ﬁrms on diﬀerent signi cant e ects and foreign rms.',
	"``hands-off'' and `pool' --- employer--employee, 50\\%, Gr\\'egoire and \\emph{not} $\\alpha_t$",
	'First paragraph.<br /><br />See <a href="https://ssrn.com/x">SSRN</a> &amp; <i>this</i>.',
	'Ã©conomie and the firmâ€™s â€œbestâ€\u009d offer',
	'Objectives:\n\uf0b7 first\n\uf0b7 second',
	'S˜ao Paulo, emigr \u0301e, the firm´s view, ´Second',
	'that--indeed--fighting, owner--farmers, 1863--1904, embeddedness -- the extent',
	'Abstract: the theory of the firm , what is inside ; and how .',
	'a risk-\npooling reform and the pre-\nexisting rules, not a con-\ntract.',
	'the institu- tions of Western Eu- rope,and a\n\nnew model.Once a company`s 2\uf0b42 design'
];

describe('properties', () => {
	it.each(CLEAN)('leaves a clean text unchanged: %s', (text) => {
		const r = tidyAbstractWithReport(text);
		expect(r.text).toBe(text);
		expect(r.changed).toBe(false);
	});

	it.each([...CLEAN, ...DIRTY])('is stable (tidying twice = once): %s', (text) => {
		const once = tidyAbstract(text);
		expect(tidyAbstract(once)).toBe(once);
	});

	it.each(DIRTY)('changes a damaged text: %s', (text) => {
		expect(tidyAbstractWithReport(text).changed).toBe(true);
	});

	it('never changes URLs or e-mail addresses', () => {
		const urls = [
			'https://www.ilo.org/wcmsp5/groups/public/---ed_norm/---relconf/wcms_736774.pdf',
			'http://example.org/a--b/c%20d/``x``',
			'www.example.com/~user/file_(1).html',
			'first.last--x@uni-example.ac.uk'
		];
		for (const url of urls) {
			const text = 'See ' + url + " and ``this'' -- now.";
			expect(tidyAbstract(text)).toContain(url);
		}
	});

	it('loses no letters of a clean word', () => {
		for (const text of DIRTY) {
			const out = tidyAbstract(text);
			// every word of 6+ plain letters in the input that is not damaged survives
			for (const word of text.match(/(?<![\p{L}\\'"])[a-z]{6,}(?![\p{L}])/gu) ?? [])
				if (!/rms|ects|erent|cant/.test(word)) expect(out).toContain(word);
		}
	});
});

describe('robustness', () => {
	const time = (fn: () => void) => {
		const start = performance.now();
		fn();
		return performance.now() - start;
	};

	it('handles a long abstract quickly', () => {
		const long = DIRTY.join('\n').repeat(40); // ~16,000 characters
		expect(time(() => tidyAbstract(long))).toBeLessThan(1000);
	});

	it.each([
		['many hyphens', '-'.repeat(20000)],
		['many dollars', '$'.repeat(20000)],
		['many backslashes', '\\'.repeat(20000)],
		['many braces', '{\\it '.repeat(4000)],
		['many quotes', "``''".repeat(5000)],
		['many spaces', ' a '.repeat(10000)],
		['long word', 'a'.repeat(50000)],
		['many line breaks', 'word-\n'.repeat(5000)],
		['many tags', '<b>'.repeat(5000)],
		['unclosed math', '$\\alpha '.repeat(3000)],
		['control characters', '\u000b\u000c\u001b'.repeat(5000)]
	])('does not hang on %s', (_, input) => {
		expect(time(() => tidyAbstract(input))).toBeLessThan(2000);
	});

	it('accepts any string without throwing', () => {
		let seed = 42;
		const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
		const alphabet = 'aeéfi lmn-–—$\\{}^_`\'"<>&;#\n\u000b\u000cﬁ´\u0301Ãâ€™0123456789.,:';
		for (let i = 0; i < 300; i++) {
			const text = Array.from({ length: 200 }, () => alphabet[Math.floor(random() * alphabet.length)]).join('');
			expect(() => tidyAbstract(text)).not.toThrow();
			const once = tidyAbstract(text);
			expect(typeof once).toBe('string');
		}
	});
});

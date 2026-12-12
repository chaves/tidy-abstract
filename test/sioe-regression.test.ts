// Regression suite carried over from the SIOE submission system, where this code started.
// Every case is a made-up sentence or a short fragment showing the same damage as a real one.
import { describe, expect, it } from 'vitest';
import { repairText as repairPdfText, splitParagraphs as abstractParagraphs, tidyAbstract } from '../src/index.js';

describe('tidyAbstract', () => {
	it('joins lines of a text pasted from a PDF and removes end-of-line hyphenation', () => {
		const pdf = [
			'This paper asks whether a strong guild acts as a brake on trade or as a catalyst. I',
			'compare towns with and without a charter in a regression dis-',
			'continuity framework over two centuries of records. Rent-seeking and market-',
			'based reforms, 2001-',
			'2020, are studied.'
		].join('\n');
		expect(tidyAbstract(pdf)).toBe(
			'This paper asks whether a strong guild acts as a brake on trade or as a catalyst. I ' +
				'compare towns with and without a charter in a regression discontinuity ' +
				'framework over two centuries of records. Rent-seeking and market-based reforms, 2001-2020, ' +
				'are studied.'
		);
	});

	it('keeps paragraph breaks of a PDF paste (short line ending a sentence)', () => {
		const pdf = [
			'Port authorities increasingly rely on scoring rules to decide which ships',
			'to inspect first, yet little is known about how such rules change the',
			'inspection-track assignments.',
			'We find small but steady effects. Access to the score reduced',
			'inspection rates for low-risk vessels.'
		].join('\n');
		expect(abstractParagraphs(tidyAbstract(pdf))).toEqual([
			'Port authorities increasingly rely on scoring rules to decide which ships to inspect ' +
				'first, yet little is known about how such rules change the inspection-track assignments.',
			'We find small but steady effects. Access to the score reduced inspection rates for ' +
				'low-risk vessels.'
		]);
	});

	it('turns a single line break between sentences into a paragraph', () => {
		expect(tidyAbstract('First paragraph ends here.\nSecond one starts.\r\n\r\n\r\nThird.')).toBe(
			'First paragraph ends here.\n\nSecond one starts.\n\nThird.'
		);
	});

	it('keeps list items on their own lines, with the sentence that introduces them', () => {
		expect(tidyAbstract('We find three things:\n- one\n- two\nThen we conclude.')).toBe(
			'We find three things:\n- one\n- two\n\nThen we conclude.'
		);
	});

	it('normalizes spaces and leaves a clean abstract unchanged', () => {
		const clean = 'One paragraph.\n\nAnother – with a dash.';
		expect(tidyAbstract(clean)).toBe(clean);
		expect(tidyAbstract('  Too\u00a0 many   spaces.  ')).toBe('Too many spaces.');
	});

	it('is stable: tidying twice changes nothing more', () => {
		const text = 'A line cut\nin the middle.\nNew sentence – with a dash\n– and a second line.';
		expect(tidyAbstract(tidyAbstract(text))).toBe(tidyAbstract(text));
	});
});

describe('repairPdfText (copy from a LaTeX PDF)', () => {
	it.each([
		[
			'ligature characters',
			'signi\ufb01cant e\ufb00ects, in\ufb02uence',
			'significant effects, influence'
		],
		['TeX font codes', 'foreign \x0crms con\x1brm the \x1buvre', 'foreign firms confirm the œuvre'],
		[
			'odd spaces for ligatures',
			'the e\u2000ect of Di\u2000erence; We\u2000find',
			'the effect of Difference; We find'
		],
		[
			'letters doubled with a code',
			'domestic \x0cfirms, foreign fi\x0crms',
			'domestic firms, foreign firms'
		],
		[
			'ligatures dropped',
			'the e ects of foreign rms on bene t',
			'the effects of foreign firms on benefit'
		],
		[
			'real words left alone',
			'it owed nothing to scale, owing to',
			'it owed nothing to scale, owing to'
		],
		[
			'accents apart',
			'an \u00b4elite emigr \u0301e in S\u02dcao Paulo',
			'an élite emigré in São Paulo'
		],
		['soft hyphens', 'preindus\x02trial and dis\u00adcrete', 'preindustrial and discrete'],
		[
			'LaTeX source',
			"``hands-off'' and `pool' --- employer--employee, 50\\%",
			'“hands-off” and ‘pool’—employer–employee, 50%'
		]
	])('%s', (_, input, expected) => {
		expect(repairPdfText(input)).toBe(expected);
	});

	it('closes quotes opened LaTeX-style, turns simple math into text', () => {
		expect(repairPdfText('a ``passive" role, $\\$5.50$, \\$2')).toBe('a “passive” role, $5.50, $2');
	});

	it('joins "with-⏎out" without its hyphen', () => {
		expect(tidyAbstract('we find that with-\nout reform the')).toBe(
			'we find that without reform the'
		);
	});

	it.each([
		[
			'scale-free networks, non scale-free ones, in scale',
			'scale-free networks, non scale-free ones, in scale'
		],
		['come in at night', 'come in at night'],
		['the payo\x1b of the public', 'the payoff of the public'],
		['the firm\u00b4s and Hirschmann\u00b4s', 'the firm’s and Hirschmann’s'],
		[
			'more e\x1e efficient, a best-\x1ct, (\x1cquotas), auctioneers\x12 revenues',
			'more efficient, a best-fit, (“quotas), auctioneers’ revenues'
		]
	])('leaves real words and repairs other codes: %s', (input, expected) => {
		expect(repairPdfText(input)).toBe(expected);
	});

	it('leaves no space where a control character ended the text', () => {
		expect(tidyAbstract('across tasks. \x03')).toBe('across tasks.');
	});

	it('keeps the hyphen of two-sided', () => {
		expect(tidyAbstract('a two-\nsided market')).toBe('a two-sided market');
	});

	it('joins hyphenated lines before repairing ("gover-⏎nance" is not "finance")', () => {
		expect(tidyAbstract('improve gover-\nnance and devel-\nopment of the')).toBe(
			'improve governance and development of the'
		);
	});
});

// Cases found in real abstracts (SIOE 2008–2027, SIDE 2021–2026)
describe('cases from real abstracts', () => {
	it('never changes a URL', () => {
		const url = 'https://www.ilo.org/wcmsp5/groups/public/---ed_norm/---relconf/wcms_736774.pdf';
		expect(tidyAbstract(`See ${url} for 10--15 cases.`)).toBe(`See ${url} for 10–15 cases.`);
	});

	it('keeps the hyphen of compound words cut at the end of a line', () => {
		expect(
			tidyAbstract('a risk-\npooling reform and the pre-\nexisting rules,\nnot a con-\ntract.')
		).toBe('a risk-pooling reform and the pre-existing rules, not a contract.');
		expect(
			tidyAbstract('co-\noperation and re-\nelection, but re-\nsearch and pre-\nvious work.')
		).toBe('co-operation and re-election, but research and previous work.');
	});

	it('reads -- as an em dash in plain text, as an en dash in LaTeX source', () => {
		expect(repairPdfText('that--indeed--fighting, years 1863--1904')).toBe(
			'that—indeed—fighting, years 1863–1904'
		);
		expect(repairPdfText('embeddedness -- the extent of trust')).toBe(
			'embeddedness—the extent of trust'
		);
		expect(repairPdfText("principal--agent ``models''")).toBe('principal–agent “models”');
	});

	it('drops a stray accent instead of making an odd letter', () => {
		expect(repairPdfText('dark patterns. \u00b4Second, the law')).toBe(
			'dark patterns. Second, the law'
		);
		expect(repairPdfText('S\u02dcao Paulo, emigr \u0301e, clich\u00b4e')).toBe(
			'São Paulo, emigré, cliché'
		);
	});
});

describe('dashes in plain text', () => {
	it('tells an aside from a compound', () => {
		expect(repairPdfText("stabilized the owner--farmers' economy")).toBe(
			"stabilized the owner–farmers' economy"
		);
		expect(repairPdfText('are highly imprecise--which makes it hard')).toBe(
			'are highly imprecise—which makes it hard'
		);
	});

	it('leaves a separator line alone, and stays stable', () => {
		const text = 'TBA ------------------------------';
		expect(tidyAbstract(text)).toBe(text);
	});
});

describe('dashes next to names', () => {
	it('keeps an en dash between names', () => {
		expect(repairPdfText('the Vedic--post-Vedic period and the Late Shang--Western Zhou era')).toBe(
			'the Vedic–post-Vedic period and the Late Shang–Western Zhou era'
		);
	});
});

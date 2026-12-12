import { describe, expect, it } from 'vitest';
import { repairText, tidyAbstract, tidyAbstractWithReport } from '../src/index.js';

describe('LaTeX accents and letters', () => {
	it.each([
		["Gr\\'egoire", 'Grégoire'],
		["Gr{\\'e}goire", 'Grégoire'],
		["Gr\\'{e}goire", 'Grégoire'],
		['G\\"odel and M\\"{u}ller', 'Gödel and Müller'],
		['\\v{S}koda, \\v Cech', 'Škoda, Čech'],
		['Fran\\c{c}ois, Fran\\c cois', 'François, François'],
		['Stra\\ss e, {\\o}stergaard, \\AA rhus', 'Straße, østergaard, Århus'],
		['\\L{}\\\'od\\\'z, na\\"{\\i}ve', 'Łódź, naïve'],
		['Erd\\H{o}s, S\\~ao Paulo', 'Erdős, São Paulo']
	])('%s', (input, output) => expect(repairText(input)).toBe(output));
});

describe('LaTeX commands', () => {
	it('keeps the text of formatting commands', () => {
		expect(repairText('a \\textit{local} market, {\\it not} optimal, \\emph{a \\textbf{b} c}')).toBe(
			'a local market, not optimal, a b c'
		);
	});

	it('converts symbols and spaces', () => {
		expect(repairText('see \\S 2, 10\\,000 firms\\ldots and Fig.~1')).toBe('see § 2, 10 000 firms… and Fig. 1');
	});

	it('reads a braced comma in a number as a comma', () => {
		expect(repairText('over 50{,}000 accounts')).toBe('over 50,000 accounts');
	});

	it('keeps the text of a link', () => {
		expect(repairText('\\href{https://x.org}{our data} and \\url{https://y.org/a_b}')).toBe(
			'our data and https://y.org/a_b'
		);
	});

	it('leaves citations and unknown commands, and reports them', () => {
		const r = tidyAbstractWithReport('As shown by \\citet{smith2020}, it holds.');
		expect(r.text).toBe('As shown by \\citet{smith2020}, it holds.');
		expect(r.warnings).toContain('latex-command');
	});
});

describe('inline math', () => {
	it.each([
		['over $1,000$ firms', 'over 1,000 firms'],
		['sales fell by $5.8\\%$ outside', 'sales fell by 5.8% outside'],
		['the local $CB$ has', 'the local CB has'],
		['a share $\\alpha \\in (0,1)$', 'a share α ∈ (0,1)'],
		['with $\\beta_t \\leq 2$ and $x^2$', 'with βₜ ≤ 2 and x²'],
		['$n \\times m$ cells', 'n × m cells'],
		['\\(\\sigma^{-1}\\)', 'σ⁻¹']
	])('%s', (input, output) => expect(repairText(input)).toBe(output));

	it('leaves dollar amounts alone', () => {
		const text = 'from $20 for a visit to $215 for surgery, and $20-$30 a day';
		expect(repairText(text)).toBe(text);
	});

	it('leaves a formula it cannot write in plain text, and reports it', () => {
		const text = 'we estimate $\\frac{a}{b}$ directly.';
		const r = tidyAbstractWithReport(text);
		expect(r.text).toBe(text);
		expect(r.warnings).toContain('latex-math');
	});
});

describe('HTML', () => {
	it('removes tags, keeps line breaks and link addresses', () => {
		expect(
			tidyAbstract('First paragraph.<br /><br />See <a href="https://ssrn.com/x">SSRN</a> and <i>this</i>.')
		).toBe('First paragraph.\n\nSee SSRN (https://ssrn.com/x) and this.');
	});

	it('decodes entities', () => {
		expect(repairText('“risk sharing&quot; households &amp; firms &#8211; 5&nbsp;%')).toBe(
			'“risk sharing” households & firms – 5 %'
		);
	});

	it('reads <<x>> as guillemets and leaves comparisons alone', () => {
		expect(repairText('a higher <<natural>> entry rate, p < 0.05 and x<y')).toBe(
			'a higher «natural» entry rate, p < 0.05 and x<y'
		);
	});

	it('can be turned off', () => {
		expect(repairText('a <b>bold</b> claim', { html: false })).toBe('a <b>bold</b> claim');
	});
});

describe('encoding', () => {
	it('repairs UTF-8 read as Windows-1252 (mojibake)', () => {
		expect(repairText('Ã©conomie, the firmâ€™s â€œbestâ€\u009d offer â€” in SÃ£o Paulo')).toBe(
			'économie, the firm’s “best” offer — in São Paulo'
		);
	});

	it('leaves real accented text alone', () => {
		const text = 'Âge, Ãlvaro, â as in château';
		expect(repairText(text)).toBe(text);
	});

	it('turns Word symbol bullets into bullets', () => {
		expect(tidyAbstract('Objectives:\n\uf0b7 first one\n\uf0b7 second one')).toBe(
			'Objectives:\n• first one\n• second one'
		);
	});

	it('composes decomposed accents', () => {
		expect(repairText('Cafe\u0301 and nai\u0308ve')).toBe('Café and naïve');
	});
});

describe('spacing and labels', () => {
	it('removes a space before punctuation in English', () => {
		expect(repairText('the theory of the firm , what is inside ; and how .')).toBe(
			'the theory of the firm, what is inside; and how.'
		);
	});

	it('keeps the French space before ; : ! ?', () => {
		expect(repairText('la juridiction : les tribunaux , les cours', { language: 'fr' })).toBe(
			'la juridiction : les tribunaux, les cours'
		);
	});

	it('removes a leading "Abstract" label', () => {
		expect(tidyAbstract('Abstract: We study firms.')).toBe('We study firms.');
		expect(tidyAbstract('ABSTRACT\n\nWe study firms.')).toBe('We study firms.');
		expect(tidyAbstract('Abstracts of papers are short.')).toBe('Abstracts of papers are short.');
		expect(tidyAbstract('Abstract: We study firms.', { removeLabel: false })).toBe('Abstract: We study firms.');
	});

	it('reports keywords and JEL codes pasted with the abstract', () => {
		expect(tidyAbstractWithReport('We study firms.\n\nJEL Codes: D23, L22').warnings).toContain('keywords-or-jel');
	});
});

describe('hyphenation with a word list', () => {
	const words = new Set(['risk', 'pool', 'contract', 'con', 'tract', 'under', 'standing', 'understand', 'policy', 'maker', 'make']);
	const isWord = (w: string) => words.has(w);

	it('joins a word cut in two and keeps a compound', () => {
		expect(tidyAbstract('a risk-\npooling device and a con-\ntract between policy-\nmakers', { isWord })).toBe(
			'a risk-pooling device and a contract between policy-makers'
		);
	});

	it('joins when the whole word is known even if its parts are words too', () => {
		expect(tidyAbstract('a better under-\nstanding of firms', { isWord })).toBe('a better understanding of firms');
	});
});

describe('report', () => {
	it('lists what was repaired', () => {
		const r = tidyAbstractWithReport('The e\u000bect of\nﬁrms on ``trust\'\' is clear.');
		expect(r.changed).toBe(true);
		expect(r.fixes).toEqual(expect.arrayContaining(['ligatures', 'line-breaks', 'font-codes', 'latex-quotes-dashes']));
		expect(r.text).toBe('The effect of firms on “trust” is clear.');
		expect(r.warnings).toEqual([]);
	});

	it('says when nothing changed', () => {
		const r = tidyAbstractWithReport('A clean abstract.');
		expect(r).toEqual({ text: 'A clean abstract.', changed: false, fixes: [], warnings: [] });
	});

	it('copes with empty input', () => {
		expect(tidyAbstract('')).toBe('');
		expect(tidyAbstract('   \n\n  ')).toBe('');
		expect(tidyAbstract(null as unknown as string)).toBe('');
	});
});

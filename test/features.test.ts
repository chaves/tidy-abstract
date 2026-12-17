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

describe('words cut by a PDF whose line break became a space', () => {
	it('joins them when the text shows the damage twice or more', () => {
		expect(tidyAbstract('the institu- tions of Western Eu- rope and their non- state actors')).toBe(
			'the institutions of Western Europe and their non-state actors'
		);
	});

	it('joins a single one when the whole word appears elsewhere', () => {
		expect(tidyAbstract('Courts matter. We study how institu- tions shape institutions.')).toBe(
			'Courts matter. We study how institutions shape institutions.'
		);
	});

	it('leaves a single doubtful one, unless the word list knows it', () => {
		expect(tidyAbstract('the cap- ital market')).toBe('the cap- ital market');
		const words = new Set(['capital', 'cap', 'market']);
		expect(tidyAbstract('the cap- ital market', { isWord: (w) => words.has(w) })).toBe('the capital market');
	});

	it('keeps hanging hyphens, typed dashes and acronyms', () => {
		const text = 'pre- and post-war, short- or long-term, two- to three-fold';
		expect(tidyAbstract(text)).toBe(text);
		expect(tidyAbstract('the model- were wrong and the data- that we use')).toBe(
			'the model- were wrong and the data- that we use'
		);
		expect(tidyAbstract('some species- often respect it as a strategy -the main one- and exe- cute it')).toBe(
			'some species- often respect it as a strategy -the main one- and exe- cute it'
		);
		expect(tidyAbstract('AI- generated texts and insti- tutional rules in Eu- rope')).toBe(
			'AI-generated texts and institutional rules in Europe'
		);
	});
});

describe('paragraphs cut mid-sentence', () => {
	it('joins a paragraph that ends without punctuation and a next one in lower case', () => {
		expect(tidyAbstract('measures intended to promote a\n\nnew economic model. Treaty-based coordina-\n\ntion works.')).toBe(
			'measures intended to promote a new economic model. Treaty-based coordination works.'
		);
	});

	it('keeps real paragraphs', () => {
		const text = 'First paragraph ends here.\n\nSecond one starts here.\n\nObjectives:\n\n- one';
		expect(tidyAbstract(text)).toBe(text);
	});
});

describe('upper-case numbering', () => {
	it('reads a run of "I. Title", "A. Title" lines as a list, one paragraph per line around it', () => {
		const text = [
			'A first paragraph that the author typed on a single line, ending with a full stop.',
			'A second paragraph, also on one line, that says something else entirely.',
			'The contents follow:',
			'I.\tIntroduction',
			'II.\tThe model',
			'A.\tSetting',
			'B.\tResults',
			'III.\tConclusion'
		].join('\n');
		expect(tidyAbstract(text)).toBe(
			'A first paragraph that the author typed on a single line, ending with a full stop.\n\n' +
				'A second paragraph, also on one line, that says something else entirely.\n\n' +
				'The contents follow:\nI. Introduction\nII. The model\nA. Setting\nB. Results\nIII. Conclusion'
		);
	});

	it('does not read "A. Smith" at the start of a line as a list item', () => {
		expect(tidyAbstract('The approach of\nA. Smith shows that markets\nclear quickly.')).toBe(
			'The approach of A. Smith shows that markets clear quickly.'
		);
	});
});

describe('hard-wrapped text with lines already joined', () => {
	// A PDF copy may join the two lines around a hyphenated word: those lines are twice as long,
	// and an ordinary line ending a sentence must not read as the short end of a paragraph.
	const lines = [
		'We study how markets for green goods evolve when consumers care about the',
		'environment and firms choose their technology each period. Earlier work relies on taxes and subsidies, while a newer strand emphasizes private-based mechanisms such as',
		'green consumerism, where preferences push firms to adopt clean technologies.',
		'We build an agent-based model of a spatial market in which firms imitate the',
		'better performers and decide to supply brown or green products to buyers.',
		'All three market structures emerge endogenously, depending on average consumer preferences; supply-side instruments turn out to be more effective than',
		'demand-side subsidies, and a tax gives the fastest convergence to green.',
		'Bridging game theory and simulation, the paper gives a dynamic view of policy.'
	];

	it('makes one paragraph of them', () => {
		expect(tidyAbstract(lines.join('\n'))).toBe(lines.join(' '));
	});

	it('still closes a paragraph on a short line', () => {
		const text = [...lines.slice(0, 5), 'It ends here.', ...lines.slice(5)].join('\n');
		expect(tidyAbstract(text)).toBe(
			`${lines.slice(0, 5).join(' ')} It ends here.\n\n${lines.slice(5).join(' ')}`
		);
	});
});

describe('typing slips', () => {
	it('adds the space forgotten after a sentence or a comma', () => {
		expect(repairText('we want to measure.Once the volatility,uncertainty and complexity')).toBe(
			'we want to measure. Once the volatility, uncertainty and complexity'
		);
	});

	it('leaves abbreviations, numbers, URLs and e-mail addresses', () => {
		const text = 'e.g.Smith, 1,000 firms, U.S.The, https://example.org/Read.Me and jane.Doe@example.org';
		expect(repairText(text)).toBe(text);
	});

	it('reads a grave accent after a letter as an apostrophe', () => {
		expect(repairText('a company`s shares, they don`t, and `quoted\'')).toBe(
			'a company’s shares, they don’t, and ‘quoted’'
		);
	});

	it('repairs math signs of the Symbol font', () => {
		expect(repairText('a 2\uf0b42 design, \uf0b15\uf0b0 and x \uf0a3 y')).toBe('a 2×2 design, ±5° and x ≤ y');
	});
});

/**
 * tidy-abstract — clean up the text of an academic abstract pasted from a PDF, a LaTeX source,
 * a Word document or a web page.
 *
 * Principles:
 * - conservative: a rule fires only when the result is certain; doubtful cases stay as they are
 *   and are reported as warnings;
 * - stable: tidying a tidied text changes nothing;
 * - URLs and e-mail addresses are never changed.
 */
import {
	composeAccents,
	removeInvisible,
	repairBacktickApostrophes,
	repairMojibake,
	repairSymbolBullets
} from './encoding.js';
import { HAS_HTML, stripHtml } from './html.js';
import {
	LATEX_SOURCE,
	convertAccents,
	convertEscapes,
	convertInlineMath,
	convertQuotesAndDashes,
	convertTextCommands,
	convertTies
} from './latex.js';
import {
	joinBrokenParagraphs,
	repairSpacedHyphens,
	splitParagraphs,
	tidyBlock,
	type IsWord
} from './paragraphs.js';
import {
	repairFontCodes,
	repairLigatureChars,
	repairLostLigatures,
	repairSpacingAccents
} from './pdf.js';
import { outsideUrls } from './urls.js';

export { splitParagraphs, type IsWord } from './paragraphs.js';

export interface TidyOptions {
	/**
	 * A word list, to tell a word cut at the end of a line ("con-⏎tract" → "contract") from a
	 * compound word ("risk-⏎pooling" → "risk-pooling"). Without it, built-in lists of common
	 * prefixes and compounds decide. Receives a lower-case word.
	 */
	isWord?: IsWord;
	/** Convert LaTeX markup (quotes, dashes, accents, \emph, simple $math$). Default: true. */
	latex?: boolean;
	/** Remove HTML tags and decode entities. Default: true. */
	html?: boolean;
	/** Remove a leading "Abstract:" / "Summary:" label. Default: true. */
	removeLabel?: boolean;
	/**
	 * Language of the text, for spacing before punctuation: in French a space before ; : ! ? is
	 * correct and kept. "auto" (default) treats a text with « guillemets » as French; any other
	 * value is a language code such as "en" or "fr-CA".
	 */
	language?: string;
}

/** What was repaired, in the order of the pipeline. */
export type Fix =
	| 'html'
	| 'encoding'
	| 'invisible-characters'
	| 'symbol-bullets'
	| 'ligatures'
	| 'line-breaks'
	| 'font-codes'
	| 'lost-ligatures'
	| 'accents'
	| 'hyphenation'
	| 'latex-accents'
	| 'latex-math'
	| 'latex-commands'
	| 'latex-quotes-dashes'
	| 'latex-escapes'
	| 'label'
	| 'spacing'
	| 'unicode-normalization';

/** What may still need a human look, in the tidied text. */
export type Warning =
	| 'latex-command'
	| 'latex-math'
	| 'html'
	| 'private-use-character'
	| 'replacement-character'
	| 'control-character'
	| 'keywords-or-jel';

export interface TidyReport {
	text: string;
	changed: boolean;
	fixes: Fix[];
	warnings: Warning[];
}

const WARNINGS: [Warning, RegExp][] = [
	['latex-command', /\\[a-zA-Z]{2,}|\{\\[a-zA-Z]+\s/],
	['latex-math', /\$(?=[^$\n]*\\)[^$\s][^$\n]{0,80}\$/],
	['html', HAS_HTML],
	['private-use-character', /[\ue000-\uf8ff]/],
	['replacement-character', /�/],
	// eslint-disable-next-line no-control-regex -- detection only
	['control-character', /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/],
	['keywords-or-jel', /(?:^|\n)\s*(?:key\s?words?|jel(?: classification| codes?)?)\s*[:.]/i]
];

const LABEL = /^(?:abstract|summary|résumé|resumen|zusammenfassung)\s*(?:[:.—–-]\s*|\n+|$)(?=\p{Lu}|\p{N}|$)/iu;

/** Removes the space typed before punctuation: "firm , what" → "firm, what". */
function fixSpacing(text: string, french: boolean): string {
	const marks = french ? ',.' : ',.;:!?';
	return outsideUrls(text, (part) =>
		part
			// a space forgotten after a sentence or a comma: "measure.Once", "volatility,uncertainty"
			.replace(/(\p{Ll}{2}[.!?])(?=\p{Lu}\p{Ll})/gu, '$1 ')
			.replace(/(\p{Ll}),(?=\p{Ll}{2})/gu, '$1, ')
	)
		.replace(/[ \t\u00a0]{2,}/g, ' ')
		.replace(new RegExp(String.raw`([\p{L}\p{N})”’])[ \u00a0]+([${marks}])(?=\s|$|["”’)])`, 'gu'), '$1$2');
}

/** Clean text with a report of what was repaired and what may need a look. */
export function tidyAbstractWithReport(input: string, options: TidyOptions = {}): TidyReport {
	const { isWord, latex = true, html = true, removeLabel = true, language = 'auto' } = options;
	const fixes: Fix[] = [];
	const original = (input ?? '').replace(/\r\n?/g, '\n');
	let text = original;

	const step = (fix: Fix, fn: (t: string) => string) => {
		const next = fn(text);
		if (next !== text && !fixes.includes(fix)) fixes.push(fix);
		text = next;
	};
	// Steps that work paragraph by paragraph, after the line breaks are settled
	const each = (fix: Fix, fn: (t: string) => string) =>
		step(fix, (t) => t.split('\n\n').map(fn).join('\n\n'));

	if (html) step('html', stripHtml);
	step('encoding', repairMojibake);
	step('invisible-characters', removeInvisible);
	step('symbol-bullets', repairSymbolBullets);
	step('ligatures', repairLigatureChars);

	// Lines first, so that "gover-⏎nance" is not read as a lost ligature
	const beforeLayout = text;
	const blocks = splitParagraphs(text.replace(/\u00a0/g, ' ')).flatMap((block) => tidyBlock(block, isWord));
	text = joinBrokenParagraphs(blocks, beforeLayout, isWord).join('\n\n');
	if (text !== beforeLayout.trim() && /\S/.test(text)) {
		const breaks = (t: string) => (t.trim().match(/\n+/g) ?? []).map((b) => Math.min(b.length, 2)).join();
		fixes.push(breaks(text) !== breaks(beforeLayout) ? 'line-breaks' : 'spacing');
	}

	const isLatex = latex && LATEX_SOURCE.test(text);
	if (latex) each('latex-accents', convertAccents);
	each('font-codes', repairFontCodes);
	each('lost-ligatures', repairLostLigatures);
	each('accents', (t) => repairBacktickApostrophes(repairSpacingAccents(t)));
	each('hyphenation', (t) => outsideUrls(t, (part) => repairSpacedHyphens(part, text, isWord)));
	if (latex) {
		each('latex-math', convertInlineMath);
		each('latex-commands', (t) => {
			const converted = convertTextCommands(t);
			return isLatex ? outsideUrls(converted, convertTies) : converted;
		});
		each('latex-quotes-dashes', (t) => outsideUrls(t, (part) => convertQuotesAndDashes(part, isLatex)));
		each('latex-escapes', (t) => outsideUrls(t, convertEscapes));
	}
	if (removeLabel) {
		step('label', (t) => t.replace(LABEL, '').replace(/^\n+/, ''));
	}
	// French puts a space before ; : ! ? — guillemets give a French text away
	const french = language === 'auto' ? /[«»]/.test(text) : language.toLowerCase().startsWith('fr');
	each('spacing', (t) => fixSpacing(t, french).trim());
	step('unicode-normalization', composeAccents);
	text = text.split('\n\n').filter((p) => p.trim()).join('\n\n');

	const warnings = WARNINGS.filter(([, re]) => re.test(text)).map(([w]) => w);
	return { text, changed: text !== original.trim(), fixes, warnings };
}

/**
 * Clean paragraphs: lines cut mid-sentence are joined, characters broken by a PDF copy are
 * repaired, LaTeX and HTML markup becomes plain text. See tidyAbstractWithReport for the details.
 */
export function tidyAbstract(input: string, options?: TidyOptions): string {
	return tidyAbstractWithReport(input, options).text;
}

/**
 * The character repairs only, on a text whose line breaks must stay as they are (one line, a
 * title, a name): ligatures, font codes, accents, LaTeX and HTML markup.
 */
export function repairText(input: string, options: Omit<TidyOptions, 'isWord' | 'removeLabel'> = {}): string {
	return input
		.split('\n')
		.map((line) => tidyAbstract(line, { ...options, removeLabel: false }))
		.join('\n');
}

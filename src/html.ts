// Abstracts copied from a web page or exported from an old CMS carry HTML: <br />, <p>, <i>,
// <a href>, &quot;. Plain text wants none of it. A "<" that does not open a tag ("p < 0.05",
// "<<natural>>") is text.

const NAMED_ENTITIES: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	nbsp: '\u00a0',
	ndash: '–',
	mdash: '—',
	lsquo: '‘',
	rsquo: '’',
	ldquo: '“',
	rdquo: '”',
	laquo: '«',
	raquo: '»',
	hellip: '…',
	bull: '•',
	middot: '·',
	euro: '€',
	pound: '£',
	sect: '§',
	deg: '°',
	times: '×',
	minus: '−',
	le: '≤',
	ge: '≥',
	ne: '≠',
	shy: '\u00ad',
	thinsp: '\u2009'
};

const TAG_NAMES =
	'a|abbr|b|big|blockquote|br|cite|code|dd|del|div|dl|dt|em|font|h[1-6]|hr|i|ins|li|mark|ol|p|pre|q|s|small|span|strike|strong|sub|sup|table|tbody|td|th|thead|tr|tt|u|ul';
const TAG = new RegExp(String.raw`<\/?(?:${TAG_NAMES})(?:\s[^<>]*)?\/?>`, 'gi');

/** Does the text contain HTML tags or entities? */
export const HAS_HTML = new RegExp(String.raw`<\/?(?:${TAG_NAMES})(?:\s[^<>]*)?\/?>|&(?:[a-z]{2,8}|#\d{2,6}|#x[\da-f]{2,5});`, 'i');

export function decodeEntities(text: string): string {
	return text
		.replace(/&#(\d{2,6});/g, (m, n) => safeCodePoint(Number(n)) ?? m)
		.replace(/&#x([\da-f]{2,5});/gi, (m, n) => safeCodePoint(parseInt(n, 16)) ?? m)
		.replace(/&([a-z]{2,8});/gi, (m, name: string) => NAMED_ENTITIES[name.toLowerCase()] ?? m);
}

function safeCodePoint(n: number): string | undefined {
	return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : undefined;
}

/** <br> and block tags → line breaks, other tags removed, entities decoded, <<x>> → «x». */
export function stripHtml(text: string): string {
	if (!HAS_HTML.test(text) && !/<<[^<>\n]{1,60}>>/.test(text)) return text;
	return decodeEntities(
		text
			.replace(/<br\s*\/?>/gi, '\n')
			.replace(/<\/(?:p|div|h[1-6]|blockquote|li|tr|table|ul|ol)>/gi, '\n\n')
			.replace(/<li(?:\s[^<>]*)?>/gi, '\n• ')
			// a link keeps its text; its address too when the text does not show it
			.replace(/<a\s[^<>]*href="([^"]*)"[^<>]*>([^<]*)<\/a>/gi, (_, href: string, label: string) =>
				!label.trim() || label.trim() === href || href.startsWith('#') || href.startsWith('mailto:')
					? label || href
					: `${label} (${href})`
			)
			.replace(TAG, '')
			.replace(/<<([^<>\n]{1,60})>>/g, '«$1»')
	);
}

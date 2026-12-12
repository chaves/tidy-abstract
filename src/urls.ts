// URLs and e-mail addresses must come out exactly as they went in: "…/public/---ed_norm/" is a
// path, not a LaTeX dash, and "a--b@example.org" is an address.

const PROTECTED = /\b(?:https?:\/\/|www\.)[^\s<>"“”]+|(?<![\w.+-])[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;

/** Trailing punctuation that ends a sentence rather than the URL: "see https://x.org/a." */
const TRAILING = /[.,;:!?)\]}’”'"]+$/;

/**
 * Applies `fn` to the text between URLs and e-mail addresses, which are left untouched.
 * `fn` also receives the whole text, to decide on context ("is this LaTeX source?").
 */
export function outsideUrls(text: string, fn: (part: string, whole: string) => string): string {
	let out = '';
	let last = 0;
	for (const m of text.matchAll(PROTECTED)) {
		const url = m[0].replace(TRAILING, '');
		out += fn(text.slice(last, m.index), text) + url;
		last = m.index + url.length;
	}
	return out + fn(text.slice(last), text);
}

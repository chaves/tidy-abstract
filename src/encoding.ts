// Character-level damage that is not specific to PDF or LaTeX: text decoded with the wrong
// encoding, invisible characters, symbol-font bullets from Word, decomposed accents.

// Windows-1252 characters in 0x80–0x9F, by byte. A UTF-8 text read as Windows-1252 turns "é"
// (C3 A9) into "Ã©" and "’" (E2 80 99) into "â€™".
const CP1252: Record<string, number> = {
	'€': 0x80,
	'‚': 0x82,
	ƒ: 0x83,
	'„': 0x84,
	'…': 0x85,
	'†': 0x86,
	'‡': 0x87,
	ˆ: 0x88,
	'‰': 0x89,
	Š: 0x8a,
	'‹': 0x8b,
	Œ: 0x8c,
	Ž: 0x8e,
	'‘': 0x91,
	'’': 0x92,
	'“': 0x93,
	'”': 0x94,
	'•': 0x95,
	'–': 0x96,
	'—': 0x97,
	'˜': 0x98,
	'™': 0x99,
	š: 0x9a,
	'›': 0x9b,
	œ: 0x9c,
	ž: 0x9e,
	Ÿ: 0x9f
};
const CONTINUATION = `\\u0080-\\u00bf${Object.keys(CP1252)
	.map((c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)
	.join('')}`;
// A lead byte (Â–ô) followed by the continuation bytes of one UTF-8 character
const MOJIBAKE = new RegExp(`[\\u00c2-\\u00f4][${CONTINUATION}]{1,3}`, 'g');
const decoder = new TextDecoder('utf-8', { fatal: true });

function toByte(c: string): number | undefined {
	const code = c.charCodeAt(0);
	if (code <= 0xff) return code;
	return CP1252[c];
}

/** "Ã©" → "é", "â€™" → "’": only sequences that decode to exactly one UTF-8 character. */
export function repairMojibake(text: string): string {
	if (!/[ÃÂâ][\u0080-¿€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/.test(text)) return text;
	return text.replace(MOJIBAKE, (seq) => {
		const bytes = [...seq].map(toByte);
		if (bytes.some((b) => b === undefined)) return seq;
		try {
			const decoded = decoder.decode(new Uint8Array(bytes as number[]));
			return [...decoded].length === 1 ? decoded : seq;
		} catch {
			return seq;
		}
	});
}

// Bullets and signs of Word's Symbol and Wingdings fonts, pasted as private-use characters
const SYMBOL_BULLETS: Record<string, string> = {
	'\uf0b7': '•',
	'\uf0a7': '▪',
	'\uf0d8': '➢',
	'\uf076': '❖',
	'\uf0fc': '✓',
	'\uf0a8': '□',
	'\uf06e': '■',
	'\uf0e0': '→',
	// math signs of the Symbol font, which no Wingdings bullet uses
	'\uf0b4': '×',
	'\uf0b1': '±',
	'\uf0a3': '≤',
	'\uf0b3': '≥',
	'\uf0b9': '≠',
	'\uf0bb': '≈',
	'\uf0b0': '°'
};

/** Word bullets and Symbol-font signs in private-use characters → real characters. */
export function repairSymbolBullets(text: string): string {
	return text.replace(/[\uf0b7\uf0a7\uf0d8\uf076\uf0fc\uf0a8\uf06e\uf0e0\uf0b4\uf0b1\uf0a3\uf0b3\uf0b9\uf0bb\uf0b0]/g, (c) => SYMBOL_BULLETS[c]);
}

/** Soft hyphens, zero-width characters, byte-order marks: never meant to be seen. */
export function removeInvisible(text: string): string {
	return text.replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '');
}

/** Accents stored as a letter followed by a combining mark → one character (NFC). */
export function composeAccents(text: string): string {
	return text.normalize('NFC');
}

/** A grave accent typed for an apostrophe: "company`s", "don`t" → "company’s", "don’t". */
export function repairBacktickApostrophes(text: string): string {
	return text.replace(/(\p{L})`(?=(?:s|t|re|ve|ll|d|m)(?!\p{L}))/gu, '$1’');
}

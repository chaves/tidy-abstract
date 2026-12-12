// Abstracts are plain text: paragraphs separated by an empty line. Text pasted from a PDF or a
// LaTeX source has a line break at the end of every line, often mid-sentence ("hard-wrapped");
// authors who press Enter once mean a new paragraph. Both become clean paragraphs.

/** Tells whether a word exists; supplied by the caller to settle ambiguous hyphens. */
export type IsWord = (word: string) => boolean;

const LIST_ITEM = /^(?:[-•▪➢❖✓□■→*+]\s|\(?\d{1,2}[.)]\s|\(?[a-z][.)]\s|\(?[ivx]{1,4}[.)]\s)/;
const SENTENCE_END = /[.!?:;…]["'”’)\]]*$/;
const STARTS_SENTENCE = /^["'“‘«([]*[\p{Lu}\p{N}]/u;

/** Paragraphs of a text: blocks separated by an empty line. */
export function splitParagraphs(text: string | null | undefined): string[] {
	return (text ?? '')
		.replace(/\r\n?/g, '\n')
		.split(/\n[ \t\u00a0]*\n/)
		.map((p) => p.trim())
		.filter(Boolean);
}

/** Lines of one block of text (no empty lines) that were hard-wrapped, as in a PDF copy. */
function isHardWrapped(lines: string[]): boolean {
	const breaks = lines.length - 1;
	if (breaks < 1) return false;
	let midSentence = 0;
	for (let i = 0; i < breaks; i++) {
		const next = lines[i + 1];
		if (LIST_ITEM.test(next)) continue;
		if (!SENTENCE_END.test(lines[i]) || !STARTS_SENTENCE.test(next)) midSentence++;
	}
	// One line cut mid-sentence is enough with two lines; otherwise half of the breaks.
	return midSentence >= Math.max(1, breaks / 2);
}

// Compound words cut at their own hyphen keep it; other words cut at the end of a line
// ("dis-" + "continuity", "associa-" + "tion") are joined without it. Without a dictionary these
// lists decide; with one (options.isWord), the dictionary does.
const COMPOUND_HEADS = new Set(
	(
		'non self cross well long short high low multi semi quasi anti full part half one two three ' +
		'four five ten risk rent cost price profit state policy decision game rule trade labor labour ' +
		'wage gender peer top mid far left right large small middle mixed'
	).split(' ')
);
const COMPOUND_TAILS = new Set(
	(
		'based led level scale specific term run making seeking score related oriented owned wide ' +
		'side wise type like free intensive driven sector century born matching differences to ' +
		'in of and or the year years country firm market border pooling sharing taking averse ' +
		'aversion enforcing enforcement employed reported'
	).split(' ')
);
// "pre-existing", "re-election", "co-operation": the hyphen separates two identical vowels
const VOWEL_PREFIX = /^(?:pre|re|de|co|anti|semi|multi|intra|extra)$/;
const ENDINGS = /(?:s|es|ed|d|ing|ly|er|ers|est)$/;

function known(isWord: IsWord, word: string): boolean {
	const w = word.toLowerCase();
	if (isWord(w)) return true;
	// inflected forms the word list may lack: "existing" → "exist", "pooled" → "pool"
	const stem = w.replace(ENDINGS, '');
	return stem.length >= 3 && stem !== w && (isWord(stem) || isWord(`${stem}e`));
}

/** Joins line `a`, which may end with a hyphen, and line `b`. */
function joinLines(a: string, b: string, text: string, isWord?: IsWord): string {
	// only the end of `a` matters: `a` grows as lines are joined
	const cut = /(\S+)-$/u.exec(a.slice(-80));
	const next = /^([\p{Ll}\p{N}][\p{L}\p{N}]*)/u.exec(b);
	if (!cut || !next || !/[\p{L}\p{N}]$/u.test(cut[1])) return `${a} ${b}`;
	const head = cut[1].split(/[^\p{L}\p{N}-]/u).at(-1) ?? '';
	const headWord = head.split('-').at(-1)!.toLowerCase();
	const tail = next[1];
	const keep = (() => {
		if (/\d/.test(head) || headWord.length === 1) return true;
		if (text.includes(`${headWord}-${tail}`) && !text.includes(`${headWord}${tail}`)) return true;
		if (text.includes(`${headWord}${tail}`) && !text.includes(`${headWord}-${tail}`)) return false;
		if (isWord && /^\p{L}+$/u.test(headWord + tail)) {
			if (known(isWord, headWord + tail)) return false;
			if (known(isWord, headWord) && known(isWord, tail)) return true;
		}
		return (
			COMPOUND_HEADS.has(headWord) ||
			COMPOUND_TAILS.has(tail.toLowerCase()) ||
			(VOWEL_PREFIX.test(headWord) && headWord.at(-1) === tail[0]?.toLowerCase())
		);
	})();
	return keep ? a + b : a.slice(0, -1) + b;
}

/** One block of text (no empty line inside) → paragraphs. */
export function tidyBlock(block: string, isWord?: IsWord): string[] {
	const lines = block
		.split('\n')
		.map((l) => l.replace(/[ \t]+/g, ' ').trim())
		.filter(Boolean);
	if (lines.length <= 1) return lines;

	const paragraphs: string[] = [];
	if (isHardWrapped(lines)) {
		// A line much shorter than the others, ending a sentence, closes a paragraph.
		const width = Math.max(...lines.map((l) => l.length));
		let current = lines[0];
		let prev = lines[0];
		let inList = LIST_ITEM.test(prev);
		for (const line of lines.slice(1)) {
			if (LIST_ITEM.test(line)) {
				// list items stay one per line, in the same paragraph
				current += `\n${line}`;
				inList = true;
			} else if (
				SENTENCE_END.test(prev) &&
				STARTS_SENTENCE.test(line) &&
				(inList || prev.length < width * 0.8)
			) {
				paragraphs.push(current);
				current = line;
				inList = false;
			} else current = joinLines(current, line, block, isWord);
			prev = line;
		}
		paragraphs.push(current);
		return paragraphs;
	}

	// Each line is meant as its own paragraph; list items stay with the line before them.
	for (const line of lines) {
		if (LIST_ITEM.test(line) && paragraphs.length) paragraphs[paragraphs.length - 1] += `\n${line}`;
		else paragraphs.push(line);
	}
	return paragraphs;
}

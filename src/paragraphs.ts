// Abstracts are plain text: paragraphs separated by an empty line. Text pasted from a PDF or a
// LaTeX source has a line break at the end of every line, often mid-sentence ("hard-wrapped");
// authors who press Enter once mean a new paragraph. Both become clean paragraphs.

/** Tells whether a word exists; supplied by the caller to settle ambiguous hyphens. */
export type IsWord = (word: string) => boolean;

const LIST_ITEM = /^(?:[-•▪➢❖✓□■→*+]\s|\(?\d{1,2}[.)]\s|\(?[a-z][.)]\s|\(?[ivx]{1,4}[.)]\s)/;
// Upper-case numbering ("I. Introduction", "A. Scope", as in a table of contents) only counts
// in a run of two lines or more: "A. Smith shows" alone at the start of a line is not a list.
const UPPER_ITEM = /^(?:[IVX]{1,4}|[A-Z])[.)]\s/;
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
function isHardWrapped(lines: string[], isListItem: (line: string) => boolean): boolean {
	const breaks = lines.length - 1;
	if (breaks < 1) return false;
	let midSentence = 0;
	for (let i = 0; i < breaks; i++) {
		const next = lines[i + 1];
		if (isListItem(next)) continue;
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

/** Does the hyphen of "head-⏎tail" belong to the word? */
function keepHyphen(head: string, tail: string, text: string, isWord?: IsWord): boolean {
	const headWord = head.split('-').at(-1)!.toLowerCase();
	// "20th-⏎century", "e-⏎commerce", "AI-⏎generated"
	if (/\d/.test(head) || headWord.length === 1 || /^\p{Lu}{2,}$/u.test(head.split('-').at(-1)!)) return true;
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
}

/** Joins line `a`, which may end with a hyphen, and line `b`. */
function joinLines(a: string, b: string, text: string, isWord?: IsWord): string {
	// only the end of `a` matters: `a` grows as lines are joined
	const cut = /(\S+)-$/u.exec(a.slice(-80));
	const next = /^([\p{Ll}\p{N}][\p{L}\p{N}]*)/u.exec(b);
	if (!cut || !next || !/[\p{L}\p{N}]$/u.test(cut[1])) return `${a} ${b}`;
	const head = cut[1].split(/[^\p{L}\p{N}-]/u).at(-1) ?? '';
	return keepHyphen(head, next[1], text, isWord) ? a + b : a.slice(0, -1) + b;
}

/**
 * Paragraphs cut mid-sentence, as when a PDF copy has an empty line after every line: a
 * paragraph that ends without punctuation (or with a hyphen) and a next one that starts with a
 * lower-case letter are one paragraph.
 */
export function joinBrokenParagraphs(paragraphs: string[], text: string, isWord?: IsWord): string[] {
	const out: string[] = [];
	for (const p of paragraphs) {
		const prev = out.at(-1);
		if (prev !== undefined && /(?:[\p{Ll},]|\p{L}-)$/u.test(prev) && /^\p{Ll}/u.test(p))
			out[out.length - 1] = joinLines(prev, p, text, isWord);
		else out.push(p);
	}
	return out;
}

// "pre- and post-war", "short- or long-term": a hyphen left hanging on purpose
const SUSPENDED = /^(?:and|or|to|nor|as|but|vs|versus|than|through|und|et|ou|e|y|o)$/;
// After "word- ", these words show a dash typed by the author ("the model- were"), not a cut
const FUNCTION_WORDS = new Set(
	(
		'a an the and or but nor to of in on at by for with from as is are was were be been being ' +
		'has have had do does did will would can could may might shall should must not no that this ' +
		'these those which who whom whose what when where why how it its they them their we our us ' +
		'he she his her i you your than then so such also only very more most less all any some each ' +
		'every both either neither one often even still just already always never usually mainly ' +
		'thus therefore hence namely however yet while'
	).split(' ')
);
const SPACED_HYPHEN = /(?<![\p{L}\p{N}-])([\p{L}\p{N}][\p{L}\p{N}-]{0,40}?\p{L})- (\p{Ll}\p{L}*)(?![\p{L}\p{N}-])/gu;

/**
 * Words cut at the end of a line whose line break became a space: "institu- tions",
 * "Eu- rope", "non- state". Fixed when the text shows the damage twice or more, when the whole
 * word appears elsewhere in the text, or when the word list knows it; a dash typed between two
 * words ("the model- were") is left alone.
 */
export function repairSpacedHyphens(paragraph: string, text: string, isWord?: IsWord): string {
	const lower = text.toLowerCase();
	const candidate = (tail: string) => !SUSPENDED.test(tail) && !FUNCTION_WORDS.has(tail);
	const count = [...paragraph.matchAll(SPACED_HYPHEN)].filter((m) => candidate(m[2])).length;
	if (!count) return paragraph;
	// "a strategy -the bourgeois one": this author types hyphens for dashes, so "species- often"
	// may be one too; only evidence counts then
	const systematic = count >= 2 && !/\s-\p{L}/u.test(paragraph.replace(/^-\s/gm, ''));
	return paragraph.replace(SPACED_HYPHEN, (match, head: string, tail: string) => {
		if (!candidate(tail)) return match;
		const headWord = head.split('-').at(-1)!.toLowerCase();
		const joined = new RegExp(`(?<!\\p{L})${headWord}-?${tail}(?!\\p{L})`, 'u');
		const evidence = joined.test(lower);
		const listed =
			isWord !== undefined &&
			(known(isWord, headWord + tail) || (known(isWord, headWord) && known(isWord, tail)));
		if (!systematic && !evidence && !listed) return match;
		return keepHyphen(head, tail, text, isWord) ? `${head}-${tail}` : head + tail;
	});
}

/** One block of text (no empty line inside) → paragraphs. */
export function tidyBlock(block: string, isWord?: IsWord): string[] {
	const lines = block
		.split('\n')
		.map((l) => l.replace(/[ \t]+/g, ' ').trim())
		.filter(Boolean);
	if (lines.length <= 1) return lines;
	const upper = (i: number) => i >= 0 && i < lines.length && UPPER_ITEM.test(lines[i]);
	const listed = new Set(
		lines.filter((l, i) => LIST_ITEM.test(l) || (upper(i) && (upper(i - 1) || upper(i + 1))))
	);
	const isListItem = (line: string) => listed.has(line);

	const paragraphs: string[] = [];
	if (isHardWrapped(lines, isListItem)) {
		// A line much shorter than the others, ending a sentence, closes a paragraph. "The others":
		// the longest line, except in a PDF or LaTeX copy (median line of a page width, ≤ 130
		// characters), which may already have joined two or three lines at a hyphenated word;
		// there, the joined lines (over 1.5 × the median) neither set the width nor close a
		// paragraph. Text typed one paragraph per line keeps the longest line as its measure.
		const lengths = lines
			.slice(0, -1)
			.map((l) => l.length)
			.sort((a, b) => a - b);
		const median = lengths[Math.floor(lengths.length / 2)];
		const pageWidth = median <= 130;
		const plain = lines.filter((l) => !pageWidth || l.length <= 1.5 * median);
		const width = Math.max(...plain.map((l) => l.length));
		const closes = (l: string) => l.length < width * 0.8 && (!pageWidth || l.length <= 1.5 * median);
		let current = lines[0];
		let prev = lines[0];
		let inList = isListItem(prev);
		for (const line of lines.slice(1)) {
			if (isListItem(line)) {
				// list items stay one per line, in the same paragraph
				current += `\n${line}`;
				inList = true;
			} else if (
				SENTENCE_END.test(prev) &&
				STARTS_SENTENCE.test(line) &&
				(inList || closes(prev))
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
		if (isListItem(line) && paragraphs.length) paragraphs[paragraphs.length - 1] += `\n${line}`;
		else paragraphs.push(line);
	}
	return paragraphs;
}

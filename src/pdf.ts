// Copying from a PDF made by LaTeX breaks some characters:
// - ligatures ff, fi, fl, ffi, ffl come out as ligature characters (U+FB01), as the font's own
//   code (a control character or an odd space: "\x0crms", "e\u2000ect") or are dropped
//   ("e ects", " rms"). In TeX's old OT1 encoding the same codes also stand for œ, æ, ø, ß.
//   Common words of the field, and the rest of the text, tell which letters were lost.
// - accents come out as a separate character: "´elite", "emigr \u0301e", "S˜ao".

const LIGATURE_CHARS: Record<string, string> = {
	'ﬀ': 'ff',
	'ﬁ': 'fi',
	'ﬂ': 'fl',
	'ﬃ': 'ffi',
	'ﬄ': 'ffl',
	'ﬅ': 'st',
	'ﬆ': 'st'
};
// What each font code can stand for (T1 and OT1 encodings), most likely first.
const TEX_CODES: Record<string, string[]> = {
	'\x0b': ['ff'],
	'\x0c': ['fi'],
	'\x0e': ['ffi'],
	'\x0f': ['ffl'],
	'\x19': ['ß'],
	'\x1a': ['æ'],
	'\x1b': ['ff', 'œ'],
	'\x1c': ['fi', 'ø'],
	'\x1d': ['fl', 'Æ'],
	'\x1e': ['ffi', 'Œ'],
	'\x1f': ['ffl', 'Ø']
};
const LIGATURES = ['ffi', 'ffl', 'ff', 'fi', 'fl'];
// Roots of common words with a ligature; a word is recognized as [prefix] root [ending].
const LIGATURE_ROOTS = (
	'effect affect differ difficult efficien sufficien coefficien deficien significan specific ' +
	'specifi benefit benefici firm find first field final financ fiscal figur fix defin identifi ' +
	'identify classifi classify modifi modify justifi justify verifi verify quantifi quantify ' +
	'scientific profit confirm conflict influen inflat inflow outflow reflect flow flexib offer ' +
	'office official staff suffer effort afford traffic fluctuat filter fight flood flight ' +
	'artificial sacrific diffus fifth fiction configur magnific unifi unify diversifi diversify ' +
	'intensifi intensify amplifi amplify simplifi simplify certifi certify clarifi clarify ' +
	'signifi signify off'
).split(' ');
const LIGATURE_PREFIXES = ['', 'in', 'un', 'non', 'non-', 'co', 're', 'counter', 'over', 'under', 'self-'];
const WORD_ENDINGS = new Set(
	(
		'|s|es|ed|d|ing|ings|ly|al|ally|ive|ives|ively|ence|ences|ent|ents|ently|ency|encies|ies|' +
		'ied|y|er|ers|ation|ations|ication|ications|ial|ials|ic|ically|ant|antly|ance|ances|ion|' +
		'ions|t|ts|tly|cy|ce|ces|tial|e|ure|ures|ity|ities|ible|ibility|able|ably|ize|ized|' +
		'ization|ate|ated|ates|ating|or|ors|ee|ees|ingly|ness|less|ful|ment|ments|ision|isions'
	).split('|')
);

/**
 * Is `word` a known word whose ligature (at `at`, `length` letters) falls within its root?
 * `inside`: not at the start of the root ("non scale" is not "nonfiscale").
 */
function isLigatureWord(word: string, at: number, length: number, inside = false): boolean {
	const w = word.toLowerCase();
	return LIGATURE_PREFIXES.some((prefix) => {
		if (!w.startsWith(prefix)) return false;
		const rest = w.slice(prefix.length);
		return LIGATURE_ROOTS.some(
			(root) =>
				rest.startsWith(root) &&
				WORD_ENDINGS.has(rest.slice(root.length)) &&
				(inside ? at > prefix.length : at >= prefix.length) &&
				at + length <= prefix.length + root.length
		);
	});
}

const LOST_FI_STARTS = new Set(
	(
		'rm rms rmly nd nds nding ndings rst rstly eld elds nance nances nanced nancial nancially xed ' +
		'gure gures nal nally nalize nalized scal scally nite nitely nished nishing'
	).split(' ')
);
const LOST_FL_STARTS = new Set('ows exible exibility uctuations uctuation'.split(' '));
const PLAIN_WORDS = new Set(
	'a an and or to in on at of is it as by we be for with that this are was not the'.split(' ')
);

const ACCENTS: Record<string, string> = {
	'´': '\u0301', // ´ acute
	'˜': '\u0303', // ˜ tilde
	'¨': '\u0308', // ¨ diaeresis
	'ˆ': '\u0302', // ˆ circumflex
	'¸': '\u0327', // ¸ cedilla
	'ˇ': '\u030c', // ˇ caron
	'˘': '\u0306', // ˘ breve
	'˝': '\u030b' // ˝ double acute
};
// Letters an accent written apart can really form; anything else ("´Second" → "Śecond") is a
// stray mark, dropped.
const ACCENTED_LETTERS = new Set(
	(
		'áéíóúýàèìòùâêîôûäëïöüÿçñãõåčšžřěňťďůőűćńśźżąęłŕĺľ' +
		'ÁÉÍÓÚÝÀÈÌÒÙÂÊÎÔÛÄËÏÖÜÇÑÃÕÅČŠŽŘĚŇŤĎŮŐŰĆŃŹŻ'
	).split('')
);

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The words of a text, lower-case: a word that appears elsewhere in the abstract is real. */
const wordsOf = (text: string) => new Set(text.toLowerCase().match(/\p{L}+/gu) ?? []);

/** Letter + combining mark, kept only if it makes a real letter. */
export function compose(letter: string, mark: string): string {
	const composed = (letter + mark).normalize('NFC');
	return ACCENTED_LETTERS.has(composed) ? composed : letter;
}

/** Ligature characters (U+FB00–FB06) → letters. */
export function repairLigatureChars(text: string): string {
	return text.replace(/[ﬀ-ﬆ]/g, (c) => LIGATURE_CHARS[c]);
}

/** Ligatures replaced by a TeX font code or an odd space: "e\x0bect", "\x0crms", "e\u2000ects". */
export function repairFontCodes(text: string): string {
	// "e\x1e efficient": the code and the whole word, both copied
	// eslint-disable-next-line no-control-regex -- TeX font codes
	let t = text.replace(/(?<!\p{L})(\p{L}+)[\x0b\x0c\x0e\x0f\x1b-\x1f] (?=\1f)/gu, '').replace(/\x02/g, '');
	const words = wordsOf(t);
	t = t.replace(
		// eslint-disable-next-line no-control-regex -- TeX font codes and odd spaces of PDF copies
		/(?<!\p{L})(\p{L}*)([\x0b\x0c\x0e\x0f\x19-\x1f\u2000-\u200a])(\p{L}*)/gu,
		(_: string, left: string, sign: string, right: string, offset: number) => {
			const isSpace = sign >= '\u2000';
			// "fi\x0crms", "\x0cfirms", "We\u2000find": the letters are there already
			if (/^f[fil]/.test(right) || /f[fil]$/.test(left))
				return left + (isSpace && left && right ? ' ' : '') + right;
			const options = isSpace ? LIGATURES : [...(TEX_CODES[sign] ?? []), ...LIGATURES];
			// OT1 œ ("\x1buvre"): T1 has no ligature before a u
			if (sign === '\x1b' && /^u/.test(right)) return `${left}œ${right}`;
			for (const option of options) {
				const word = left + option + right;
				if (isLigatureWord(word, left.length, option.length) || words.has(word.toLowerCase())) return word;
			}
			// Some fonts put the quotes there: "(\x1cquotas)"
			if (sign === '\x1c' && !left && /^$|[\s([]$/.test(t.slice(Math.max(0, offset - 1), offset)))
				return `“${right}`;
			if (sign === '\x1d' && !right) return `${left}”`;
			if (!isSpace && TEX_CODES[sign]) return left + TEX_CODES[sign][0] + right;
			return left && right ? `${left} ${right}` : left + right;
		}
	);
	return (
		t
			// eslint-disable-next-line no-control-regex -- apostrophe code of some PDF fonts
			.replace(/(\p{L})\x12/gu, '$1’') // "auctioneers\x12 revenues"
			// eslint-disable-next-line no-control-regex -- other control characters carry nothing
			.replace(/[\x00\x01\x03-\x08\x10-\x18\x7f]/g, '')
	);
}

/** Ligatures dropped altogether: "e ects", "di erent", "bene t", "foreign rms". */
export function repairLostLigatures(text: string): string {
	let t = text.replace(
		/(?<!\p{L})(\p{L}{1,7}) (?=(\p{Ll}+)(?!\p{L}))/gu,
		(match: string, left: string, right: string) => {
			if (PLAIN_WORDS.has(left.toLowerCase()) && PLAIN_WORDS.has(right)) return match; // "in at"
			for (const lig of LIGATURES)
				if (isLigatureWord(left + lig + right, left.length, lig.length, true)) return left + lig;
			return match;
		}
	);
	// A whole word starting with a lost "fi"/"fl" ("foreign rms"): only fragments that are no
	// English word themselves ("scale", "owing" are)
	t = t.replace(/(^|[\s(“‘"'])(\p{Ll}{2,})(?=[^\p{L}]|$)/gmu, (match, before: string, rest: string) =>
		LOST_FI_STARTS.has(rest)
			? `${before}fi${rest}`
			: LOST_FL_STARTS.has(rest)
				? `${before}fl${rest}`
				: match
	);
	return t;
}

/** Accents written apart from their letter: "´elite", "emigr \u0301e", "S˜ao", "probl`eme". */
export function repairSpacingAccents(text: string): string {
	return (
		text
			// "firm´s": an apostrophe, not an accent on the s
			.replace(/(\p{L})´(?=s(?!\p{L}))/gu, '$1’')
			.replace(/([´˜¨ˆ¸ˇ˘˝])(\p{L})/gu, (_, accent, letter) =>
				compose(letter, ACCENTS[accent])
			)
			.replace(/ ([\u0300-\u036f])(\p{L})/gu, (_, mark, letter) => compose(letter, mark))
			.replace(/(\p{L})`([aeiouAEIOU])/gu, (_, before, vowel) => before + compose(vowel, '\u0300'))
			// "refugees´" used as an apostrophe
			.replace(/(\p{L})´/gu, '$1’')
	);
}

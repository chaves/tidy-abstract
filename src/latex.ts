// Text pasted from a LaTeX source keeps its markup: ``quotes'', ---, \%, \'e, \emph{…}, $\alpha$.
// Everything here is converted only when the result is certain; complex formulas, citations and
// unknown commands are left as they are (and reported as warnings by the pipeline).

/** Signs that the text is LaTeX source rather than plain text. */
export const LATEX_SOURCE = /``|''|---|\\[%&$#_,]|\\[a-zA-Z]+\{|\\(?:ldots|dots|S|cite[a-z]*|ref|item|noindent)(?![a-zA-Z])|\\['`^"~=.][{\p{L}]|\{\\(?:it|em|bf|sc|tt)\b/u;

// ---------------------------------------------------------------- accents and special letters

const ACCENT_MARKS: Record<string, string> = {
	"'": '\u0301',
	'`': '\u0300',
	'^': '\u0302',
	'"': '\u0308',
	'~': '\u0303',
	'=': '\u0304',
	'.': '\u0307',
	u: '\u0306',
	v: '\u030c',
	H: '\u030b',
	c: '\u0327',
	k: '\u0328',
	r: '\u030a'
};
const SPECIAL_LETTERS: Record<string, string> = {
	ss: 'ß',
	o: 'ø',
	O: 'Ø',
	ae: 'æ',
	AE: 'Æ',
	oe: 'œ',
	OE: 'Œ',
	aa: 'å',
	AA: 'Å',
	l: 'ł',
	L: 'Ł',
	i: 'ı',
	j: 'ȷ'
};
const accent = (mark: string, letter: string) => {
	const base = letter === '\\i' ? 'i' : letter === '\\j' ? 'j' : letter;
	return (base + ACCENT_MARKS[mark]).normalize('NFC');
};
const LETTER = String.raw`(\\[ij](?![a-zA-Z])|\p{L})`;
const SYMBOL_ACCENT = "['`^\"~=.]";

/** \'e, \'{e}, {\'e}, \"{\i}, \v{s}, \c c, \ss, {\o} → é, é, é, ï, š, ç, ß, ø */
export function convertAccents(text: string): string {
	return (
		text
			// symbol accents: {\'e}  \'{e}  \'e
			.replace(new RegExp(String.raw`\{\\(${SYMBOL_ACCENT})\s*\{?${LETTER}\}?\}`, 'gu'), (_, m, l) => accent(m, l))
			.replace(new RegExp(String.raw`\\(${SYMBOL_ACCENT})\s*\{${LETTER}\}`, 'gu'), (_, m, l) => accent(m, l))
			.replace(new RegExp(String.raw`\\(${SYMBOL_ACCENT})${LETTER}`, 'gu'), (_, m, l) => accent(m, l))
			// letter accents need braces or a space: {\v s}  \v{s}  \v s
			.replace(new RegExp(String.raw`\{\\([uvHckr])\s+${LETTER}\}`, 'gu'), (_, m, l) => accent(m, l))
			.replace(new RegExp(String.raw`\\([uvHckr])\s*\{${LETTER}\}`, 'gu'), (_, m, l) => accent(m, l))
			.replace(new RegExp(String.raw`\\([uvHckr]) ${LETTER}`, 'gu'), (_, m, l) => accent(m, l))
			// special letters: {\ss}  \ss{}  \ss e (a control word swallows the space after it)
			.replace(/\{\\(ss|ae|AE|oe|OE|aa|AA|[oOlLij])\}/g, (_, n) => SPECIAL_LETTERS[n])
			.replace(/\\(ss|ae|AE|oe|OE|aa|AA|[oOlLij])(?:\{\}| (?=\p{L})|(?![a-zA-Z]))/gu, (_, n) => SPECIAL_LETTERS[n])
	);
}

// ---------------------------------------------------------------- commands with text

const TEXT_COMMANDS =
	'emph|textit|textbf|textsc|texttt|textrm|textsf|textsl|textup|textnormal|textmd|underline|mbox|text|uline|url';
const FONT_SWITCHES = 'it|em|bf|sc|sl|tt|rm|sf|itshape|bfseries|scshape|slshape|ttfamily|rmfamily|upshape|normalfont';
const SYMBOLS: Record<string, string> = {
	ldots: '…',
	dots: '…',
	textellipsis: '…',
	textendash: '–',
	textemdash: '—',
	textquoteleft: '‘',
	textquoteright: '’',
	textquotedblleft: '“',
	textquotedblright: '”',
	S: '§',
	P: '¶',
	copyright: '©',
	textregistered: '®',
	texttrademark: '™',
	euro: '€',
	pounds: '£',
	textdegree: '°',
	LaTeX: 'LaTeX',
	TeX: 'TeX',
	slash: '/'
};

/** \emph{x}, {\it x}, \textbf{x}, \href{url}{x}, \ldots, ~, \, → plain text. */
export function convertTextCommands(text: string): string {
	let t = text;
	// innermost first, so that nested commands work: \emph{a \textbf{b} c}
	for (let i = 0; i < 5; i++) {
		const before = t;
		t = t
			.replace(new RegExp(String.raw`\\(?:${TEXT_COMMANDS})\*?\{([^{}]*)\}`, 'g'), '$1')
			.replace(/\\href\{[^{}]*\}\{([^{}]*)\}/g, '$1')
			.replace(new RegExp(String.raw`\{\\(?:${FONT_SWITCHES})\s+([^{}]*)\}`, 'g'), '$1');
		if (t === before) break;
	}
	return t
		.replace(new RegExp(String.raw`\\(${Object.keys(SYMBOLS).join('|')})(?:\{\}|(?![a-zA-Z]))`, 'g'), (_, n) => SYMBOLS[n])
		.replace(/\\[,;:]/g, ' ') // thin and medium spaces
		.replace(/\\!/g, '')
		.replace(/\\ /g, ' ')
		.replace(/\s*\\\\\s*/g, ' ') // forced line break
		.replace(/\\(?:noindent|par|newline|linebreak|smallskip|medskip|bigskip)(?![a-zA-Z])\s*/g, ' ');
}

/** "Fig.~1", "Smith~(2020)": a tie is a space. Only in LaTeX source, where ~ means that. */
export function convertTies(text: string): string {
	return text.replace(/(\S)~(?=\S)/g, '$1 ');
}

// ---------------------------------------------------------------- inline math

const MATH_SYMBOLS: Record<string, string> = {
	alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η',
	theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π',
	rho: 'ρ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
	Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ',
	Psi: 'Ψ', Omega: 'Ω',
	times: '×', cdot: '·', pm: '±', mp: '∓', div: '÷', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠',
	ne: '≠', approx: '≈', sim: '∼', simeq: '≃', equiv: '≡', propto: '∝', infty: '∞', in: '∈', notin: '∉',
	subset: '⊂', subseteq: '⊆', supset: '⊃', cup: '∪', cap: '∩', to: '→', rightarrow: '→', leftarrow: '←',
	Rightarrow: '⇒', Leftarrow: '⇐', Leftrightarrow: '⇔', leftrightarrow: '↔', mapsto: '↦', partial: '∂',
	nabla: '∇', sum: '∑', prod: '∏', int: '∫', forall: '∀', exists: '∃', neg: '¬', lnot: '¬', wedge: '∧',
	vee: '∨', emptyset: '∅', varnothing: '∅', ell: 'ℓ', prime: '′', circ: '∘', ldots: '…', cdots: '⋯',
	dots: '…', mid: '|', lvert: '|', rvert: '|', vert: '|', langle: '⟨', rangle: '⟩', lbrace: '{',
	rbrace: '}', degree: '°', ast: '∗', star: '⋆', perp: '⊥', parallel: '∥', angle: '∠',
	quad: ' ', qquad: ' ', log: 'log', ln: 'ln', exp: 'exp', max: 'max', min: 'min', lim: 'lim',
	sup: 'sup', inf: 'inf', Pr: 'Pr', det: 'det', sin: 'sin', cos: 'cos', tan: 'tan'
};
const SUPERSCRIPTS: Record<string, string> = {
	'0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
	'+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ', '*': '*', T: 'ᵀ', '′': '′'
};
const SUBSCRIPTS: Record<string, string> = {
	'0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
	'+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎', a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ',
	l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ'
};
const script = (map: Record<string, string>) => (_: string, a?: string, b?: string) => {
	const chars = [...(a ?? b ?? '')];
	return chars.every((c) => map[c]) ? chars.map((c) => map[c]).join('') : _;
};

/** The body of a formula as plain text, or null if it cannot be written without LaTeX. */
export function mathToText(body: string): string | null {
	let t = body;
	for (let i = 0; i < 3; i++)
		t = t.replace(/\\(?:text|mathrm|mathit|mathbf|mathsf|textrm|textit|operatorname|mbox)\{([^{}]*)\}/g, '$1');
	t = t
		.replace(/\\([%$&#_{}])/g, '$1')
		.replace(/\\(?:left|right|big|Big|bigg|Bigg)(?![a-zA-Z])/g, '')
		.replace(/\\([a-zA-Z]+)/g, (m, name) => MATH_SYMBOLS[name] ?? m)
		.replace(/\\[,;:! ]/g, ' ')
		.replace(/\^\{([^{}]+)\}|\^(\S)/g, script(SUPERSCRIPTS))
		.replace(/_\{([^{}]+)\}|_(\S)/g, script(SUBSCRIPTS))
		.replace(/\s+/g, ' ')
		.trim();
	// anything LaTeX left (a command, a group, a script that has no Unicode form): give up
	return /[\\^_{}]/.test(t) ? null : t;
}

// Pandoc's rules for inline $math$: no space after the opening $ or before the closing $, and no
// digit right after the closing $. So "$20 to $215" and "$20-$30" are dollar amounts.
const INLINE_MATH = /(?<![\\$])\$(?![\s$])((?:[^$\\\n]|\\.){1,80}?)(?<!\s)\$(?![\d$])/g;

/** $1,000$ → 1,000; $\alpha_t$ → αₜ; $\$5.50$ → $5.50; \(x^2\) → x². Complex formulas stay. */
export function convertInlineMath(text: string): string {
	return text
		.replace(INLINE_MATH, (m, body: string) => mathToText(body) ?? m)
		.replace(/\\\((.{1,80}?)\\\)/g, (m, body: string) => mathToText(body) ?? m);
}

// ---------------------------------------------------------------- quotes, dashes, escapes

// Words that open an aside after a dash: "imprecise--which makes", "goods--e.g. contracts"
const ASIDE_WORDS =
	/^(?:which|who|whose|where|when|what|that|the|a|an|and|but|or|not|in|to|with|as|from|for|including|such|even|especially|e\.g\.|i\.e\.|than|rather|both|either|neither|well|most|more|all|only)$/i;

/**
 * ``quotes'', `single', --- and --, \% \& \$ \# \_.
 * In LaTeX, -- is an en dash (10--15, principal--agent). In plain text, authors type -- for an
 * aside: an em dash when the dashes go in pairs (that--indeed--fighting) or open a clause
 * (imprecise--which makes); otherwise (owner--farmers, names, numbers) an en dash.
 */
export function convertQuotesAndDashes(part: string, latex: boolean): string {
	const pairs = (part.match(/[\p{L}\d]--[\p{L}\d]/gu) ?? []).length >= 2;
	const wordDash = (_: string, before: string, after: string, offset: number, text: string) => {
		const wordBefore = /[\p{L}\d]+$/u.exec(text.slice(0, offset + 1))?.[0] ?? '';
		const name = /^\p{Lu}/u.test(wordBefore) || /^\p{Lu}/u.test(after);
		return !latex && !name && (pairs || ASIDE_WORDS.test(after)) ? `${before}—` : `${before}–`;
	};
	return (
		part
			.replace(/``/g, '“')
			.replace(/(^|[\s(])''(?=\S)/gmu, '$1“')
			.replace(/''/g, '”')
			.replace(/(^|[\s(“])`(?=\S)/gmu, '$1‘')
			.replace(/‘([^‘’'\n]{1,80})'/g, '‘$1’')
			.replace(/“([^“”"\n]{1,80})"/g, '“$1”')
			// a line of 4 hyphens or more is a separator, left alone
			.replace(/(?<!-) ?---(?!-) ?/g, '—')
			.replace(/(\d)--(?=\d)/g, '$1–')
			.replace(/([\p{L}\d])--(?=([\p{L}\d][\p{L}.]*))/gu, wordDash)
			// "social embeddedness -- the extent": a dash between words
			.replace(/([^\s-]) --(?!-) (?=\S)/g, '$1—')
	);
}

/** \% \& \$ \# \_ → % & $ # _, 50{,}000 → 50,000 (a \$ inside a formula that stayed is left alone). */
export function convertEscapes(text: string): string {
	return text
		.replace(/(?<!\$)\\([%&$#_])/g, '$1')
		.replace(/(\d)\{([,.])\}(?=\d)/g, '$1$2'); // 50{,}000: a comma that is not a math space
}

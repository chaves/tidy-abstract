# The rules

`tidyAbstract` runs these steps in this order. Each one is named after the `fixes` entry it
reports. Every rule follows the same principle: fire only when the result is certain.

1. [`html`](#html)
2. [`encoding`, `invisible-characters`, `symbol-bullets`](#encoding)
3. [`ligatures`](#ligatures)
4. [`line-breaks`](#line-breaks)
5. [`latex-accents`](#latex-accents)
6. [`font-codes`](#font-codes)
7. [`lost-ligatures`](#lost-ligatures)
8. [`accents`](#accents)
9. [`hyphenation`](#hyphenation)
10. [`latex-math`](#latex-math)
11. [`latex-commands`](#latex-commands)
12. [`latex-quotes-dashes`](#latex-quotes-dashes)
13. [`latex-escapes`](#latex-escapes)
14. [`label`](#label)
15. [`spacing`](#spacing)
16. [`unicode-normalization`](#unicode-normalization)

URLs (`http://…`, `https://…`, `www.…`) and e-mail addresses are protected from the LaTeX steps:
`https://example.org/a--b/file_1.pdf` keeps its `--` and its `_`.

## html

Text copied from a web page or exported from an old CMS.

- `<br>` becomes a line break; the end of `<p>`, `<div>`, `<li>`, headings and similar becomes a
  paragraph break; `<li>` starts a `• ` item.
- A link keeps its text, followed by its address in brackets when the text does not show it:
  `<a href="https://x.org">our data</a>` → `our data (https://x.org)`.
- Other known tags are removed. Only real HTML tag names count, so `p < 0.05`, `x<y` and
  `<email@example.org>` stay.
- Entities are decoded: named (`&quot;`, `&ndash;`, `&nbsp;`…), decimal (`&#40;`) and hexadecimal
  (`&#x2014;`). An unknown entity stays.
- `<<natural>>`, a common way of typing guillemets, becomes `«natural»`.

## encoding

- **Mojibake**: UTF-8 text that was read as Windows-1252 and saved again. `Ã©` → `é`,
  `â€™` → `’`, `â€œ…â€` → `“…”`. A sequence is replaced only if it decodes to exactly one valid
  UTF-8 character, so real text such as `Âge` or `Ãlvaro` is left alone.
- **Invisible characters**: soft hyphens, zero-width spaces and joiners, word joiners, byte-order
  marks are removed.
- **Symbol bullets**: Word's Symbol and Wingdings fonts paste their bullets as private-use
  characters (U+F0B7, U+F0A7, U+F0D8…), which show as empty boxes elsewhere. They become `•`,
  `▪`, `➢`, `❖`, `✓`, `□`, `■`, `→`. So do the math signs of the Symbol font that no
  Wingdings bullet uses: `×` (a "2×2 design"), `±`, `≤`, `≥`, `≠`, `≈`, `°`.

## ligatures

The ligature characters `ﬀ ﬁ ﬂ ﬃ ﬄ ﬅ ﬆ` become their letters.

## line-breaks

The text is split into blocks at empty lines. In each block:

- If the lines were **hard-wrapped**, as in a copy from a PDF (at least half the line breaks
  fall mid-sentence; with two lines, one is enough), lines are joined into paragraphs. A line much
  shorter than the longest one that ends a sentence, followed by a line that starts one, closes a
  paragraph.
- Otherwise each line is meant as a paragraph, and becomes one.
- **List items** (`- `, `• `, `1. `, `a) `, `(iv) `…) stay on their own lines, in the same
  paragraph as the sentence that introduces them.

Some copies put an empty line after every line. A paragraph that ends without punctuation (or
with a hyphen) followed by one that starts with a lower-case letter is a sentence cut in two, and
is joined: `promote a⏎⏎new model` → `promote a new model`, `coordina-⏎⏎tion` → `coordination`.

A word cut at the end of a line is joined:

- without the hyphen (`dis-⏎continuity` → `discontinuity`), or
- with it (`risk-⏎pooling` → `risk-pooling`), if:
  - the abstract contains the hyphenated form elsewhere, and not the joined one; or
  - a word list given in `isWord` knows both halves but not the whole; or
  - without a word list: the first half is a common prefix of compounds (`non`, `self`,
    `cross`, `well`, `long`, `risk`, `policy`…), or the second half a common suffix (`based`,
    `level`, `specific`, `oriented`, `taking`…), or the hyphen separates two identical vowels
    after a prefix (`pre-existing`, `re-election`, `co-operation`); or
  - the first half is a single letter or contains a digit (`e-⏎commerce`, `20th-⏎century`).

## latex-accents

Only runs when `latex` is on.

- `\'e`, `\'{e}`, `{\'e}` → `é`, and so with `` \` ``, `\^`, `\"`, `\~`, `\=`, `\.`.
- `\v{s}`, `\v s`, `{\v s}` → `š`, and so with `\u`, `\H`, `\c`, `\k`, `\r`.
- `\i` and `\j` are dotless letters: `\"{\i}` → `ï`.
- `\ss`, `\o`, `\O`, `\ae`, `\AE`, `\oe`, `\OE`, `\aa`, `\AA`, `\l`, `\L` → `ß ø Ø æ Æ œ Œ å Å ł Ł`.

## font-codes

When a PDF made with LaTeX is copied, ligatures often come out as control characters, the codes
of the TeX font: `e\x0bect`, `\x0crms`. Other PDFs put an odd space (U+2000 to U+200A) there.
The right ligature is the one that makes a word found in a built-in list of words that contain
ligatures, or a word found elsewhere in the same abstract. The codes for quotes, `œ` and
apostrophes are handled too. Remaining control characters, which carry nothing, are removed.

## lost-ligatures

Some PDF copies drop the ligature and leave a space or nothing: `e ects`, `di erent`,
`bene t`, `foreign rms`. A gap is filled only when the result is a word from the built-in list of
words with ligatures (or found elsewhere in the abstract) and the parts are not themselves
common words: `in at` and `come in` stay.

## accents

Accents copied apart from their letter: `S˜ao` → `São`, `emigr ́e` → `emigré`. An accent that
would make a letter no language uses is dropped rather than kept. The acute accent
used as an apostrophe, `firm´s`, becomes `firm’s`; so does a grave accent typed for one:
`company`s`, `don`t`.

## hyphenation

Words cut at the end of a line whose line break became a space somewhere on the way:
`institu- tions`, `Eu- rope`, `non- state`. The hyphen is removed or kept by the same rules as for
a line break (see [`line-breaks`](#line-breaks); an acronym keeps it: `AI-generated`). Since
`word- word` can also be a dash typed by the author, a case is repaired only if:

- the paragraph shows this damage at least twice, and the author does not type hyphens as dashes
  elsewhere in it (`a strategy -the main one`); or
- the whole word (or its hyphenated form) appears elsewhere in the text; or
- the word list given in `isWord` knows it.

It is never repaired before `and`, `or`, `to` and the like, which make a hanging hyphen
(`pre- and post-war`, `short- or long-term`), nor before a function word such as `that`,
`were`, `often`, which show a dash (`the model- were`).

## latex-math

Only runs when `latex` is on.

Inline math follows Pandoc's rule: `$…$` with no space after the opening `$` and none before the
closing one, and no digit right after the closing `$`. So `$20 to $215` and `$20-$30` are money.
`\(…\)` is math too.

A formula is converted when it can be written in plain text: digits and letters, Greek letters,
common operators and relations (`\times`, `\leq`, `\in`, `\to`…), `\text{…}`, and superscripts and
subscripts that Unicode has (`x^2` → `x²`, `\beta_t` → `βₜ`, `\sigma^{-1}` → `σ⁻¹`). Otherwise it
stays as it is and the report has a `latex-math` warning.

## latex-commands

Only runs when `latex` is on.

- Formatting commands keep their text: `\emph`, `\textit`, `\textbf`, `\textsc`, `\texttt`,
  `\underline`, `\mbox`, `\text`, `\url`… and switches `{\it …}`, `{\em …}`, `{\bf …}`… Nested
  commands work.
- `\href{url}{text}` keeps its text.
- Symbols: `\ldots` `…`, `\S` `§`, `\textendash` `–`, `\euro` `€`…
- Spaces: `\,` `\;` `\ ` and `\\` become spaces; `\!` is removed.
- `~` becomes a space, only in text that shows other signs of LaTeX (elsewhere `~` means "about").
- Citations, references and unknown commands stay, with a `latex-command` warning.

## latex-quotes-dashes

Only runs when `latex` is on.

- ` ``…'' ` → `“…”`, `` `…' `` → `‘…’`; a ` ``…" ` closed with a straight quote is closed too.
- `---` → `—`. A run of four hyphens or more is a separator line and stays.
- `--` between digits → `–` (`1863--1904`).
- `--` between words depends on the text:
  - In **LaTeX source** (the abstract has ` `` `, `---`, `\%`, `\emph{`…), `--` is an en dash:
    `principal--agent` → `principal–agent`.
  - In **plain text**, authors type `--` for a dash. It is an em dash when the dashes go in
    pairs (`that--indeed--fighting`) or when an aside follows (`imprecise--which makes`);
    an en dash between names (`Vedic--Shang`) and otherwise (`owner--farmers`).
  - `--` with spaces, between words, is an em dash.

## latex-escapes

Only runs when `latex` is on. `\%` `\&` `\$` `\#` `\_` → `%` `&` `$` `#` `_`, except a `\$` inside
a formula that was left as is. `50{,}000` → `50,000`.

## label

A leading `Abstract`, `Summary`, `Résumé`, `Resumen` or `Zusammenfassung`, followed by a colon,
a dash, a full stop or a line break, is removed when the text goes on with a capital or a digit.
`Abstracts of papers are short` stays. Turn off with `removeLabel: false`.

## spacing

- Runs of spaces become one space; spaces at the start and end of paragraphs are removed.
- A space typed before `, .` is removed, and before `; : ! ?` too unless the text is French
  (`language: 'fr'`, or `'auto'` and the text has « guillemets »).
- A space forgotten after a sentence (`measure.Once` → `measure. Once`) or a comma between two
  words (`volatility,uncertainty`) is added. Abbreviations (`e.g.Smith`, `U.S.The`), numbers
  (`1,000`), URLs and e-mail addresses are left alone.

## unicode-normalization

The text is put in Unicode normalization form C: a letter followed by a combining accent becomes
one character, as most systems expect.

## Warnings

`tidyAbstractWithReport` returns `warnings` for what is left in the tidied text and may need a
person to look:

| Warning                 | Meaning                                                       |
| ----------------------- | ------------------------------------------------------------- |
| `latex-command`         | A LaTeX command remains, such as `\citet{…}`.                 |
| `latex-math`            | A formula remains that could not be written in plain text.    |
| `html`                  | HTML remains (only with `html: false`, or unknown markup).    |
| `private-use-character` | A private-use character remains: it shows as a box elsewhere. |
| `replacement-character` | `�`: the text was damaged before it was pasted.               |
| `control-character`     | A control character remains.                                  |
| `keywords-or-jel`       | A "Keywords:" or "JEL codes:" line was pasted with the text.  |

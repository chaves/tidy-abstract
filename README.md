# tidy-abstract

[![npm](https://img.shields.io/npm/v/tidy-abstract)](https://www.npmjs.com/package/tidy-abstract)
[![CI](https://github.com/chaves/tidy-abstract/actions/workflows/ci.yml/badge.svg)](https://github.com/chaves/tidy-abstract/actions/workflows/ci.yml)
[![licence: MIT](https://img.shields.io/npm/l/tidy-abstract)](LICENSE)

Clean up the text of an academic abstract pasted from a PDF, a LaTeX source, a Word document or a
web page, before it goes into a conference system, a database or a programme.

```
The e␋ect of ﬁrms on ``trust'' in regression dis-        The effect of firms on “trust” in regression
continuity designs---the key---is $\alpha_t$. We   →    discontinuity designs—the key—is αₜ. We find
find 50\% of rms gain.                                   50% of firms gain.
```

Authors paste abstracts from wherever they have them. A PDF copy brings a line break at the end of
every line, words cut by hyphenation, ligatures turned into control codes or dropped altogether
("e ects", "di erent"), accents separated from their letters. A LaTeX source brings ``quotes'',
`---`, `\%`, `\emph{…}` and `$…$`. Word brings bullets from its Symbol font; old websites bring
`<br />` and `&quot;`; a wrong encoding brings `Ã©`. `tidy-abstract` repairs all of these, and
leaves everything else exactly as it is.

It was built for the submission system of the [Society for Institutional & Organizational
Economics](https://www.sioe.org) and checked against more than 5,500 real abstracts submitted to
two conferences over fifteen years.

- **Conservative.** A rule only fires when the result is certain. Doubtful cases are left as they
  are and reported as warnings, so that a person can look.
- **Stable.** Tidying a tidied text changes nothing.
- **Safe for URLs and e-mail addresses**, which are never changed.
- **No dependencies**, 14 kB gzipped, runs in Node.js and in browsers. Fast: the longest abstracts
  take a few milliseconds.

## Install

```sh
npm install tidy-abstract
```

## Use

```js
import { tidyAbstract } from "tidy-abstract";

tidyAbstract("We study the e\u000bect of ﬁrms on ``trust''.");
// → 'We study the effect of firms on “trust”.'
```

The result is plain text: paragraphs separated by an empty line, list items on their own lines.

### Knowing what changed

```js
import { tidyAbstractWithReport } from "tidy-abstract";

const { text, changed, fixes, warnings } = tidyAbstractWithReport(input);
// fixes:    what was repaired, e.g. ['line-breaks', 'font-codes', 'latex-quotes-dashes']
// warnings: what may still need a human look, e.g. ['latex-command'] for a \citet{…} left as is
```

Use `warnings` to ask the author to check their abstract, or to flag it for an editor.

### In a form, on paste

Tidy the text when it is pasted, and let the author see and correct the result before submitting:

```js
import { tidyAbstract } from "tidy-abstract";

textarea.addEventListener("paste", (event) => {
  const pasted = event.clipboardData?.getData("text/plain");
  if (!pasted) return;
  event.preventDefault();
  textarea.setRangeText(
    tidyAbstract(pasted),
    textarea.selectionStart,
    textarea.selectionEnd,
    "end",
  );
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
});
```

Tidy again on the server: not every abstract is pasted, and not every client runs your script.

### Titles, names, single lines

`tidyAbstract` settles line breaks: lines cut mid-sentence are joined. For text whose line
breaks must stay as they are, such as a title or a list of names, use `repairText`: it repairs
characters and markup, line by line.

```js
import { repairText } from "tidy-abstract";

repairText("Gr\\'egoire and M\\\"uller: ``Trust''"); // → 'Grégoire and Müller: “Trust”'
```

### Command line

```sh
npx tidy-abstract abstract.txt > clean.txt
pbpaste | npx tidy-abstract --report | pbcopy
npx tidy-abstract --json abstract.txt
```

Run `npx tidy-abstract --help` for the options.

## Options

| Option        | Default  | Effect                                                                                                                                                     |
| ------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `latex`       | `true`   | Convert LaTeX markup: quotes, dashes, accents, `\emph{}` and similar, escapes, simple `$math$`.                                                            |
| `html`        | `true`   | Remove HTML tags and decode entities.                                                                                                                      |
| `removeLabel` | `true`   | Remove a leading "Abstract:" or "Summary" label.                                                                                                           |
| `language`    | `'auto'` | Spacing before punctuation. French keeps its space before `; : ! ?`. `'auto'` treats a text with « guillemets » as French; or give a code: `'en'`, `'fr'`. |
| `isWord`      | none     | A word list, `(word) => boolean`, to tell a hyphenated line end ("con-⏎tract") from a compound ("risk-⏎pooling"). See below.                               |

### Better hyphenation with a word list

Without a word list, built-in lists of common prefixes and compounds decide whether a hyphen at the
end of a line belongs to the word. They are right in the vast majority of cases. To do better,
pass any word list you have:

```js
// any list of lower-case words: a file, a spell-checker dictionary, a database table…
const dictionary = new Set(myWords);
tidyAbstract(text, { isWord: (w) => dictionary.has(w) });
```

`isWord` receives lower-case words. "under-⏎standing" is joined because "understanding" is a word;
"risk-⏎pooling" keeps its hyphen because "riskpooling" is not and both halves are.

## What it repairs

| Damage                                       | Example                                 | Result                              |
| -------------------------------------------- | --------------------------------------- | ----------------------------------- |
| Lines cut mid-sentence (PDF, LaTeX)          | `the first␤line of text`                | `the first line of text`            |
| End-of-line hyphenation                      | `dis-␤continuity`, `risk-␤pooling`      | `discontinuity`, `risk-pooling`     |
| Hyphenation whose line break became a space  | `institu- tions`, `non- state`          | `institutions`, `non-state`         |
| Sentences cut by an empty line               | `promote a␤␤new model`                  | `promote a new model`               |
| One line per paragraph                       | `First.␤Second.`                        | `First.␤␤Second.`                   |
| Ligature characters                          | `ﬁrms`, `ﬀ`                             | `firms`, `ff`                       |
| Ligatures as TeX font codes                  | `e␋ect`, `␌rms`                         | `effect`, `firms`                   |
| Ligatures dropped                            | `e ects`, `di erent`, `bene t`          | `effects`, `different`, `benefit`   |
| Accents apart from their letter              | `S˜ao`, `emigr ́e`, `firm´s`, ``firm`s`` | `São`, `emigré`, `firm’s`, `firm’s` |
| Decomposed accents                           | `e` + combining acute                   | `é`                                 |
| Encoding errors (UTF-8 read as Windows-1252) | `Ã©conomie`, `firmâ€™s`                 | `économie`, `firm’s`                |
| Word Symbol-font bullets and signs           | private-use U+F0B7, U+F0B4…             | `•`, `×`                            |
| Invisible characters                         | soft hyphens, zero-width spaces         | removed                             |
| LaTeX quotes                                 | ` ``trust'' `, `` `pool' ``             | `“trust”`, `‘pool’`                 |
| LaTeX dashes                                 | `---`, `10--15`, `principal--agent`     | `—`, `10–15`, `principal–agent`     |
| Dashes typed in plain text                   | `firms -- the key -- gain`              | `firms—the key—gain`                |
| LaTeX accents                                | `\'e`, `\"{u}`, `\v{s}`, `\ss`          | `é`, `ü`, `š`, `ß`                  |
| LaTeX commands                               | `\emph{not}`, `{\it not}`, `\ldots`     | `not`, `not`, `…`                   |
| LaTeX escapes                                | `50\%`, `\$5`, `R\&D`, `50{,}000`       | `50%`, `$5`, `R&D`, `50,000`        |
| Simple inline math                           | `$1,000$`, `$\alpha_t \leq 2$`, `$x^2$` | `1,000`, `αₜ ≤ 2`, `x²`             |
| HTML                                         | `<br />`, `<i>x</i>`, `&quot;`, `&#40;` | line break, `x`, `"`, `(`           |
| Space before punctuation                     | `the firm , what`                       | `the firm, what`                    |
| Space forgotten after punctuation            | `measure.Once`, `risk,trust`            | `measure. Once`, `risk, trust`      |
| Leading label                                | `Abstract: We study…`                   | `We study…`                         |

[docs/rules.md](docs/rules.md) explains each rule, its limits and the cases it leaves alone.

## What it leaves alone, on purpose

- **Dollar amounts.** `$20 to $215` is money, not math: inline math follows Pandoc's rule
  (no space after the opening `$` or before the closing one, no digit right after it).
- **Formulas that need LaTeX**, such as `$\frac{a}{b}$`. They stay, with a `latex-math` warning.
- **Citations** (`\cite{…}`, `\citet{…}`) and unknown commands: there is no text to put in
  their place. They stay, with a `latex-command` warning.
- **Straight quotes** `"…"` stay straight. Curling them is a matter of style, and easy to get
  wrong on apostrophes, inches and primes.
- **Keywords and JEL codes** pasted after the abstract stay, on purpose: in economics and
  other fields they are part of the abstract, and useful data for text analysis. The
  `keywords-or-jel` warning only says they are there, for a system that keeps them in fields of
  their own.
- **Spelling, grammar and style.** This is a repair tool, not an editor.

## Requirements

Any JavaScript runtime with ES2022 and Unicode property escapes: Node.js 18 or later, Deno, Bun,
and all current browsers. The package is ESM only.

## Contributing

Bug reports with an example are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). **Do not
paste an unpublished abstract into an issue**: reduce it to the sentence that goes wrong, or
make up a sentence that goes wrong the same way.

## Licence

[MIT](LICENSE) © 2026 Bruno Chaves Ferreira

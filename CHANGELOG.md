# Changelog

This project follows [semantic versioning](https://semver.org). Until 1.0, a minor version may
change what the cleaner outputs for some inputs; a patch version only fixes bugs.

## 0.2.2 — 2026-12-17

Documentation only; the output does not change.

- Keywords and JEL codes are kept on purpose: in economics they are part of the abstract. The
  `keywords-or-jel` warning only reports them.

## 0.2.1 — 2026-12-17

Checked on 898 SIDE abstracts: the output changes for 8 of them.

- A PDF copy that already joined some lines (at a hyphenated word) no longer gets a paragraph
  break after an ordinary line ending a sentence: when the median line has a page width
  (≤ 130 characters), lines over 1.5 × the median neither set the reference width nor close a
  paragraph. Text typed one paragraph per line is measured as before.
- Upper-case numbering (`I. Introduction`, `A. Scope`) is read as a list when two such lines
  or more follow each other, as in a table of contents: the items stay one per line, and the
  text around them is no longer taken for a hard-wrapped PDF copy. `A. Smith shows…` alone at
  the start of a line is still ordinary text.

## 0.2.0 — 2026-12-14

Checked on 1,467 more abstracts (SIDE conferences); the output changes for some texts.

- Words cut by a PDF whose line break became a space (`institu- tions`, `non- state`) are
  repaired, when the text shows it twice or more, has the whole word elsewhere, or the word list
  knows it. Hanging hyphens (`pre- and post-war`) and typed dashes (`the model- were`) stay.
  New `hyphenation` fix in the report.
- Paragraphs cut mid-sentence by an empty line are joined.
- A space forgotten after a sentence or between comma-separated words is added.
- A grave accent typed for an apostrophe (`company`s`) becomes `’`.
- Math signs of Word's Symbol font (`×`, `±`, `≤`, `≥`, `≠`, `≈`, `°`) are repaired.
- An acronym keeps its hyphen when a line break cuts it from the next word (`AI-generated`).

## 0.1.0 — 2026-12-12

First release, extracted from the submission system of the Society for Institutional &
Organizational Economics.

- `tidyAbstract`, `tidyAbstractWithReport`, `repairText`, `splitParagraphs`.
- PDF repairs: hard line breaks, hyphenation, ligature characters, TeX font codes, lost
  ligatures, separated accents.
- LaTeX: quotes, dashes, accents, formatting commands, escapes, simple inline math.
- HTML tags and entities, mojibake, Word symbol bullets, invisible characters.
- Leading "Abstract:" label, spacing before punctuation (French aware).
- Optional word list for hyphenation.
- Command-line tool.

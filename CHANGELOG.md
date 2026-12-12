# Changelog

This project follows [semantic versioning](https://semver.org). Until 1.0, a minor version may
change what the cleaner outputs for some inputs; a patch version only fixes bugs.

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

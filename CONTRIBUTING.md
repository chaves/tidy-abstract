# Contributing

Thank you for helping. The most useful contribution is a **text that comes out wrong**, with
what you expected.

## Reporting a case

Open an issue with:

- the input, as short as possible: the sentence that goes wrong, not the whole abstract;
- what `tidyAbstract` returns, and what you expected;
- where the text came from (PDF made with LaTeX or Word, a web page, a LaTeX source…), since the
  same damage can mean different things in different sources.

**Abstracts are often unpublished or confidential.** Do not paste one into an issue, a test or a
pull request unless it is already public. Reduce it to the words that go wrong, or write a
sentence of your own that goes wrong the same way. Invisible characters matter: if the case
involves control characters or odd spaces, give them as escapes (`\x0b`, ` `) or run
`JSON.stringify(text)` on the input.

## Changing a rule

Every rule must stay:

1. **Conservative**: when in doubt, leave the text and report a warning. A missed repair costs
   the author a few seconds; a wrong one changes their words without telling them.
2. **Stable**: `tidyAbstract(tidyAbstract(x)) === tidyAbstract(x)`.
3. **Fast**, on any input: no regular expression that backtracks without bound. The tests feed
   long and hostile inputs to catch this.
4. **Harmless to clean text**: a well-formed abstract, a URL, a dollar amount, French
   typography come out unchanged.

Add a test for the case you fix, in `test/features.test.ts` or `test/sioe-regression.test.ts`,
and add the input to `test/properties.test.ts` if it is a new kind of damage.

## Checking against real abstracts

If you have access to a corpus of abstracts (a JSON array of strings, or of objects with an
`abstract` field), run:

```sh
pnpm corpus path/to/corpus.json --show 20
```

It reports how many abstracts change, which fixes fire, the warnings, and any abstract the
cleaner does not leave stable. Keep corpora outside the repository or in `corpus/`, which git
ignores.

## Development

```sh
pnpm install
pnpm test        # vitest
pnpm typecheck
pnpm build       # dist/
```

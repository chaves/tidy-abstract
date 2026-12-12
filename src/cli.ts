#!/usr/bin/env node
// tidy-abstract [file] — reads a file (or standard input), writes the tidied text.
import { readFileSync } from 'node:fs';
import { tidyAbstractWithReport, type TidyOptions } from './index.js';

const HELP = `Usage: tidy-abstract [options] [file]

Cleans up an abstract pasted from a PDF, a LaTeX source, Word or a web page.
Reads the file, or standard input when no file is given; writes the result to standard output.

Options:
  --report          print what was repaired and what to check, on standard error
  --json            print { text, changed, fixes, warnings } as JSON
  --no-latex        leave LaTeX markup as it is
  --no-html         leave HTML markup as it is
  --keep-label      keep a leading "Abstract:" label
  --language <code> language of the text: auto (default), en, fr…
  -h, --help        show this help
  -v, --version     show the version
`;

function main(argv: string[]): number {
	const options: TidyOptions = {};
	let file: string | undefined;
	let report = false;
	let json = false;
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === '-h' || arg === '--help') {
			process.stdout.write(HELP);
			return 0;
		} else if (arg === '-v' || arg === '--version') {
			const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
			process.stdout.write(`${pkg.version}\n`);
			return 0;
		} else if (arg === '--report') report = true;
		else if (arg === '--json') json = true;
		else if (arg === '--no-latex') options.latex = false;
		else if (arg === '--no-html') options.html = false;
		else if (arg === '--keep-label') options.removeLabel = false;
		else if (arg === '--language') {
			const value = argv[++i];
			if (!value) return fail('--language needs a value, such as en or fr');
			options.language = value;
		} else if (arg.startsWith('-') && arg !== '-') return fail(`unknown option ${arg}`);
		else if (file) return fail('give one file at most');
		else file = arg;
	}

	let input: string;
	try {
		input = readFileSync(file && file !== '-' ? file : 0, 'utf8');
	} catch (error) {
		return fail(`cannot read ${file ?? 'standard input'}: ${(error as Error).message}`);
	}
	const result = tidyAbstractWithReport(input, options);
	if (json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
	else process.stdout.write(`${result.text}\n`);
	if (report && !json) {
		process.stderr.write(`fixes: ${result.fixes.join(', ') || 'none'}\n`);
		process.stderr.write(`to check: ${result.warnings.join(', ') || 'nothing'}\n`);
	}
	return 0;
}

function fail(message: string): number {
	process.stderr.write(`tidy-abstract: ${message}\n\n${HELP}`);
	return 2;
}

process.exitCode = main(process.argv.slice(2));

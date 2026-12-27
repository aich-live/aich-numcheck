# Changelog

## 0.1.4

- End line comments at CR, U+2028 and U+2029 as well as LF and CRLF. A comment could hide later
  calls or apply its exception to the wrong line. The CLI now shows the matching line of source.
- Ignore calls written inside quoted strings continued with a backslash across a line break.
  The CLI and ESLint still report calls after the closing quote at their original positions.

## 0.1.3

- `numcheck lint` prints at most 120 characters of a source line with each finding, with `…` where a part is left
  out. It printed the whole line before. A file of 199 kB on one line with 100 findings gave 20 MB of output and
  gives 24 kB. Lines of up to 120 characters print as before
  ([#2](https://github.com/aich-live/aich-numcheck/issues/2)).
- Read quoted strings of any length. A string of more than 8.38 million characters ended the lint with
  "Maximum call stack size exceeded".

## 0.1.2

- Lint time now grows in proportion to the length of a file. Versions up to 0.1.1 went back to the start
  of the text at each division sign, quoted word and finding, and tried runs of blanks, unclosed quotes
  or comments, and character classes repeatedly. A file of 19,200 lines (532 kB) with 1,792 findings
  took 0.95 s and takes 4 ms on an Apple M6 with Node.js 26. Findings, positions and
  their order are unchanged ([#1](https://github.com/aich-live/aich-numcheck/issues/1)).

## 0.1.1

- Add executable examples and a browser source checker to the documentation.
- Package the CLI under `dist`. The installed command remains `numcheck`.
- Add repository and homepage metadata and checksummed release archives.

## 0.1.0

Initial aich-numcheck release with source linting, an ESLint flat-config plugin, binary64 digest
baselines, a runtime survey and a reusable cross-platform comparison workflow.

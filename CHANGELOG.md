# Changelog

## Unreleased

- Lint time now grows in proportion to the length of a file. Versions up to 0.1.1 went back to the start
  of the text at each division sign, quoted word and finding, and tried runs of blanks, unclosed quotes
  or comments, and character classes repeatedly. A file of 19,200 lines (532 kB) with 1,792 findings
  took 2.9 s and takes 11 ms on an Apple M-series processor with Node.js 26. Findings, positions and
  their order are unchanged ([#1](https://github.com/aich-live/aich-numcheck/issues/1)).

## 0.1.1

- Add executable examples and a browser source checker to the documentation.
- Package the CLI under `dist`. The installed command remains `numcheck`.
- Add repository and homepage metadata and checksummed release archives.

## 0.1.0

Initial aich-numcheck release with source linting, an ESLint flat-config plugin, binary64 digest
baselines, a runtime survey and a reusable cross-platform comparison workflow.

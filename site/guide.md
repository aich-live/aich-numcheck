# Guide

## Start with the source

Run `npx numcheck lint src` to locate operations that differed in the recorded survey.
For example, two machines may round a sine to adjacent binary64 numbers. A printed coordinate
can look identical while the bytes of an exported model change.

Use strict mode for an engine outside the survey. To replace a call, install the suggested
stdlib package directly and import its default function. Check the argument count first.
The reference for `Math.hypot` takes two arguments.

## Compare outputs

Record a digest on one machine and verify it on another with the same inputs.
At the first differing index, compare the input words before investigating the calculation.
The sign bit distinguishes positive and negative zero. A digest detects changes even
when the difference has no practical effect on a measurement.

## Interpret the survey

ECMA-262 (2025), §21.3.2 describes the Math functions. Section 21.3.2.31 covers sine.
IEEE 754-2019 §3.6 defines the binary64 format. A unit in the last place (ULP) measures
the spacing between adjacent representable numbers at a given magnitude.
The survey reports the largest observed distance from a reference in representable steps.
The digest instead compares exact words.

## Limits

<!--@include: ../README.md#limits-->

<!--@include: ../README.md#sources-->

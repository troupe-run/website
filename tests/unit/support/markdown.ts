// Small Markdown readers shared by the unit tests that hold text in Markdown files (the brand guide, the glossary).
// They live in scripts/vocabulary-lib.mjs, which the daily drift job runs too, so both read the guide the same way.
export { section, table } from '../../../scripts/vocabulary-lib.mjs';

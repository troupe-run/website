# Spec Delta

## ADDED Requirements

### Requirement: website's tests build delivered wording from the delivered scripts
A test in website SHALL NOT expect a sentence of a script delivered from troupe-run/infrastructure as written. It
SHALL build any it needs from the delivered script (an exported constant, an exported function called with the test's
values, or the delivered function website wraps called with the same inputs), and assert what website owns: how it
calls the script and which case was hit. A stand-in for a delivered script SHALL speak in website's own words.

#### Scenario: infrastructure rewords a delivered sentence
- **WHEN** a delivery that only rewords a sentence of a delivered script, such as one of `ci_paths.py`'s reasons, is
  written over website's `main`, and `uv run scripts/check.py --delivery` runs
- **THEN** it exits 0

#### Scenario: The delivered-wording rule judges website's tests
- **WHEN** the delivered `delivered-wording` rule judges every test file website tracks
- **THEN** it names none

#### Scenario: A test asserts a machine contract
- **WHEN** a test expects a delivered script's output key such as `check-args=`, a `::warning::` line, an exit code
  or a rule id
- **THEN** it may assert it as written, since changing one is a breaking change made in both repositories

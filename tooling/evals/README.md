# Evaluation Harness Placeholder

This directory will host automated checks for AI-generated content (prompt regression tests, hallucination detection, etc.). For now we provide a simple placeholder script invoked via `pnpm eval` to keep CI wiring in place.

## Getting Started
1. Replace `run-placeholder.mjs` with a script that executes your evaluation suite (e.g., `promptfoo`, `langsmith`, `giskard`).
2. Ensure the script exits with a non-zero code when evaluations fail.
3. Update documentation in `docs/product-strategy.md` and relevant ADRs when adopting new tooling.

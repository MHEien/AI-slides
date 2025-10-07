# Prompt Repository

Store reusable prompt templates, system messages, and structured context for AI workflows here. Suggested structure:

```
tooling/prompts/
  ingestion/
    outline.template.md
  generation/
    slide-copy.json
  design/
    layout-policy.md
```

Guidelines:
- Keep prompts under version control; reference them in ADRs when they influence decisions.
- Favor JSON/YAML outputs with explicit schemas to keep downstream services deterministic.
- Document known failure modes and tuning tips alongside each prompt file.

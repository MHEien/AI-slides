# Architecture Decision Records (ADRs)

We use Architecture Decision Records to capture significant technical and product choices along with their context, the options considered, and their outcomes. ADRs should be:

- **Atomic** – one decision per record.
- **Versioned** – never delete; supersede when decisions change.
- **Lightweight** – focus on rationale, trade-offs, and follow-up tasks.

## When to add an ADR
Create or update an ADR whenever a decision affects:

- Platform or infrastructure choices (e.g., orchestration, storage, providers).
- User-facing behaviors that are hard to reverse.
- Tooling or workflow changes that influence the whole organization.

## Format
Use sequential numbering with the pattern `NNNN-title.md`. Recommended sections:

1. **Status** – proposed, accepted, superseded.
2. **Context** – background and motivating forces.
3. **Decision** – what we chose and why.
4. **Consequences** – positive, negative, and open questions.
5. **Follow-up** – outstanding tasks or evaluation checkpoints.

Refer back to `docs/product-strategy.md` and prior ADRs for alignment.

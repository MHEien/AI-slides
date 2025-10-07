# 0001 — AI Orchestration Platform

- **Status**: Proposed
- **Date**: 2025-10-07
- **Owner**: Platform Engineering

## Context
The slide-generation flow relies on multi-step AI workflows: ingestion, outline drafting, slide scripting, design synthesis, and QA. We need orchestration that supports long-running tasks, retries, branching by feature tier, and observability. Options considered include maintaining bespoke queue workers, adopting Trigger.dev (serverless-friendly orchestrator), or Temporal (durable workflow engine).

## Decision
Adopt **Temporal** as the default orchestration backbone for AI workflows, wrapped in a small abstraction so Trigger.dev or native queues can be evaluated for lightweight jobs. Temporal offers durable execution, built-in retries, cancellation hooks, and strong TypeScript SDK support that integrates well with our Node-heavy stack.

## Consequences
- ✅ Reliable execution for multi-step generations with pause/resume and compensation when users tweak outlines mid-run.
- ✅ Centralized workflow history, enabling telemetry and prompt replay tied to `docs/product-strategy.md` KPIs.
- ⚠️ Requires operating Temporal Cloud or self-managed cluster (operational overhead, cost). We will prototype using Temporal Cloud’s serverless tier.
- ⚠️ Developers must learn workflow/activity paradigms; provide training and starter templates.

## Follow-up
1. Build a proof-of-concept workflow covering ingestion ➔ outline ➔ slide draft to validate Temporal SDK ergonomics.
2. Evaluate costs between Temporal Cloud and self-hosted options before GA.
3. Document developer onboarding guide in `/docs` (tutorial, common pitfalls).

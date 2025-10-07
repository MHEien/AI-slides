# Development Workflow & Tooling Guide

This repository is based on the Create T3 Turbo template and extends it with an AI-first product mission. Follow the steps below to keep contributions consistent and production-ready.

## 1. Local Environment
- Use Node.js `22.19.0` (see `.nvmrc`) and PNPM `>=10.15.1`.
- Copy `.env.example` to `.env` and configure Supabase/Postgres credentials plus Better Auth secrets.
- Run `pnpm install` followed by `pnpm dev` to start the turborepo watcher.

## 2. Core Commands
- `pnpm lint`, `pnpm format`, `pnpm typecheck` – run per package via Turbo.
- `pnpm test` – executes workspace-level tests (`--if-present`). Add package-specific `test` scripts as you build features.
- `pnpm eval` – reserved for AI evaluation suites (currently placeholder in `tooling/evals`). Replace as soon as prompts are in place.
- `pnpm db:push` / `pnpm db:studio` – manage Drizzle migrations against Supabase.
- `pnpm auth:generate` – regenerate Better Auth schema types after config changes.

## 3. Workflow Expectations
1. Open a discovery issue/PR draft with success metrics and evaluation plan.
2. Implement feature using AI assistance as needed, but validate outputs locally.
3. Update or add ADRs when decisions affect architecture or workflows (see `docs/adr/README.md`).
4. Ensure CI pipeline (lint → format → typecheck → test → eval) stays green before requesting review.
5. Capture telemetry hooks and update documentation (`docs/` or README) whenever workflows evolve.

## 4. AI Evaluation Roadmap
- Store prompts/configuration in `tooling/prompts/` (to be created) with version control.
- Build an automated evaluation harness (e.g., `promptfoo`, `langsmith`) and replace `tooling/evals/run-placeholder.mjs`.
- Track evaluation outcomes in PR descriptions; add regression cases when issues arise.

## 5. Security & Compliance
- Redact PII in logs and prompts; follow guidance in `docs/product-strategy.md` §6.
- Plan MFA/session hardening work as part of Better Auth follow-ups (ADR 0003).
- Keep dependency upgrades in check (Renovate bot) and run `pnpm lint:ws` after install to enforce workspace rules.

## 6. Collaboration
- Schedule weekly product sync & Prompt Lab sessions as documented in `docs/product-strategy.md` §9.
- Use feature flags (LaunchDarkly/Unleash) for controlled rollouts when integrating new AI agents.
- Record key learnings or deviations in new/updated ADRs so future contributors have the full context.

This document, combined with the product strategy and ADRs, is meant to be consumed before any new implementation effort.

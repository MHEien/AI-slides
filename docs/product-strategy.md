# AI Slides Platform — Product Strategy & Delivery Playbook

## 1. Vision & Product North Star
- Deliver lightning-fast, AI-first storytelling that converts unstructured knowledge into professionally art-directed presentations.
- Balance automation with transparent controls so users can iterate safely and trust the output.
- Reinforce a premium experience: polished design defaults, collaboration flows, and exports that hold up against agencies and premium tools (e.g. Gamma, Canva, Pitch).

Success metrics will focus on **time-to-first-usable-deck**, **deck satisfaction (CSAT/NPS)**, conversion from Free ➔ Pro, and **team retention** via shared workspaces.

## 2. Audience & Subscription Tiers
| Tier | Who | Core Value | Guardrails |
| --- | --- | --- | --- |
| Free | Students, indie makers validating ideas | 3 decks/month, limited themes, watermark exports | No brand kits, standard support |
| Pro | Consultants, founders, marketers | Higher quotas, brand palettes, AI art credits, version history | Usage-based metering & upsell to Teams |
| Teams | Agencies, enterprises | Shared workspace, approval flows, brand governance, API access, SSO, consolidated billing | SLA & security reviews |

## 3. Experience Pillars
1. **Frictionless ingestion** — drag & drop multi-format docs/URLs with live parsing previews, section controls, and smart chunking.
2. **Guided co-creation** — AI proposes outlines, allows quick edits, and keeps the user in the loop at every stage.
3. **Design intelligence** — layout engine + theme marketplace + brand kits that ensure visual consistency (color, type, imagery, accessibility).
4. **Iterate & collaborate** — regenerate per slide, inline edits, comments, roles/permissions, analytics on usage.
5. **Fluid exports** — interactive web decks, PDF, PPTX/Keynote, embeddable viewers.

## 4. Feature System Overview
| Capability | Highlights |
| --- | --- |
| Intake & Understanding | OCR + semantic chunking, metadata extraction (topics, tone, audience), plagiarism checks |
| Narrative Planning | Mode presets (pitch, educational, report), auto-estimated length, outline editing UI |
| Slide Scripting | Title + bullets + speaker notes, copy length heuristics, optional copywriting tone adjustments |
| Visual Design | Layout selection by content type, AI-curated colorways, generated imagery/icons with brand alignment |
| Quality Guardrails | Style validation, accessibility checks (contrast, font sizes), duplication detection |
| Collaboration | Real-time co-editing, comment threads, activity timeline, workspace permissions |
| Publishing & Analytics | Versioning, shareable live decks, export workflow, deck performance insights (views, time-on-slide) |

## 5. Technical Architecture (High Level)
- **Frontend**: Next.js app router, React server components, design system in `packages/ui`, SSR for marketing + app shell.
- **APIs**: tRPC endpoints for synchronous interactions; background jobs orchestrated by Temporal/Trigger.dev (or custom worker) for long-running generation.
- **File Pipeline**: Upload ➔ storage (S3/R2) ➔ preprocessing service (Node/Python workers, Unstructured, pdfminer) ➔ sanitized text store.
- **Knowledge Layer**: Embeddings (OpenAI, Voyage, or local) stored in pgvector/Weaviate; metadata persisted in Postgres.
- **AI Orchestration**: Multi-agent workflows (LangChain, Marvin, custom) with structured outputs enforced by JSON schema/function calling.
- **Design Engine**: Layout primitives + constraint solver (e.g. Grid-based, Tailwind tokens) rendered server-side, stored as JSON diff for realtime editing.
- **Image Generation**: Integration with DALLE/SDXL for concept art; fallback to stock search (Unsplash, Pexels) with licensing checks.
- **Collaboration Stack**: Liveblocks/Yjs for CRDT state, WebSockets via tRPC subscription adapters, event sourcing for version history.
- **Auth & Billing**: Better Auth (with Drizzle adapter + Supabase Postgres) for social/email login, Stripe for billing/usage metering, LaunchDarkly/Unleash for feature flags.
- **Observability**: OpenTelemetry for tracing, PostHog for product analytics, Sentry for errors, dedicated LLM cost dashboard.

## 6. AI & Data Governance
- **Prompt/Response Logging**: Store sanitized prompts, outputs, and parameters for reproducibility; redact PII before persistence.
- **Evaluation Loop**: Automatic regression suite on representative documents (unit tests on prompt pipelines + human review).
- **Safety Filters**: Toxicity & hallucination detection (OpenAI moderation or custom guardrails) before surfacing to users.
- **Model Strategy**: Tiered providers (OpenAI, Anthropic, local) chosen per workload; fallbacks and rate-limit aware queueing.
- **Compliance**: Align with SOC2 roadmap, document data residency, retention options for enterprise customers.

## 7. Product Roadmap (Rolling 4 Phases)
1. **Foundation (Month 0-2)**
   - Auth, basic billing scaffolding, document upload, outline generator MVP.
   - Manual theme selector, simple React renderer, PDF export.
2. **Core Experience (Month 2-4)**
   - Full outline ➔ slide pipeline, regeneration per section, AI imagery beta.
   - Brand palette upload, Pro tier launch with metered usage + Stripe checkout.
3. **Delight & Collaboration (Month 4-7)**
   - Layout intelligence V2, speaker notes, analytics dashboard, comment system.
   - Teams tier: shared workspaces, role-based permissions, approval flows.
4. **Enterprise & Differentiation (Month 7+)**
   - Public API/SDK, knowledge base learning from previous decks, interactive embeds, governance controls (SSO, SCIM).

Each milestone should ship with telemetry & beta feedback loops to refine prompts and UX.

## 8. AI-Accelerated Development Playbook
Drawing on guidance from GitHub Next, Microsoft Copilot documentation, and Thoughtworks Tech Radar recommendations:

### 8.1 Team Norms & Governance
- Define acceptable use: AI suggestions reviewed by humans before merge, with explicit accountability on PRs.
- Maintain a "prompt ledger" (Notion/Markdown) tracking effective prompts, context packs, and known failure modes.
- Establish review cadence for AI-generated assets (copy, design) to ensure brand compliance.

### 8.2 Prompt & Context Management
- Encapsulate prompts as version-controlled templates in `tooling/prompts/`; include tests that exercise critical scenarios.
- Use structured outputs (JSON/YAML) and validation schemas to keep downstream services deterministic.
- Chain-of-thought and system prompts stored separately to prevent accidental edits.

### 8.3 Quality Assurance & Testing
- Require unit/integration tests for AI pipeline adapters; use recorded fixtures to detect regressions in parsing and formatting.
- Add "golden" document suites (short/medium/long) and snapshot tests for slide rendering.
- Introduce automated eval harness (e.g. `promptfoo`, `langsmith`, `giskard`) scoring relevance, toxicity, factuality; run in CI on critical branches.

### 8.4 Security & Compliance
- Prevent sensitive data leakage by stripping uploads after processing unless user opts-in to retention.
- Log model/provider usage for export controls, cost tracking, and incident response.
- Monitor dependency licenses and AI terms-of-service for compliance before switching providers.

### 8.5 Delivery Workflow
1. **Discovery Ticket** → define user story, success metrics, evaluation plan.
2. **Design & Prompt Draft** → collaborative doc + quick prototype; capture sample inputs/outputs.
3. **Implementation** → pair or mob with AI assistance, keep PRs small (<300 LOC) for review clarity.
4. **Evaluation** → run automated tests + eval harness; document qualitative findings in PR description.
5. **Review & Merge** → human approval mandatory; checklist ensures prompts/tests updated, telemetry events added.
6. **Release** → feature flagged rollout, monitor analytics + error dashboards; gather user feedback for fine-tuning.

### 8.6 Tool Stack Recommendations
- Source control: GitHub with branch protections, required status checks (lint, tests, eval score thresholds).
- CI/CD: TurboRepo + GitHub Actions (or Vercel/Cloudflare pipelines) with caching for turbo tasks.
- Prompt Ops: `promptfoo` or `LangSmith` for evaluations; `OpenTelemetry` spans for prompt tracing.
- Knowledge capture: Documentation in `/docs`, decision records as ADRs, internal wiki for process updates.

## 9. Documentation & Communication Cadence
- Weekly product brief: progress vs roadmap, telemetry snapshot, upcoming experiments.
- Bi-weekly "Prompt Lab" session to share findings, retire ineffective prompts, add new guardrails.
- Monthly design reviews aligning generated decks with brand guidelines and accessibility standards.
- ADR template stored in `docs/adr/` to log major technical decisions.

## 10. Immediate Next Steps
1. Create ADRs for tooling selections (orchestration platform, vector DB, auth provider).
2. Prototype ingestion ➔ outline flow using 3 representative documents to validate prompts + chunking.
3. Set up CI skeleton (lint, tests, placeholder eval harness) to enforce quality gates from the start.
4. Draft brand/style guidelines for AI-generated decks (color ratios, typography, imagery rules).

---
_Last updated: 2025-10-07 14:04 CEST_

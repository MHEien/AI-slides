# 0002 — Vector Storage & Retrieval Layer

- **Status**: Proposed
- **Date**: 2025-10-07
- **Owner**: Data Platform

## Context
We must persist embeddings for uploaded documents and AI-generated deck memory. Requirements: hybrid search (semantic + metadata filters), compatibility with Postgres (existing template), transparent operations, and portability between cloud providers. Candidates: Postgres with `pgvector`, Weaviate (managed), Pinecone, or open-source Milvus.

## Decision
Start with **Postgres + pgvector** hosted via Neon or Supabase. The template already uses Postgres for transactional data, simplifying operations and keeping metadata and embeddings co-located. We will leave room to federate into managed vector DBs if scale or latency demands arise.

## Consequences
- ✅ Single persistence layer reduces DevOps overhead; transactional + vector queries remain in SQL.
- ✅ Works locally and in CI without additional services.
- ⚠️ Requires careful indexing and tuning for large-scale vectors; may hit size/performance limits with growth.
- ⚠️ Need background jobs to vacuum/maintain index health as decks scale.

## Follow-up
1. Define schema migrations for embeddings (chunk table + metadata) in `packages/db`.
2. Create benchmark script to monitor query latency beyond 1M vectors; set thresholds for evaluating dedicated vector stores.
3. Draft escalation ADR if/when we outgrow pgvector (e.g., adoption of Weaviate or Pinecone).

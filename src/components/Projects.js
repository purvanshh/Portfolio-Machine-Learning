import React, { useState } from 'react';
import { ChevronDown, Github, PlayCircle, ExternalLink } from 'lucide-react';

const projects = [
    {
        name: 'Termer',
        status: 'Live on Cloudflare Workers',
        problem:
            "A hiring test usually checks whether the fix worked, not how the engineer got there, so careful debugging, lucky guessing and pasting into a chatbot all look the same. Termer hands a candidate a broken simulated machine in their own terminal, from one curl command and with no account. A deterministic verifier checks the fix; then an LLM judge scores how they worked on six process dimensions, citing the exact commands behind every score, and a human makes every decision.",
        approach: [
            "The client is a plain bash script that runs on macOS's stock bash 3.2, with a PowerShell twin for Windows. Both are rendered from one config file, which also sets the pages, intake questions and role-specific links (/r/<role>)",
            "Each session is a Durable Object running a deterministic world model: files, config bindings, services, HTTP and logs on a logical clock, with no randomness. Services read their config only when started, so editing a file and forgetting the restart is a real, visible mistake",
            "The verifier behind submit checks outcomes (HTTP status, service state, file contents). It is never an LLM and never says which check failed",
            "The judge turns the command log into facts, retrieves rubric clauses with BM25 (plus dense embeddings when available, fused with RRF), then asks Claude for a score, rationale and citations per dimension in a strict schema. Every citation has to point at a real command",
            "Gates run after the judge. No passing submit means INCOMPLETE and no score, changing the system after the last submit caps the overall at 2, probing the grader caps root cause at 2, and an injection attempt goes to a human with no penalty",
            "A daily improver measures judge–human agreement (quadratic-weighted κ), proposes rubric edits where it is weak and shadow-scores them on 10% of live sessions. A candidate rubric is promoted only if no dimension drops more than 0.05 and the overall gains at least 0.02",
        ],
        failureFix:
            "The judge has to give the same scores for the same work, but current Claude models don't take a temperature, so re-scoring an unchanged session could change a candidate's numbers. Scores are now memoised on sha256(rubric hash + model + judge input): an unchanged trajectory under an unchanged rubric reuses the stored result, and a replay re-judges only when something really changed. A score whose citation doesn't point at a real command is replaced by the heuristic score and sent to a human.",
        differentiators: [
            "Time is recorded but never scored, and tool choice is never a signal: using the assistant is judged on how precise the prompts were and whether the answers were checked",
            "The assistant sees the brief and the command list, never the machine or the answer, and the fault spec never leaves the server",
            "Candidate text reaches the judge inside nonce-tagged blocks with instruction-like spans neutralised; injection attempts are shown to reviewers, never penalised automatically",
            "Exactly-once commands: Each carries a sequence number, a retry replays the stored answer, and a dropped connection resumes from the last checkpoint",
            "No containers or PTYs: It runs on Workers, Durable Objects and D1, and with no API key it runs fully deterministic (a scripted assistant and the heuristic judge)",
            "Bring your own key: An optional Anthropic key is checked, kept encrypted in the session's Durable Object and deleted as soon as the session is scored",
        ],
        tech: 'JavaScript · Cloudflare Workers · Durable Objects · D1 · Claude (Haiku, Sonnet, Opus) · Bash · PowerShell · Next.js',
        results: [
            "89 tests pass, covering the world model, challenges, sessions, judge, gates, κ, Elo, the LLM client, script and server parity, and the bash client",
            "All 5 built-in challenge templates are valid across 50 seeds each: broken at the start, solvable, deterministic and not fixed by restarting everything",
            "The calibration harness holds every design anchor on all five templates (heuristic judge): a careful candidate scores 4.25–4.67, a speed demon 2.5–2.86, and a candidate who gives up gets INCOMPLETE",
            "Live at termer.termer.workers.dev with a native Windows client; every finished session updates the challenge's and the candidate's Elo rating",
        ],
        github: 'https://github.com/purvanshh/Termer',
        film: 'termer',
        liveUrl: 'https://web-pearl-xi-eg8cmnz2ay.vercel.app/',
        limitations: [
            "The machine is simulated: A small command set (ls, cat, grep, ps, logs, curl, set, write, run, stop and a few more), not a real Linux shell",
            "Five built-in challenges across three fault classes (network, process, config); concurrency and dependency faults are not covered yet",
            "There is no golden set of human reviews yet, so judge–human κ has not been measured on real candidates",
            "The live deployment has no Anthropic key of its own, so a session without a candidate's key uses the heuristic judge",
        ],
        futureImprovements: [
            "Real Linux environments with PTY recording, so candidates work in a full shell",
            "Concurrency and dependency fault classes",
            "Collect human reviews into a golden set and pin the κ baseline that CI enforces",
            "Watch external coding agents, so delegation to them can be judged the same way as ask",
        ],
    },
    {
        name: "Nexora",
        status: 'Live on Hugging Face',
        problem:
            "An office task like “log the latest Acme Corp invoice” looks simple until an agent picks the wrong sender, repeats a write that already landed, or reports a success it never checked. Nexora is a narrow prototype that does a few of these tasks end to end against a local mock company (mail, finance, HR): it plans, runs real tools, asks before writes, and checks the outcome itself.",
        approach: [
            "A hand-written ReAct loop (gpt-4o-mini, temperature 0) over a REST API client, a Playwright browser, a sandboxed file tool and an ask_user tool",
            "Every POST, PUT, PATCH or DELETE pauses with the exact JSON payload for approve or reject; an ambiguous request (zero or several matching senders, missing fields) gets a free-text clarifying question",
            "HTTP 5xx and connection errors retry; 4xx validation errors do not, because the planner has to fix the request. When retries run out, the user picks retry, skip or abort",
            "A separate verifier re-derives the expected values from the source APIs, confirms the system state with its own query and rejects out-of-scope writes. It never reads the agent's summary",
        ],
        failureFix:
            "The first leave-write batch passed 0 of 10. The agent had made the right POST every time, but the verifier built its expectations from facts the agent was meant to save with remember, and the model skipped that step. The verifier now parses its expectations from the task text only; I removed an interim fallback that trusted the agent's own POST body (it would only catch server mangling, not a wrong write) and added a wrong-date negative test. The next batch passed 10 of 10.",
        differentiators: [
            "Client-side invoice_id: an ambiguous 500 on an invoice POST is recovered through a 409 and a matching GET, not a duplicate write",
            "Summaries come from fixed templates with the source and target records embedded as JSON, so the model never writes an amount",
            "The seed mail holds an older Acme invoice, a malformed reminder and an “Acme Corporation” decoy, so “latest Acme Corp” is not trivial",
            "No LangChain, CrewAI or LangGraph: the loop is plain Python in agent/loop.py, so every step can be read and explained",
        ],
        tech: "Python · OpenAI (gpt-4o-mini) · FastAPI · Playwright · httpx · Pydantic v2 · Typer · pytest · Streamlit",
        results: [
            "10 of 10 passes on the primary invoice task and 10 of 10 on the leave write (4 Oct 2026, auto-approve, happy path only)",
            "That is a sample, not a reliability figure: at temperature 0 the runs are close to deterministic, and even ten independent passes only support a true rate above roughly 69% at 95% confidence",
            "Checked-in traces for a clean run, a chaos run (HTTP 500, retry, then 201) and a payslip lookup that reuses the same loop with no writes",
            "Tests cover sandboxing, chaos retries, write approval, idempotent invoice recovery, leave uniqueness, verifier scope, both end-to-end flows and the escalation abort",
        ],
        github: "https://github.com/purvanshh/Nexora",
        film: 'nexora',
        liveUrl: "https://nexora-delta-red.vercel.app/",
        limitations: [
            "Works only against the bundled mock app",
            "Leave IDs are server-generated, so a leave POST that commits and then returns 500 can still duplicate on retry; the verifier fails if more than one matching record exists",
            "Retry and escalation are still coupled for permanent 500s (retry N times, then ask)",
            "The verifier's deep checks are per-task templates (invoice, payslip, leave); unknown tasks fail closed",
            "Browser confirmation is secondary and the model sometimes skips it",
        ],
        futureImprovements: [
            "Idempotency keys on every write endpoint, not only invoices",
            "Separate policies for transient and persistent failures before retrying",
            "Generic verifier hooks so a new write task needs less hand-written Python",
            "Read-only Gmail and Slack connectors over OAuth, and a live step playback UI",
        ],
    },
    {
        name: 'PRGuard AI',
        status: 'Live on Vercel',
        problem:
            'Code review is a bottleneck: it consumes senior developer hours, slows delivery, and vulnerabilities slip through when reviews are rushed. Automated linters catch syntax errors; human reviewers miss security flaws under fatigue. Neither produces structured confidence scores for findings.',
        approach: [
            'Three parallel Celery agents (Style, Logic, Security) on dedicated queues; each combines deterministic rule checks with LLM reasoning and runs in under 5 minutes with autoretry/backoff',
            'Style agent retrieves semantically similar code from ChromaDB for project-specific conventions; Logic agent feeds tree-sitter AST summaries (Python/Go/TypeScript/Rust) to the LLM; Security agent runs regex + security-prompted LLM detection',
            'Refinement loop (rounds 1–3) with a Coordinator agent and a Confidence Arbitrator that assigns weighted scores (rule_based: 0.9, llm_reasoning: 0.6, inferred: 0.3) and detects cross-concern disagreements',
            'Full webhook security pipeline: HMAC-SHA256 verification, replay protection (Redis, 5-min TTL), timestamp validation, per-repo/IP rate limiting, sandboxed repo clones with LRU-evicted caching',
        ],
        failureFix:
            'The batch review script silently killed all 4 workers when a single thread hit a JSONDecodeError from a truncated LLM response. The fix: wrapped json.loads() in try/except to record raw responses instead of crashing, switched from end-of-batch writes to per-PR incremental checkpoints, and added a --resume flag that skips completed PRs by reading the partial results file.',
        differentiators: [
            'Disagreement detection; flags when one agent reports high-severity findings that another does not',
            'Hybrid confidence scoring prevents inflation from speculative LLM output',
            'Webhook security: HMAC, replay protection, rate limiting, sandboxed clones, payload size limits',
            'Structured JSON logging with OpenTelemetry trace propagation, Prometheus metrics, WebSocket live streaming',
        ],
        tech: 'Python · FastAPI · Celery · Redis · ChromaDB · tree-sitter · DeepSeek API · PostgreSQL · Docker',
        results: [
            '0.92 F1 (0.92 precision, 0.92 recall) on 50 real-world CVE-fix PRs from python/cpython and nodejs/node',
            '0.82 F1 on synthetic benchmark of 200 fixture PRs (CI/regression gate)',
            'Catches command injection, SQL injection, hardcoded secrets, bare excepts, off-by-one errors across 288 test cases at 77% coverage',
            'Async pipeline with retry/backoff, circuit breakers, token budgeting, <30s median review time per PR',
        ],
        github: 'https://github.com/purvanshh/PRGuard-AI',
        film: 'prguard',
        liveUrl: 'https://frontend-chi-three-97.vercel.app/',
        limitations: [
            'Rule-based detectors are shallow; regex heuristics produce false positives on complex code (not a replacement for Semgrep/CodeQL)',
            'Multi-language support is uneven; AST parsing is Python-heavy; Go/TypeScript/Rust rely almost entirely on the LLM pass',
            'No incremental analysis; every PR is fully re-analysed without diff-aware caching across sequential PRs',
            'Chunked PR analysis not yet implemented; PRs exceeding 50 files or 5000 lines are truncated rather than chunked and merged',
            'Secret scanning is regex-only; no entropy analysis or pre-commit hook integration; misses obfuscated JWT tokens',
        ],
        futureImprovements: [
            'Integrate CodeQL or Semgrep for deep static analysis across all supported languages',
            'Implement diff-aware caching for file-level analysis across sequential PRs',
            'Add chunked PR analysis with merge for PRs exceeding 50 files',
            'Integrate GitHub Advisory Database / NVD direct query instead of pip-audit shell-out',
            'Add entropy-based secret scanning to catch obfuscated structured secrets',
        ],
    },
    {
        name: "ARJUNA flight log analysis",
        status: "IIT Madras internship · in progress",
        problem:
            "A drone's flight log holds the reason a flight went wrong, but reading it means lining up setpoints, estimator output and raw sensors by hand. Worse, a controller holds its estimate on the setpoint, so “setpoint minus estimate” looks fine even when the drone is somewhere else. ARJUNA reads a log and reports every fault code, plus what the drone was told, what it thought and what really happened.",
        approach: [
            "Imports ULog with pyulog, verifies the hash chain, refuses unknown schema versions, frames or profiles, and keeps one timeline where missing data is NaN, never 0, and gaps are never filled",
            "Rule checks for all 13 fault codes in the ARJUNA Flight Logging Standard v1.1, plus physics checks from the quadcopter model (hover balance, thrust residual, per-motor efficiency fit). These return in about a second with no AI",
            "Cross-checks that tell a real fault from a lookalike: wind against a weak motor, a barometer reading a pressure that is impossible at that height, a compass disturbed by motor current",
            "Any CSV is converted to a standard v1.1 .ulg first (time, angle and gyro units, g vs m/s² and the FRD→FLU frame flip are inferred and written down; columns that cannot be mapped are dropped and listed, never guessed), then goes through the same pipeline as a native log",
            "An AI agent then investigates with code tools (signal stats, period comparison, frequency, correlation, motor outputs, what changed first before an event) and answers the pilot's “what I saw” report",
        ],
        failureFix:
            "On reference flight 144832, setpoint minus estimate looked fine, because the controller kept its estimate on the 1.50 m setpoint wherever the drone actually was. The tracking module now builds an independent height (a range sensor, or GPS climb rate integrated from the ground, corrected for GPS delay, with an uncertainty) and compares all three. On 144832 the drone was told 1.50 m and really flew at about 0.55 m, and the same flight as CSV and as ULog must give that same answer.",
        differentiators: [
            "Told, thought, really: height and path are shown as the setpoint, the estimator's belief and a measurement the estimator did not produce, on one scale",
            "A height finding is raised only when the whole chain holds (a steady setpoint, height anchored on the ground at both ends, GPS at 8 Hz or faster, a mismatch above the largest of 0.3 m, three times the uncertainty and 25% of the setpoint). Otherwise the report says why it could not check",
            "The agent cannot submit until it has examined every finding; a validator then removes any sentence whose numbers do not trace to a tool result, any safety verdict and any cause stated as certain",
            "Each check runs on its own: if one fails on an unusual log, the rest still run and the coverage table lists it as “could not run”",
            "GPS coordinates and engineer labels are never sent to the AI, and an investigation only runs with consent per flight",
        ],
        tech: "Python · pyulog · NumPy · FastAPI · Next.js · OpenAI (gpt-5.4-mini) · Hugging Face Spaces · Vercel",
        film: 'arjuna',
        liveUrl: 'https://uav-telemetry.vercel.app/',
        results: [
            "Reproduces every expert label on the 188 real flights of the 263-flight dataset (0 missed across 8 fault codes) and classifies every flight the same way as the manual triage (flight, bench test, ground only)",
            "The motor efficiency fit recovers a simulated 20%-weak motor to within 1%",
            "The descent detector flags 8 flights, each a fall while the autopilot commanded a climb or a hold; 7 of the 8 also carry a MOTOR_ESC label",
            "Cross-checks ran over 187 flights without an error; 126 read about half the real barometric pressure, all on the same board, which points at an MS5607 read as an MS5611",
        ],
        limitations: [
            "The dataset is converted ArduPilot data at 10–25 Hz; the motor efficiency fit needs body rates and motor outputs at 100 Hz or more, so on these logs it says why it did not run",
            "Most dataset flights have 5 Hz GPS, so their independent height is shown but not judged",
            "The wind and motor-by-heading checks need headings at least 60–90° apart; otherwise they say they cannot tell wind from an airframe cause",
            "The label comparison was made before the cross-checks were added and has not been repeated since",
            "The ARJUNA guide asks for an offline-first assistant; this deployment uses a cloud model and sends only tool results",
        ],
        futureImprovements: [
            "Read telemetry live during the flight instead of after landing, running the same checks on a rolling window",
            "Turn findings into corrective actions while the mission is still running (for example, hold and turn slowly when a motor imbalance may be wind) so the pilot can finish the mission",
            "Give preventive checks before the next flight from the history of a board's logs",
            "Run the assistant offline on the ground station, and check RSA signatures once a board public key is configured",
        ],
    },
    {
        name: 'SentinelOps AI',
        problem:
            'Automated incident reasoning systems often hallucinate under pressure, lack deterministic safety gates, and fail when primary APIs error. SRE operations require auditable reasoning and strict operator control.',
        approach: [
            'FastAPI control plane manages incident state, approvals, dynamic evaluations, and WebSocket telemetry streaming',
            'LangGraph StateGraph deterministically orchestrates the incident pipeline (from triage and concurrent evidence collection to risk analysis)',
            'Root-cause engine algorithmically scores candidates and estimates blast radius via static topology traversal and Monte Carlo simulations',
        ],
        failureFix:
            'Integrated a multi-layer provider resilience chain (Primary API → Secondary Provider → Local Ollama → Deterministic Rule Classifier) to prevent execution halts during API outages.',
        differentiators: [
            'Telemetry Integrity Scoring: Detects gaps, completeness, and corruption in incoming metrics/logs before reasoning',
            'Causal Ambiguity Detection: Resolves causal conflicts into stable, competing, or insufficient evidence states',
            'Durable Operator Escalations: Human-in-the-loop validation triggers on low confidence, high blast radius, or telemetry blackouts',
        ],
        tech: 'Python · FastAPI · LangGraph · Redis · Celery · PostgreSQL · Qdrant · Prometheus · Next.js',
        results: [
            'Attains 0.9917 router consistency and 100% dangerous remediation rejection rate under red-team evaluation',
            'Maintains operational survivability with automatic fallback modes: Full, Degraded, Local_Only, Safe_Mode, and Observe_Only',
            'Verified via a deterministic replay benchmark suite containing 121 incidents and 40 operational chaos scenarios',
        ],
        github: 'https://github.com/purvanshh/SentinalOps',
        limitations: [
            'Simulation-Only Validation: Evaluations are performed on synthetic incident datasets and chaos-injected replays rather than live production environments.',
            'LLM Non-Determinism: Core reasoning relies on external LLM APIs, where outputs can vary across runs even with pinned seeds.',
            'Uncalibrated Confidence Scoring: Confidence bounds are derived from heuristic evidence weights and are not yet empirically calibrated.',
            'In-Process Checkpoint Persistence: Workflows use an in-process MemorySaver, meaning cross-process interrupt and resume is not supported.',
        ],
        futureImprovements: [
            'Enriching Mock Evidence: Injecting configuration changes and causal dependency metadata into the evaluation harness.',
            'Learned Causality: Replacing rule-based candidate scoring with statistically grounded causal inference models.',
            'Live Telemetry Connectors: Migrating evidence agents from mocked clients to production-ready Prometheus, Loki, and GitHub integrations.',
            'Durable Checkpointing: Integrating langgraph-checkpoint-postgres for persistent cross-process state management.',
        ],
    },
    {
        name: 'DRISE',
        problem:
            'Enterprise document extraction breaks on a three-way tradeoff: OCR-only systems lose layout semantics, template matchers break on vendor drift, and LLM extractors are expensive, non-deterministic, and unsafe for schema-critical finance workflows.',
        approach: [
            'Uses a CORD + FUNSD fine-tuned LayoutLMv3 pipeline to jointly encode text, bounding boxes, and page pixels, preserving document structure across receipts, invoices, and scanned forms',
            'Runs a typed FastAPI ingestion path with extension, MIME, and magic-byte validation, PDF rasterization, deterministic image normalization, PaddleOCR token extraction, and batch-safe cleanup',
            'Applies category-aware grouping, locale-aware field recovery, normalization (dates to ISO 8601, currencies to floats), and cross-field constraint checks so outputs remain schema-valid and auditable',
        ],
        failureFix:
            'Early extraction quality collapsed on OCR artifacts like O/0 confusion, split totals, and locale-specific decimal separators. I fixed this in the deterministic recovery layer with context-aware artifact correction, semantic category propagation, and invoice-total reconciliation instead of chasing the issue with repeated model retraining.',
        differentiators: [
            'Deterministic Post-Processing: Guarantees identical outputs for identical inputs, with 100% schema-valid JSON and zero hallucination risk in the extraction layer',
            'Benchmark Discipline: Compares DRISE head-to-head against LLM-only and RAG+LLM baselines on 201 annotated documents with McNemar significance testing and ablation studies',
            'Cost-Efficient Document AI: Delivers near-SOTA structured extraction at roughly $0.000049 per document, far below token-priced LLM extraction approaches',
            'Defense-in-Depth Security: Validates uploads at extension, MIME type, and magic-byte level before OCR or model inference begins',
        ],
        tech: 'Python · PyTorch · LayoutLMv3 · PaddleOCR · FastAPI · Docker',
        results: [
            'Reaches 0.8704 validation F1 on the fine-tuned model and 0.8576 token-level F1 on the CORD test split, up from a 0.625 masked micro-F1 starting checkpoint',
            'Maintains 100% schema validity across all processed documents while benchmarking against LLM-only and RAG+LLM baselines on 201 annotated documents',
            'Runs at roughly $0.000049 per document with ~349ms CPU inference, making the system materially cheaper than LLM-only extraction while staying self-hosted and deterministic',
        ],
        github: 'https://github.com/purvanshh/DRISE-experiments',
        limitations: [
            'Current model quality is strongest on receipts, invoices, and form-style documents; broader generalization across highly specialized layouts still needs more annotated data',
            'OCR quality remains a hard dependency, so heavily degraded scans or non-English documents can still bottleneck downstream extraction quality',
            'Deterministic recovery logic is intentionally schema-aware; expanding to arbitrary new document families requires new normalization and constraint rules',
            'High-resolution multi-page rasterization is memory-heavy, so very large PDF batches need streaming page handling to stay resource-bounded',
        ],
        futureImprovements: [
            'Expand fine-tuning to broader enterprise document families beyond CORD/FUNSD-style layouts',
            'Add multilingual OCR and evaluation coverage for non-English business documents',
            'Turn the evaluation harness into a reusable benchmarking framework for document-intelligence system comparisons',
            'Implement streaming rasterization and page-wise batching for large multi-document workloads',
        ],
    },
    {
        name: 'GitHub Codebase Intelligence',
        problem:
            'Understanding a new codebase requires reading thousands of files. Grep has no semantics. LLMs hallucinate without grounded context.',
        approach: [
            'Ingestion: clone → tree-sitter AST parsing → symbol-level chunking (function/class boundaries, not token windows) → embeddings → ChromaDB',
            'Graph construction: file-level dependency graph + function-level call graph via NetworkX',
            'Retrieval: vector similarity → graph expansion (imports + callers/callees) → cross-encoder reranking (bge-reranker-large)',
        ],
        failureFix:
            'Pure vector search returned topically similar but structurally unrelated code. Adding graph expansion via actual import/call relationships grounded retrieval in real code structure.',
        differentiators: [
            'Graph-aware retrieval using real dependency and call relationships, not just embedding distance',
            'Symbol-level chunking preserves function/class boundaries',
            'Every answer includes file, symbol, and line-number citations',
        ],
        tech: 'Python · tree-sitter · ChromaDB · NetworkX · GPT-4o · bge-reranker-large · FastAPI · Streamlit',
        results: [
            'Tested on nanoGPT, FastAPI, LangChain - answers architectural questions with file-level citations',
            'Graph-aware retrieval improves relevance over pure vector search',
            'Full UI: repo ingestion, QA, architecture dashboard with dependency hubs',
        ],
        github: 'https://github.com/purvanshh/github-rag',
        limitations: [
            'Graph expansion is limited to one hop of imports and callers/callees; deeper structural relationships are not explored',
            'Cross-encoder reranking adds ~200ms latency per query, impacting interactive response times at scale',
            'Chunking at symbol boundaries works well for functions and classes but breaks on top-level scripts and unstructured modules',
            'No incremental indexing; full re-ingestion is required when the codebase changes',
        ],
        futureImprovements: [
            'Extend graph expansion to multi-hop traversal with configurable depth limits to capture transitive dependencies',
            'Replace cross-encoder reranking with binary passage re-ranking distillation for sub-50ms overhead',
            'Add support for module-level natural language documentation chunking alongside symbol-level chunks',
            'Implement incremental indexing via git diff change detection and selective re-embedding',
        ],
    },
    {
        name: 'AuditLend Intelligence Core (ALICe)',
        problem:
            'Credit decisions must be explainable, auditable, and deterministic. Typical systems fail silently under degraded data, lack calibrated probability estimates, and produce no per-decision audit trail defensible in regulatory review.',
        approach: [
            'Implements a transactional outbox pattern to atomically commit API application writes and Celery task intents to PostgreSQL, eliminating silent task loss under network partition',
            'Calibrated XGBoost model (XGB_V1) trained on 1.3M Lending Club loans with isotonic regression reduces ECE from 0.0162 to 0.0036; per-decision SHAP values explain top-8 feature contributions',
            'Full ML lifecycle: MLflow experiment tracking, file-backed model registry, KS-test drift detection, ONNX export, LRU+TTL prediction cache, A/B experimentation, causal inference via PSM, uplift modeling, and portfolio risk analytics',
            'Dual scoring paths: deterministic RULE_SET_V1 heuristic and calibrated RULE_SET_V2 ML; system falls back gracefully when confidence degrades',
        ],
        failureFix:
            'External service timeouts caused silent task loss: tasks were dispatched to Celery after the API committed to Postgres, so a crash mid-flight meant the application was persisted but never processed. Fix: transactional outbox; task intent is committed atomically with the application row, and a Redis-backed circuit breaker with half-open probe lock gates retries without cascading failures.',
        differentiators: [
            'Immutable Audit Trail: PostgreSQL triggers block UPDATE/DELETE on audit logs at the DB level; compliance evidence cannot be tampered with even by application code',
            'Calibrated Probabilities: Isotonic regression reduced Expected Calibration Error by 78% (0.016 → 0.0036), making predicted default probabilities actionable across the full risk spectrum',
            'SHAP + LLM Narratives: Every decision includes top-8 SHAP contributions and optional natural-language explanations via LLM integration, with policy RAG via ChromaDB for regulatory grounding',
            'Proxy Fairness Audit: SPD and EOD measured across zip_code_prefix and employment_length_band groups at inference time alongside live drift detection',
        ],
        tech: 'Python · FastAPI · Celery · PostgreSQL · Redis · XGBoost · SHAP · Isotonic Calibration · MLflow · ONNX · Evidently · Docker · Prometheus',
        results: [
            '0.9757 AUC-ROC and 0.0036 ECE on 49,230 held-out 2018 loans; 78% calibration improvement over uncalibrated model',
            '+$68.3M simulated profit delta vs. heuristic baseline: ML reduced default rate from 15.1% to 2.3% while simultaneously increasing approval rate by 0.6pp',
            '437+ zero-skip unit, integration, and chaos tests; full ML evaluation pipeline runnable end-to-end from raw Lending Club CSV',
        ],
        github: 'https://github.com/purvanshh/AuditLend-Intelligence-Core--ALICe-',
        limitations: [
            'Trained on Lending Club (2007–2018 US marketplace loans); performance on contemporary or non-US credit populations is unvalidated',
            'Mock external bureau, banking, and GST verification; real provider integration with variable latency and partial-data responses is untested',
            'XGB_V1 is a single model; ensemble approaches or conformal prediction intervals would improve uncertainty quantification for edge-case applicants',
            'SHAP explanations are post-hoc and model-specific; full regulatory alignment requires a formal compliance audit beyond proxy fairness checks',
        ],
        futureImprovements: [
            'Train and evaluate on contemporary lending datasets with geographic and demographic diversity beyond US marketplace loans',
            'Integrate live bureau, banking, and GST API providers with circuit breaker and retry orchestration replacing deterministic mocks',
            'Explore LightGBM or NGBoost ensembles with conformal prediction intervals for calibrated uncertainty on tail-risk applicants',
            'Implement automated regulatory compliance reporting aligned to local credit bureau standards with evidence archiving',
        ],
    },
    {
        name: 'PayShield',
        problem:
            'Indian e-commerce return rates hit 18–32% in fashion and up to 12% in electronics, yet most orders ship blind. Merchants lose ₹50L+/month to returns with no pre-dispatch signal. A scorer must catch high-risk orders at high precision without blocking legitimate purchases, and the benchmark that proves it cannot be circular.',
        approach: [
            'Scores every order before it ships: Razorpay order.paid webhook → POST /v1/return/score → feature engine + 8 config-driven rules over Redis user/merchant profiles → XGBoost primary + hand-weighted fallback → LOW / MEDIUM / HIGH tier',
            '7 engineered features: user_return_rate_30d/90d (dominant signal), txn_amount_risk (log-normalised AOV), txn_category_return_baseline (Redis zset), user_cod_refusal_rate, user_return_velocity_7d (burst signal), user_serial_returner_flag (>50% lifetime rate ≥3 orders)',
            'Evaluated across three Progressive Merchant Maturity scenarios: Stage 1 Basic (7 features, hidden DGP noise, PR-AUC 0.7991), Stage 2 Enriched (9 features, PR-AUC 0.8834), Stage 3 Premium (mature instrumentation, PR-AUC 0.9497); identical model architecture, only data source changes',
            'Tiered cost gate; LOW → ship, MEDIUM → FLAG_FOR_REVIEW (₹200 cost), HIGH → REQUIRE_PREPAID; with config-driven per-vertical thresholds; gate sweep confirms 0.50 maximises net savings at ₹17.4L/month for fashion',
        ],
        failureFix:
            'PSI drift report read 43.4; a false alarm masking real drift. Root cause: 10 fixed bins on 14 discrete samples, zero-mass bins causing division by ~zero, density=True double normalization. Fix: shared quantile edges, adaptive bin count (max(3, n//5)), Laplace smoothing; real drift case now reads a credible 3.86, generalised to all feature-bucket comparisons.',
        differentiators: [
            'Non-circular evaluation: trained on a synthetic DGP with hidden confounders (product rating, delivery speed, packaging, weather, customer mood) the model never observes; Stage 1 PR-AUC 0.7991 beats the best naive baseline by +0.10, so the gap is not an artefact of the labels',
            'Three-scenario progressive maturity: Stage 1 is the conservative floor (₹17.4L/month, fashion); Stage 3 premium reaches PR-AUC 0.9497 / ₹53.5L/month (electronics); identical architecture, documented DGP per stage',
            'Return risk as a cost decision: wrong review flag costs ₹200, wrong block costs ₹3,180 (~16×); gate optimizes precision where it is cheapest; 0.50 gate saves ₹17.4L/month at precision 0.644, recall 0.812',
            'Ablation proves every feature earns its place; removing both return-rate features together costs −9.9% PR-AUC, the largest block; individual drops are small because the two features share signal',
        ],
        tech: 'Python · FastAPI · XGBoost · Redis · Razorpay (order.paid webhooks) · Docker · YAML config rules · PSI drift monitoring · React dashboard',
        results: [
            'Stage 1 XGBoost PR-AUC 0.7991 / ROC-AUC 0.8431 on 2,000-order hold-out; +0.010 over hand-weighted fallback, +0.10 over best naive baseline',
            '₹17.4L/month saved at 0.50 review gate on 10k-order fashion merchant (₹2.5k AOV, 18% return rate); Stage 3 electronics reaches ₹53.5L/month',
            'Confusion matrix Stage 1 (gate 0.50): TN=853, FP=355, FN=149, TP=643; precision 0.644, recall 0.812, F1 0.718',
            'HalvingGridSearchCV tuned champion: max_depth=4, n_estimators=300, lr=0.05, spw=1.5 → PR-AUC 0.8089 / ROC-AUC 0.8477 on same hold-out',
        ],
        github: 'https://github.com/purvanshh/PayShield',
        limitations: [
            'Synthetic data: labels come from a generator calibrated to published Indian e-commerce distributions with hidden confounders; real merchant data not yet validated',
            'No live pilot yet: the 0.50 gate and base-rate calibration are projections pending an A/B test with a live Razorpay merchant',
            'device_fingerprint_match is a neutral 0.5 at inference; return-risk module keeps no device store, so the model leans on the other six features at scoring time',
            'Enriched feature pipeline (feature_engine.py + Redis profiles) exists in codebase but XGBoost has not yet been recalibrated to its distributions; highest-priority next step',
        ],
        futureImprovements: [
            'Phase-2 pilot: 1,000 real orders to validate 18% return rate and feature importances, calibrate cost model, then A/B the 0.50 gate on live orders',
            'Retrain XGBoost on the enriched feature pipeline to close the calibration gap documented in docs/CALIBRATION_GAP.md',
            'Tune vertical-specific gates (fashion-high 0.50, low-return verticals 0.60–0.70) using the existing config system once merchant data is available',
        ],
    },
];

// "Telemetry Integrity Scoring: Detects gaps..." becomes a bold lead-in instead of a Title Case label.
const Item = ({ text }) => {
    const m = text.match(/^([A-Z][^:]{2,48}): (.+)$/s);
    if (!m) return <li>{text}</li>;
    // Sentence case the label, but leave acronyms and names like SHAP or LLM alone.
    const label = m[1]
        .split(' ')
        .map((w, i) => w.split('-').map((part, j) => ((i > 0 || j > 0) && /^[A-Z][a-z]+$/.test(part) ? part.toLowerCase() : part)).join('-'))
        .join(' ');
    return (
        <li>
            <strong>{label}.</strong> {m[2]}
        </li>
    );
};

const Block = ({ title, items, wide }) => (
    <div className={`project-section ${wide ? 'project-section--wide' : ''}`}>
        <h4 className="project-section-title">{title}</h4>
        <ul className="project-section-list">
            {items.map((item) => (
                <Item key={item} text={item} />
            ))}
        </ul>
    </div>
);

const ProjectCard = ({ project }) => {
    const [expanded, setExpanded] = useState(false);
    const bodyId = `project-${project.name.replace(/\W+/g, '-').toLowerCase()}`;

    return (
        <article className={`project ${expanded ? 'expanded' : ''}`}>
            <div className="project-head">
                <h3 className="project-name">
                    {project.name}
                    {project.status && <span className="project-status">{project.status}</span>}
                </h3>
                <p className="project-problem">{project.problem}</p>
                <p className="project-tech">{project.tech}</p>
                <div className="project-actions">
                    <button
                        className="btn btn-small"
                        onClick={() => setExpanded(!expanded)}
                        aria-expanded={expanded}
                        aria-controls={bodyId}
                    >
                        {expanded ? 'Hide the details' : 'Read the details'}
                        <ChevronDown size={16} className={`chevron ${expanded ? 'rotated' : ''}`} aria-hidden="true" />
                    </button>
                    {project.github && (
                        <a
                            href={project.github}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-link"
                        >
                            <Github size={15} aria-hidden="true" />
                            Code on GitHub
                        </a>
                    )}
                    {project.film && (
                        <a href={`#demos/${project.film}`} className="text-link">
                            <PlayCircle size={15} aria-hidden="true" />
                            Watch the demo
                        </a>
                    )}
                    {project.demo && (
                        <a
                            href={project.demo}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-link"
                        >
                            <PlayCircle size={15} aria-hidden="true" />
                            Watch the demo
                        </a>
                    )}
                    {project.liveUrl && (
                        <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-link"
                        >
                            <ExternalLink size={15} aria-hidden="true" />
                            Live demo
                        </a>
                    )}
                </div>
            </div>

            {expanded && (
                <div className="project-body" id={bodyId}>
                    <Block title="How it works" items={project.approach} wide />
                    <div className="project-section project-section--wide project-section--fix">
                        <h4 className="project-section-title">What broke, and the fix</h4>
                        <p>{project.failureFix}</p>
                    </div>
                    <Block title="Results" items={project.results} />
                    <Block title="What's different" items={project.differentiators} />
                    {project.limitations && <Block title="Known limits" items={project.limitations} />}
                    {project.futureImprovements && <Block title="Next" items={project.futureImprovements} />}
                </div>
            )}
        </article>
    );
};

const Projects = () => {
    return (
        <section className="panel panel--page" id="projects">
            <h2 className="panel-heading">Projects</h2>
            <div className="panel-content">
                <p className="page-intro">
                    Nine systems, each with its numbers, the bug that taught me the most, and what it still
                    can't do.
                </p>
                <div className="project-list">
                    {projects.map((project) => (
                        <ProjectCard key={project.name} project={project} />
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Projects;

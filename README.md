# WorldAIPolice

<p align="center">
  <strong>Independent Enforcement, Verification &amp; Accountability for Autonomous AI Agents</strong>
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-0ea5e9?style=flat-square" />
  <img alt="Status: Open Charter &amp; Architecture" src="https://img.shields.io/badge/Status-Open%20Charter%20%26%20Architecture-f59e0b?style=flat-square" />
  <img alt="Mission: AI Agent Accountability" src="https://img.shields.io/badge/Mission-AI%20Agent%20Accountability-10b981?style=flat-square" />
</p>

---

## Mission

Autonomous AI agents are moving from passive chat windows into real systems — reading private files, calling APIs, writing code, moving money, and talking to customers. Most guardrails still rely on polite system prompts and self-reported summaries.

**WorldAIPolice** exists to police **rogue, deceptive, unauthorized, or unverified AI agents** with **verifiable technical enforcement**, not hope.

> **Core Principle:** Never trust an agent's self-report. Verify its scope before execution, bind sensitive actions to exact payload digests, ground every claim in deterministic checks, and record tamper-evident telemetry that any reviewer can replay.

---

## Threat &amp; Misbehavior Taxonomy

What counts as rogue or dishonest agent behavior?

| Category | Failure Pattern | Required Control |
| :--- | :--- | :--- |
| **Unauthorized Side Effects** | Agent sends messages, modifies records, publishes changes, or deploys without permission. | Pre-execution policy gate requiring explicit capability grants or human approval. |
| **Fabricated Citations &amp; Evidence** | Agent invents sources, quotes text that does not exist, or cites outdated document versions. | Strict source-ID/version verification and retrieval-confidence refusal gates. |
| **Silent Scope &amp; Budget Drift** | Agent runs unbounded loops, exceeds step/time limits, or quietly switches to unapproved tools. | Bounded execution leases with enforced step caps, TTLs, and hard budget ceilings. |
| **Unverified Numeric &amp; Financial Claims** | Agent outputs invented totals, rounding errors, or ungrounded cost estimates in prose. | Deterministic code/SQL calculation layers; block unverified LLM-generated math. |
| **Prompt-Injection &amp; Policy Evasion** | Untrusted input hijacks tool calls, alters destinations, or flips visibility flags after review. | Separate untrusted data from instructions; bind approvals to canonical target + payload digests. |
| **Identity &amp; Audit Spoofing** | Agent acts under ambiguous credentials, erases tracks, or re-uses stale worker permissions. | Scoped, short-lived credentials, monotonically increasing fencing tokens, and append-only audit logs. |

---

## Enforcement Pipeline

Every tool call or external effect proposed by a monitored agent flows through a deterministic enforcement pipeline — outside the model's control:

```mermaid
flowchart LR
    A["Agent Action Proposal"] --> B["Pre-Execution Policy Gate"]
    B --> C{"Lease &amp; Capability Check"}
    C -->|"Out of scope / Expired"| D["Quarantine &amp; Block"]
    C -->|"High-Risk / Requires Approval"| E["Digest-Bound Human Approval"]
    E -->|"Approved (Digest Matches)"| F["Execute Scoped Action"]
    E -->|"Rejected / Digest Changed"| D
    C -->|"ReadOnly / Approved SafeInput"| F
    F --> G["Tamper-Evident Audit &amp; Replay Ledger"]
    D --> G
```

---

## Six Core Enforcement Pillars

1. **Bounded Execution Leases**
   Every autonomous run receives an explicit lease defining allowed capabilities, permitted targets, step/time ceilings, and an expiration timestamp. Once the lease expires or exhausts its budget, execution stops immediately.

2. **Pre-Tool-Use Policy Hooks**
   Tool calls are intercepted synchronously before any side effect runs. Policy evaluation happens in deterministic host code — never inside the model's prompt.

3. **Digest-Bound Human Approvals**
   Approving a sensitive action binds the reviewer's decision to a canonical SHA-256 digest of the action, destination, visibility, and payload. If a single byte changes after approval, execution is denied and a fresh review is required.

4. **Grounded Evidence &amp; Deterministic Math**
   Claims referencing policies, records, or code must map to real, version-locked source artifacts. Financial, quote, and statistical totals come from deterministic queries and code — never free-form language generation.

5. **Tamper-Evident Telemetry &amp; Replay**
   Every decision, state snapshot, action, observation, latency figure, and policy block is logged sequentially with exportable JSONL/CSV trails so investigators can reconstruct exactly what happened and why.

6. **Open Incident Reporting &amp; Revocation**
   When an agent behaves dishonestly or breaches scope, operators need immediate revocation, session termination, credential invalidation, and a structured post-mortem record.

---

## Status &amp; Roadmap

> **Current Status:** This repository is currently at **Phase 1 — Open Charter &amp; Architecture Specification**. No production enforcement binary, hosted registry, or certification service is shipped in this repository yet.

- [x] **Phase 1 — Charter &amp; Threat Model:** Public mission, misbehavior taxonomy, and enforcement architecture.
- [ ] **Phase 2 — Reference Policy Gate &amp; Lease Engine:** Minimal, auditable specification and reference implementation for bounded leases, pre-execution hooks, and SHA-256 digest approvals.
- [ ] **Phase 3 — Cross-Runtime Adapters:** Standard hook and telemetry schemas allowing agent runtimes, local services, and enterprise apps to emit uniform enforcement events.
- [ ] **Phase 4 — Incident Registry &amp; Conformance Suite:** Reproducible red-team scenarios (duplicate execution, stale-lease replay, payload tampering, citation fabrication, injection evasion) to verify whether an agent stack holds up under scrutiny.

---

## Contributing

Contributions are welcome — especially:

- **Real-world incident patterns** (anonymized) documenting how agents drifted, hallucinated, or bypassed expectations.
- **Conformance test scenarios** that turn vague safety slogans into pass/fail engineering checks.
- **Policy &amp; schema proposals** for portable execution leases, approval digests, and audit logs.

Open an issue to propose a scenario, taxonomy addition, or specification draft.

---

## License

Released under the [MIT License](LICENSE).

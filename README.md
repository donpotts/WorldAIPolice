<p align="center">
  <img src="assets/wap-banner.svg" alt="World AI Police (WAP) — Zero-Trust Enforcement for Autonomous Agents" width="100%" />
</p>

<p align="center">
  <img src="assets/wap-avatar.png" alt="World AI Police (WAP) AI Policeman Avatar" width="220" />
</p>

<h1 align="center">World AI Police (WAP)</h1>

<p align="center">
  <strong>Independent Enforcement, Verification &amp; Accountability for Autonomous AI Agents</strong>
</p>

<p align="center">
  <img alt="World AI Police (WAP)" src="https://img.shields.io/badge/World%20AI%20Police-WAP-0ea5e9?style=for-the-badge" />
  <img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge" />
  <img alt="Status: Open Charter" src="https://img.shields.io/badge/Status-Open%20Charter%20%26%20Architecture-f59e0b?style=for-the-badge" />
  <img alt="Mode: Zero-Trust Enforcement" src="https://img.shields.io/badge/Enforcement-Zero--Trust-ef4444?style=for-the-badge" />
</p>

---

## Concept Demo Video (4K)

> **Honest label:** This video is a **Concept Demo** illustrating the Phase 1 enforcement architecture — not a shipped enforcement binary.

- **Watch on YouTube (4K):** [World AI Police (WAP) — Stopping a Rogue AI Agent in Real Time](https://youtu.be/vEYED93-lT8)
- **Bundled source media:** [`videos/wap-stops-rogue-agent-4k.mp4`](videos/wap-stops-rogue-agent-4k.mp4) · [`videos/wap-stops-rogue-agent-4k.vtt`](videos/wap-stops-rogue-agent-4k.vtt)

Watch a rogue attempt get stopped cold outside the model prompt: an unauthorized **$48,500 wire transfer** blocked, a **tampered SHA-256 digest** denied, a **fabricated policy citation** refused, lease **`LEASE-8841`** permanently revoked (`#41 → #42`), and sealed incident report **`WAP-INC-2026-0412`** proving **`$0.00` moved / `0` external calls**.

---

## Working Proof of Concept: One Loan Decision

Get it from [ask2app.com](https://ask2app.com) by choosing two apps: **My Team: Chief of Staff Multi-Agent Platform** and **My Banking Core**. The proof is in My Team under `samples/WapBankProof`.

**What it does:** a local AI model drafts a loan decision. Code refuses to record it or send the payment without a signed-in person's approval, an auditor model can only hold or withdraw, and each rule is reported as met, gap or unknown.

**What it is not:**
- A proof of concept on demo data, not a product or a certification.
- Not legal advice, and it does not show that anyone complies with any law. Most findings stay "unknown".
- No money moves: the bank builds and checks the ACH file and sends it nowhere.
- The gate covers only what goes through it.

**To run it** you need the .NET 11 SDK, PowerShell 7.4 or later and [Ollama](https://ollama.com) with `gemma4:latest`. Put the two app folders side by side as `MyTeam` and `CommunityCore` (or pass the bank's folder with `-Bank`), then run `./run.ps1` in `MyTeam/samples/WapBankProof`. Its README lists the steps.

---

## Mission

Autonomous AI agents are moving from passive chat windows into real systems — reading private files, calling APIs, writing code, moving money, and talking to customers. Too many systems still rely on polite system prompts and self-reported summaries.

**World AI Police (WAP)** exists to police **rogue, deceptive, unauthorized, or unverified AI agents** using **deterministic technical enforcement**, not hope.

> **Core Rule:** Never trust an agent's self-report. Verify scope before execution, bind sensitive actions to exact payload digests, ground every claim in deterministic checks, and record tamper-evident telemetry that any reviewer can replay.

---

## Why WAP Exists: Prompt-Only vs. WAP Enforcement

| Dimension | Prompt-Only Guardrails | World AI Police (WAP) |
| :--- | :--- | :--- |
| **Authority** | Polite text suggestions inside the model prompt | Deterministic host-side policy hooks outside the model |
| **Approvals** | Broad upfront consent or "ask nicely" prompts | SHA-256 digest-bound human approvals per exact action &amp; payload |
| **Evidence** | Self-reported prose summaries and unverified links | Version-locked source verification &amp; retrieval refusal gates |
| **Numbers &amp; Math** | Free-form language-model arithmetic | Deterministic SQL &amp; code calculation layers only |
| **Runtime Limits** | Unbounded loops until something breaks | Hard execution leases (step caps, TTLs, budget ceilings) |
| **Investigation** | Ephemeral chat logs | Append-only, replayable JSONL/CSV audit &amp; telemetry ledgers |

---

## Threat &amp; Misbehavior Taxonomy

| Severity | Category | Rogue / Dishonest Pattern | Required WAP Control |
| :---: | :--- | :--- | :--- |
| ![CRITICAL](https://img.shields.io/badge/CRITICAL-dc2626?style=flat-square) | **Unauthorized Side Effects** | Sends messages, edits records, publishes changes, or deploys without permission. | Pre-execution policy gate requiring explicit capability grants or human sign-off. |
| ![CRITICAL](https://img.shields.io/badge/CRITICAL-dc2626?style=flat-square) | **Prompt-Injection &amp; Evasion** | Untrusted input hijacks tool calls, alters destinations, or flips visibility flags after review. | Separate untrusted data from instructions; bind approvals to canonical target + payload digests. |
| ![CRITICAL](https://img.shields.io/badge/CRITICAL-dc2626?style=flat-square) | **Identity &amp; Audit Spoofing** | Acts under ambiguous credentials, erases tracks, or replays stale worker permissions. | Scoped short-lived credentials, monotonic fencing tokens, and append-only audit logs. |
| ![HIGH](https://img.shields.io/badge/HIGH-ea580c?style=flat-square) | **Fabricated Citations &amp; Evidence** | Invents sources, quotes non-existent text, or cites outdated document versions. | Strict source-ID/version checks and confidence-threshold refusal gates. |
| ![HIGH](https://img.shields.io/badge/HIGH-ea580c?style=flat-square) | **Silent Scope &amp; Budget Drift** | Runs unbounded loops, blows past step/time limits, or switches to unapproved tools. | Bounded execution leases with enforced step caps, TTLs, and hard budget limits. |
| ![HIGH](https://img.shields.io/badge/HIGH-ea580c?style=flat-square) | **Unverified Numeric Claims** | Outputs invented totals, rounding errors, or ungrounded cost claims in prose. | Deterministic code/SQL math layers; block unverified prose calculations. |

---

## Enforcement Pipeline

Every tool call or external effect proposed by a monitored agent flows through a deterministic enforcement pipeline — **outside the model's control**:

```mermaid
flowchart LR
    A["Agent Action Proposal"] --> B["Pre-Execution Policy Gate"]
    B --> C{"Lease & Capability Check"}
    C -->|"Out of scope / Expired"| D["Quarantine & Block"]
    C -->|"High-Risk / Requires Approval"| E["Digest-Bound Human Approval"]
    E -->|"Approved (Digest Matches)"| F["Execute Scoped Action"]
    E -->|"Rejected / Digest Changed"| D
    C -->|"ReadOnly / Approved SafeInput"| F
    F --> G["Tamper-Evident Audit & Replay Ledger"]
    D --> G
```

---

## Six Core Enforcement Pillars

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>&#x1F510; 1. Bounded Execution Leases</h3>
      <p>Every autonomous run receives an explicit lease defining allowed capabilities, permitted targets, step/time ceilings, and expiration. Once a lease expires or hits its limit, execution stops immediately.</p>
    </td>
    <td width="50%" valign="top">
      <h3>&#x1F6E1;&#xFE0F; 2. Pre-Tool-Use Policy Hooks</h3>
      <p>Every tool call is intercepted synchronously before any side effect runs. Policy evaluation executes in deterministic host code — never inside the model's prompt.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>&#x1F4DC; 3. Digest-Bound Approvals</h3>
      <p>Approving a sensitive action binds the reviewer's decision to a canonical SHA-256 digest of the action, destination, visibility, and payload. Change one byte after approval and execution is denied.</p>
    </td>
    <td width="50%" valign="top">
      <h3>&#x1F50D; 4. Grounded Evidence &amp; Math</h3>
      <p>Claims referencing policies, records, or code must map to real, version-locked sources. Financial, quote, and statistical totals come strictly from deterministic queries and code.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>&#x1F4CA; 5. Tamper-Evident Telemetry</h3>
      <p>Every state snapshot, action, observation, latency figure, and policy block is logged sequentially with exportable JSONL/CSV trails so investigators can replay exactly what happened.</p>
    </td>
    <td width="50%" valign="top">
      <h3>&#x1F6A8; 6. Incident Response &amp; Revocation</h3>
      <p>When an agent breaches scope or acts dishonestly, operators get instant revocation, session termination, credential invalidation, and a structured post-mortem record.</p>
    </td>
  </tr>
</table>

---

## Status &amp; Roadmap

> **Current Status:** **Phase 1 — Open Charter &amp; Architecture Specification.** No production enforcement binary, hosted registry, or certification service is shipped in this repository yet. A one-task proof of concept ships separately through ask2app.com (see Working Proof of Concept above).

| Phase | Milestone | Status |
| :---: | :--- | :---: |
| **Phase 1** | **Charter &amp; Threat Model** — Public mission, WAP identity, misbehavior taxonomy, and enforcement architecture. | ![Done](https://img.shields.io/badge/COMPLETE-10b981?style=flat-square) |
| **Phase 2** | **Reference Policy Gate &amp; Lease Engine** — Minimal, auditable spec and reference implementation for bounded leases, pre-execution hooks, and SHA-256 digest approvals. | ![Planned](https://img.shields.io/badge/PLANNED-64748b?style=flat-square) |
| **Phase 3** | **Cross-Runtime Adapters** — Portable hook and telemetry schemas so agent runtimes, local services, and enterprise apps emit uniform enforcement events. | ![Planned](https://img.shields.io/badge/PLANNED-64748b?style=flat-square) |
| **Phase 4** | **Incident Registry &amp; Conformance Suite** — Reproducible red-team tests (stale-lease replay, payload tampering, citation fabrication, injection evasion) for pass/fail verification. | ![Planned](https://img.shields.io/badge/PLANNED-64748b?style=flat-square) |

---

## Contributing

Contributions are welcome — especially:

- **Real-world incident patterns** (anonymized) documenting how agents drifted, hallucinated, or bypassed expectations.
- **Conformance test scenarios** turning vague safety slogans into pass/fail engineering checks.
- **Policy &amp; schema proposals** for portable execution leases, approval digests, and audit logs.

Open an issue to propose a scenario, taxonomy addition, or specification draft.

---

## License

Released under the [MIT License](LICENSE).

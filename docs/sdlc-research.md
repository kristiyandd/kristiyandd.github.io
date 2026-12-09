# Classic SDLC in 2026: research notes

Ground for the planned AI Lab pages on how software gets built, before and after coding agents. This file is the classic baseline: standards, secure-development frameworks and delivery metrics, then a phase-by-phase table of what changes when agents write the code. The agentic side (ADLC, harnesses, evidence) is in `adlc-research.md`. Not published.

Every source below was opened and read on 2026-12-09, and every quote is **as of 2026-12-09**. Primary sources only: standards bodies, NIST, OWASP, CISA, OpenSSF/SLSA, DORA/Google, and vendor docs. Where a page could not be opened, the note says so. Each topic was searched at least twice with different wording.

# Summary

- The life-cycle standard has a new edition: **ISO/IEC/IEEE 12207:2026**, published 2026-04-15. It supersedes the 2017 edition.
- Secure development is anchored in **NIST SSDF**:
  - SP 800-218 v1.1 is final.
  - **SSDF v1.2** (SP 800-218 Rev. 1) has been an *initial public draft* since 2025-12-17. No final version was found.
  - The generative-AI profile **SP 800-218A** has been final since July 2024.
- **OWASP SAMM v2.x (latest 2.2.0)** (5 business functions, 15 practices) is the maturity model. **CISA Secure by Design** has three principles. **SLSA v1.2** (Nov 2025) added a **Source track** that covers how source code is authored and reviewed. That is the part of the supply chain that coding agents now touch.
- DORA now uses **five** delivery metrics. The fifth is **deployment rework rate**, introduced with the 2024 report. DORA's 2025 year in review says: "We have also officially evolved the four software delivery performance metrics into five metrics."
- When agents write the code, the SDLC phases stay the same. What moves is the bottleneck: from writing code to specifying, reviewing and verifying it. The controls that keep quality are mostly old ones (small batches, version control, review, CI gates, provenance), now applied to a much larger volume of code. The table at the end maps each phase.

## 0.1 · Life-cycle standard: ISO/IEC/IEEE 12207

- **Current edition:** "ISO/IEC/IEEE International Standard - Systems and software engineering -- Software life cycle processes", designation IEEE/ISO/IEC 12207-2026, status **Active**, board approval 2026-02-12, **published 2026-04-15**, and it supersedes IEEE 12207-2017 https://standards.ieee.org/standard/12207-2026.html
- **Scope:** "This document establishes a common process framework for describing the full life cycle of software systems" (same URL).
- **Not confirmed:** the iso.org page (https://www.iso.org/standard/90219.html) returned HTTP 403, so the ISO-side edition number came only from search snippets ("Edition 2, 2026-04"). The process groups of the 2026 text were not read; the full standard is paywalled. Earlier editions group the processes as agreement, organizational project-enabling, technical management and technical processes. That is memory and was **not re-verified** for 2026.
- **Teaching point:** 12207 defines *processes*, not a waterfall sequence. A page should not present it as "the waterfall standard". Waterfall, iterative, agile and DevOps are life-cycle *models* that can be built from the same processes.

## 0.2 · Secure SDLC: NIST SSDF (SP 800-218) and the AI profile (SP 800-218A)

- **SSDF v1.2 draft:** "Secure Software Development Framework (SSDF) Version 1.2: Recommendations for Mitigating the Risk of Software Vulnerabilities".
  - Date Published "December 17, 2025". Status "Initial Public Draft". Comment deadline "January 30, 2026", now closed.
  - Source: https://csrc.nist.gov/pubs/sp/800/218/r1/ipd
  - The page does not list the changes from v1.1. A NIST slide deck from May 2026 was found in search, but it was not opened, so its content (a reported focus on AI-generated code) is **unverified**.
- **SP 800-218A:** "Secure Software Development Practices for Generative AI and Dual-Use Foundation Models: An SSDF Community Profile".
  - Final on 07/26/24.
  - Audience: it is "intended to be useful to the producers of AI models, the producers of AI systems that use those models", and to acquirers.
  - It augments SSDF 1.1 by "adding practices, tasks, recommendations, considerations, notes, and informative references".
  - Source: https://csrc.nist.gov/pubs/sp/800/218/a/final
- **Pitfall for the page:** 800-218A is about developing **AI models and AI systems**. It is *not* guidance for using coding agents to write ordinary software. Citing it as "NIST's rules for AI-written code" would be wrong.
- **The status line a page can use:** "SSDF 1.1 is final; 1.2 is a draft (Dec 2025); the generative-AI profile 800-218A is final (Jul 2024)."

## 0.3 · OWASP SAMM

- SAMM "defines five business functions and fifteen security practices" https://owaspsamm.org/model/
  - Governance: Strategy & Metrics, Policy & Compliance, Education & Guidance.
  - Design: Threat Assessment, Security Requirements, Secure Architecture.
  - Implementation: Secure Build, Secure Deployment, Defect Management.
  - Verification: Architecture Assessment, Requirements-driven Testing, Security Testing.
  - Operations: Incident Management, Environment Management, Operational Management.
- **Version:** SAMM v2.x, latest 2.2.0. The OWASP project page lists "Latest Version 2.2.0" with no release date https://owasp.org/www-project-samm/ The model page still describes v2 ("Version 2.0 builds on that foundation").

## 0.4 · CISA Secure by Design

- **Three principles:** "Take Ownership of Customer Security Outcomes", "Embrace Radical Transparency and Accountability", "Lead From the Top". First published April 2023, revised October 25, 2023 https://www.cisa.gov/resources-tools/resources/secure-by-design
- **Pledge:** "over 200 software manufacturers" https://www.cisa.gov/securebydesign
- **AI link:** the hub links "Joint Guidance on Deploying AI Systems Securely" and the UK NCSC "Guidelines for secure AI system development". Neither is specific to coding agents.

## 0.5 · SLSA (supply-chain integrity)

- **SLSA v1.2:** announced "24 Nov 2025" and backwards compatible with v1.1. It introduces the Source Track: "The Source Track covers threats from the authoring and reviewing and management of source code." https://slsa.dev/blog/2025/11/announce-slsa-v1.2
- **Build track:** provenance about how an artifact was built. At Build L1 the build platform must "Automatically generate provenance describing how the artifact was built", and the producer must "Distribute provenance to consumers". Source: the "Build: Track Basics" page https://slsa.dev/spec/v1.2/build-track-basics
- **Why it matters for agents:** an agent is a new author of source code. A source-track control (who authored a change, who reviewed it, which branch protections applied) is exactly the evidence an organization needs to show for agent-written commits. This is an inference, not a SLSA statement.

## 0.6 · Measurement: the DORA metrics

- **Current set (five).** Source: https://dora.dev/guides/dora-metrics/ (last updated January 5, 2026).
  - Change lead time: "The amount of time it takes for a change to go from committed to version control to deployed in production."
  - Deployment frequency: "The number of deployments over a given period or the time between deployments."
  - Failed deployment recovery time: "The time it takes to recover from a deployment that fails and requires immediate intervention."
  - Change fail rate: "The ratio of deployments that require immediate intervention following a deployment."
  - Deployment rework rate: "The ratio of deployments that are unplanned but happen as a result of an incident in production."
- **Grouping:** "metrics that show the throughput of software changes, and metrics that show instability of software changes". Throughput covers lead time, deployment frequency and recovery time. Instability covers change fail rate and rework rate (same URL).
- **When the fifth metric arrived:** DORA's metrics history says "The most significant structural change to the metrics occurred in 2024": change failure rate had acted as a proxy for rework, so "they introduced a fifth metric: deployment rework rate", and it links the Accelerate State of DevOps 2024 report (January 2, 2026) https://dora.dev/insights/dora-metrics-history/ DORA's 2025 year in review adds: "We have also officially evolved the four software delivery performance metrics into five metrics." (January 7, 2026) https://dora.dev/insights/dora-2025-year-in-review/ The guide page also notes that MTTR was renamed "failed deployment recovery time".

## 0.7 · Mapping: SDLC phase → what changes with coding agents → the control that keeps quality

Sources for the "control" column are in `adlc-research.md` (section numbers in brackets) or in this file. "Change" is drawn from the cited sources. Where a cell is an inference, it says so.

| SDLC phase (12207 technical processes, simplified) | What changes when agents write the code | Control that keeps quality | Source |
|---|---|---|---|
| Requirements / stakeholder needs | A short prompt can be expanded into a whole spec by an agent. Wrong assumptions spread fast: "The AI will make reasonable assumptions, and some will be wrong" | Human-reviewed spec before build (Spec Kit / Kiro / SPEC.md interview); review the spec, keep it short | [2], GitHub blog 2025-09-02; Claude Code best practices |
| Architecture / design | Agents copy whatever pattern they see; drift accumulates across thousands of PRs | Architecture written in the repo (ADRs, ARCHITECTURE.md) *and* enforced mechanically (import-linter, dependency-cruiser, structural tests) | [11]; OpenAI harness engineering 2026-02-11 |
| Implementation | Volume rises; one team reports 3.5 PRs per engineer per day. Batch size grows | Small batches, frequent commits, rollback ("Working in small batches … especially powerful in an AI-assisted environment") | DORA AI Capabilities Model 2025-09-24 |
| Verification (testing) | Agents "mark a feature as complete without proper testing" | A check the agent can run (tests, typecheck, e2e) plus a harness-enforced gate (Stop hook, CI) | [3], [5] |
| Code review | The reviewer is now the bottleneck ("our bottleneck became human QA capacity"); AI reviewers appear | AI review as a first pass plus a required human approval; the requester cannot approve; separate the generator from the judge | [7], [8] |
| Security | 45% of tasks in Veracode's test set produced flawed code; agents can follow injected instructions | SAST/secret scanning/dependency checks on agent PRs (CodeQL etc.), firewall, sandbox, hidden-character filtering | [8], [9]; SSDF |
| Integration / build / release | Agent PRs trigger CI with repository secrets | Workflows held until a human approves; branch protection; signed provenance (SLSA build and source tracks) | [8]; 0.5 |
| Operation / maintenance | More change means more risk of instability: "AI improves throughput, but often at the cost of stability" | DORA instability metrics (change fail rate, rework rate) tracked for agent-authored changes | 0.6; DORA 2025 |
| Process governance | Permission to act autonomously becomes a configuration choice | Permission modes, deny rules, approval policies, managed settings; a clear AI stance | [6]; DORA capability 1 |

**Inference, flagged:** the table's thesis, that the controls are old and the volume is new, is our synthesis of DORA's "amplifier" finding, the vendor docs and the 12207 process view. No single source states it.

# Open / unverified (SDLC)

- The ISO-side record for 12207:2026 (iso.org returned 403). The IEEE record is confirmed.
- What changes in SSDF v1.2 compared with v1.1, and whether v1.2 has gone final since the closed comment period. Not found on 2026-12-09.
- Closed: rework rate came with the 2024 report (DORA metrics history), and SAMM's latest version is 2.2.0 (OWASP project page).

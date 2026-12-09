# LinkedIn post draft: building software with coding agents

Status: draft for the owner. Every number is checked against the source listed under the post
(details and quotes in docs/adlc-research.md and docs/sdlc-research.md, as of 2026-12-09).

---

Coding agents write most of my code now. Speed is not the hard part. Trust is.

The evidence is mixed. In METR's controlled study, experienced open-source developers took 19% longer
with early-2025 AI tools, while they believed AI had sped them up by 20%. METR now calls that out of date, and its 2026 follow-up
pointed toward speedups but could not give a trustworthy number: many developers would no longer work without AI. DORA's 2025 research finds AI raises
throughput, but often at the cost of stability when the foundations are not solid. And in Veracode's tests of more than 100 models on coding tasks
chosen for their security risk, 45% of the answers were insecure.

The clearest lesson comes from Anthropic itself. When it ported its Messages API to Rust with Claude
agents, the new code passed about 98% of its tests, yet only about a quarter of real production inputs
matched the old service. An audit found more than 100 weakened assertions. In their words:
"Verification, not generation, had become the bottleneck."

So I don't ask the agent to be careful. I make careless work fail.

1. Rules it cannot skip. An instruction file is followed most of the time. What must hold every time is
   a hook or a check: --no-verify and force pushes are refused before they run, and an oversized file
   fails the checks.
2. A sourced plan first. In my Python backend project, the agent can't edit product code until its plan
   names the rules it follows and cites a dated primary source for each fact it checked.
3. Architecture as a test. In the same project, 24 import contracts fail the commit when code imports
   across a boundary.
4. One command means done. On my site: lint, types, tests with coverage, build, and browser tests at
   three screen sizes.
5. A second reader. A fresh-context reviewer checks every new number and claim. In the backend, the
   commit is refused unless a review record names that exact staged change.
6. Evals for the LLM parts, compared with stored baselines in CI.
7. The human keeps the irreversible steps. The agent commits only when I ask, a migration that drops
   data blocks the commit, and paid model runs are capped in code and run by me.
   Approving every command is not where a human helps most: in Anthropic's own study of its auto-mode
   classifier (1,053 paid testers, one planted command each), people caught 13.6% and the classifier 89%. My checkpoints are
   the plan and the merge.

And one honest line: some of these gates have never fired yet. A gate that has not caught anything
is a promise, not evidence. I track which is which.

How do you keep agent-written code honest?

---

## Sources for the numbers

- METR, "Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity",
  2025-07-10: https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/ ; follow-up 2026-02-24
  (-18% [-38%, +9%] and -4% [-15%, +9%], METR calls the estimate unreliable): https://metr.org/blog/2026-02-24-uplift-update/
- DORA, 2025 year in review (2026-01-07): "AI improves throughput, but often at the cost of stability if your
  foundation isn't solid": https://dora.dev/insights/dora-2025-year-in-review/
- Veracode, 2025 GenAI Code Security Report (80 tasks chosen "with known potential for security vulnerabilities", 100+ models; 45% of test cases; Veracode sells security tooling):
  https://www.veracode.com/press-release/ai-generated-code-poses-major-security-risks-in-nearly-half-of-all-development-tasks-veracode-research-reveals/

- Anthropic, "Auto mode is now the default in Claude Code" (2026-08-07, updated 2026-10-22; 1,053 paid testers; 13.6% vs 89%):
  https://claude.com/blog/auto-mode-default-in-claude-code
- Anthropic, "Migrating our Messages API to Rust" (2026-11-25): "passed about 98% of its tests in April, yet only
  about a quarter of inputs matched on production traffic"; "more than 100 weakened assertions"; "Verification,
  not generation, had become the bottleneck": https://www.anthropic.com/research/migrating-api-to-rust

## Owner decisions before posting

- Decided 2026-12-09: the lesson names the Geo POI resolver and keeps the "gates have not proved" card.
- Posting on LinkedIn is the owner's step.

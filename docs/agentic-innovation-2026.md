# What is genuinely new in agentic AI and AI-assisted software engineering (mid-2025 to December 2026)

Question: what in AI-assisted software engineering and agentic AI is genuinely new between mid-2025 and December 2026, where is the field going, and what should an AI engineer who builds LLM products and uses Claude Code daily adopt? This note separates shipped, measured things from announcements. It does not repeat `adlc-research.md`; it links to its § numbers (harnesses §3, context files and Agent Skills §4, testing §5, permission modes §6, AI code review §7, CI gates §8, the 2025 productivity evidence §9, architecture §11). Not published.

Every source below was opened and read on 2026-12-09, and every quote is **as of 2026-12-09** unless marked "search snippet only" or "secondary". Sources are primary: vendor docs and engineering blogs, specs, papers, official benchmark and foundation pages, NVD and MSRC, EU institutions. Vendor numbers are labelled as vendor claims. Each topic was searched at least twice with different wording, including a search for counter-evidence. Model memory was used only as a lead.

Status tags: **[GA]** shipped and generally available · **[preview]** shipped as beta, preview or experimental · **[research]** paper, pilot or internal system · **[announced]** announcement or vendor claim without an independent check · **[retired]** shut down or replaced.

# Summary: top 10, ranked by strength of evidence

| # | Innovation | Status | Evidence | Strength |
|---|---|---|---|---|
| 1 | **Task length that frontier agents can finish doubles about every 3.6 months** (METR time horizons). Frontier models now sit near 40 h on METR's pooled suite, with very wide intervals. | [research] | Independent lab, published method, CI given (§1) | Strong |
| 2 | **AI finds and patches real vulnerabilities at competition and production scale**: DARPA AIxCC (54 of 63 synthetic bugs found, 43 patched, 18 real bugs), Big Sleep stopping an in-the-wild exploit, Copilot Autofix (460k alerts in 2025), OpenAI's Codex-assisted vulnerability response. | [GA] Autofix · [research] AIxCC, CodeMender | DARPA's own results plus vendor numbers (§7) | Strong |
| 3 | **Agent protocols became governed standards**: Agentic AI Foundation (305 members, 10 hosted projects), MCP revisions 2025-11-25 and 2026-07-28 (stateless, multi-round-trip requests) on a fixed March/September release cadence, A2A v1.0. | [GA] specs | Spec changelogs and foundation releases (§4) | Strong (as artefacts) |
| 4 | **Containment moved into the harness, with published error rates**: the sandbox gave "an 84% reduction in permission prompts", and the auto-mode classifier lets 17% of real overeager actions through. Anthropic's own red team says production monitors miss over 55% of attacks. | [GA] sandbox, auto mode · [research] Auto Mode ++ | Vendor measurements, including the vendor's own counter-evidence (§5) | Medium-strong |
| 5 | **Coding-agent attacks are now real and catalogued**: advisories and NVD-listed CVEs for Claude Code, Cursor, Gemini CLI and Copilot; a malicious MCP server (postmark-mcp); the Nx "s1ngularity" npm compromise; Cursor's October 2026 breach via credentials in agent traces; OWASP's Top 10 for Agentic Applications. | [GA] risk lists | GitHub advisories, NVD, MSRC, OWASP, incident report (§5) | Strong (that the risk is real) |
| 6 | **Background and cloud agents in isolated sandboxes or worktrees are standard**: Claude Code cloud sessions, Codex cloud (now scriptable with `codex exec --cloud`), Copilot cloud agent (which also runs Claude and Codex), Cursor 3. GitHub says agents drafted "more than 40%" of its pull requests by September 2026. Google retired Jules and Gemini CLI (for individual users) in favour of Antigravity. | [GA] cloud agents · [preview] agent view, third-party agents in Copilot | Product docs, GitHub's Octoverse (a floor); no productivity measurement (§2, §8) | Medium (shipped, not measured) |
| 7 | **Agent evals moved to pass^k, transcripts and deterministic checks**: in a 2026 study, an LLM judge was 98.2% self-consistent but agreed with native scoring only 56.2% of the time; it "passed 10 to 11" of 11 forbidden writes, and a stronger judge "still passed 6". A rule-based check caught all 11. | [research] | arXiv papers, Anthropic guidance (§6) | Medium |
| 8 | **Verification is the bottleneck, and tooling follows**: agentic property-based testing (56% of reports were valid bugs), vericoding (82% in Dafny against 27% in Lean), Anthropic's Rust port of the Messages API ("Verification, not generation, had become the bottleneck"), and Claude Ship (Code Review GA, approvals by a policy file in beta). | [research] · [GA] Code Review · [preview] PR Steward, Claude Approvals | Papers and vendor reports (§7) | Medium |
| 9 | **Multi-agent orchestration costs are now measured**: 3–10x the tokens of a single agent (Anthropic), from −70% to +80.8% performance depending on the task (Google/MIT), and a $20k, 16-agent compiler build. | [preview] agent teams · [research] | Vendor and paper measurements (§3) | Medium (benefit depends on the task) |
| 10 | **A new model generation with 1M-token context and multi-day agent claims** (Claude 5.5 family and Fable 5.2, GPT-6.2, Gemini 4, MAI-Code-2, open-weight DeepSeek V4). Benchmarks split into vendor-specific harnesses and subsets. | [GA] | Vendor pages; numbers not comparable across vendors (§1) | Weak-medium |

**Not an innovation, but the main conflict in the evidence:** productivity is still not measured well. METR could not produce a trustworthy 2026 estimate. Anthropic's 2026 RCT measured adoption, not output. DORA did not run its 2026 survey (secondary: LeadDev). Payroll data show 19% fewer 22–25-year-olds in AI-exposed jobs than expected, while software-developer job postings grow (§8).

## 1 · Frontier models for coding and the state of benchmarks

**Models (all [GA] unless marked)**
- **Anthropic** https://platform.claude.com/docs/en/about-claude/models/overview :
  - The current lineup is Fable 5.2, Opus 5.5, Sonnet 5.5 and Haiku 5.5. All have a "1M tokens" context window and "128K tokens" max output, with "Adaptive" thinking.
  - Fable 5.2 is "For demanding reasoning and long-horizon agentic work" ($8/$40 per MTok). Opus 5.5 is "For long-running agentic coding and knowledge work" ($4/$20).
  - Mythos 5.x is "limited availability" and goes only to organizations "verified through Anthropic's verification programs, such as the Cyber Verification Program".
- **Opus 5.5** (2026-09-22): Terminal-Bench 4.0 "66.4%" at xhigh. The announcement itself warns that "benchmark margins have become a less reliable guide to real-world differences". The long-run claims are customer anecdotes ("stayed on task for over 18 hours") https://www.anthropic.com/news/claude-opus-5-5
- **Fable 5.2** (2026-11-09):
  - FrontierCode 2.0 49.1% (Opus 5.5 45.5%) and FrontierSWE v2 69.9%.
  - Vendor claims: it "can run ambiguous engineering work for days" and can "coordinate hundreds or even more than a thousand subagents".
  - Source: https://www.anthropic.com/claude/fable
- **OpenAI GPT-6.2 Astra and Sol** (API IDs `gpt-6.2-astra`, `gpt-6.2-sol`; the page is undated, and press dates it 2026-11-17):
  - Shipped in ChatGPT, Codex and the API.
  - It gives no SWE-bench Pro number. Sol "comes within 0.5 points of GPT‑6.2 Astra at about one-fifth the cost" on FrontierCode 2.0.
  - Both "meet the Critical threshold for cybersecurity under our Preparedness Framework".
  - Source: https://openai.com/index/introducing-gpt-6-2-astra-sol
- **Google Gemini 4 Neon** (2026-11-18): "Gemini 4 Neon is rolling out today in the Gemini API in Google AI Studio"; the page carries no GA or preview label. Terminal-Bench 4.1 "65.2%", FrontierCode 2.0 "46.2%" https://blog.google/intl/en-in/products/introducing-gemini-4-neon/ Gemini 4 Carbon appears on the Terminal-Bench board (below); its launch page was not opened.
- **Microsoft MAI-Code-2** (Ignite, 2026-11-17): MAI-Code-2 for demanding agentic coding and MAI-Code-2-Flash for everyday coding. "Both are generally available in GitHub, and Code-2-Flash is in private preview in Foundry." https://news.microsoft.com/events/ignite/2026/book-of-news/ No independent benchmark was found.
- **Open weights:** DeepSeek-V4-Pro is "1.6T parameters (49B activated)" under the MIT license. Self-reported SWE Pro is 55.4, against 58.6 for Kimi K2.6 and 58.4 for GLM-5.1 in the same table. Terminal Bench 2.0 is 67.9 https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro Other open-weight claims (Qwen 3.8, MiniMax M3, GLM 5.2) were seen in search snippets only.

**Benchmarks, as the owners publish them**
- **SWE-bench Verified** is no longer a frontier signal. OpenAI stopped reporting it (`adlc-research.md` §5), and the 2026 Claude, GPT and Gemini launch pages do not cite it.
- **SWE-bench Pro, public leaderboard (Scale):**
  - The benchmark has "1865 total tasks across 41 professional repositories".
  - Top scores with the mini-swe-agent harness: Muse Spark 1.1 61.50 ± 3.10, gpt-5.4 (xHigh) 59.10, Muse Spark 55.00, claude-opus-4-6 51.90, gemini-3.1-pro 46.10.
  - None of the 5.5 / 6.2 / Gemini 4 models are listed, and the page shows no update date.
  - Source: https://labs.scale.com/leaderboard/swe_bench_pro_public
- **SWE-bench Pro, vendor-run:** Anthropic reports Opus 5.5 at "92.8% of tasks solved" (medium) on "A 482-problem subset selected for compatibility with Anthropic's evaluation harness; scores are not comparable to the public leaderboard". Opus 5.5 was in fact scored on 478 of those problems: one needs a live website, and on three more the reference solution fails https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence
  - **The conflict:** about 60% on the owner's leaderboard against 90%+ on vendor subsets. Never compare the two.
- **SWE-bench Pro quality:** Epoch AI rates it "Flawed" and reports audits estimating that 30% or more of tasks are broken (search snippet only, https://epoch.ai/benchmarks/swe-bench-pro/review).
- **Terminal-Bench:**
  - The official board now lists only version 4.1 https://www.tbench.ai/leaderboard
  - Top entries (agent, model): GitHub Copilot, Copilot Fusion (max) 71.2% ± 2.9% (Nov 17, 2026); Claude Code, Opus 5.5 (max) 65.8% ± 3.1%; Claude Code, Fable 5.2 (max) 65.8% ± 2.8%; Antigravity CLI, Gemini 4 Carbon (high) 64.5% ± 3.2%; Claude Code, Sonnet 5.5 (max) 63.9% ± 3.0% (Sep 28, 2026); Codex, GPT-6.2 Astra (max) 62.1% ± 2.3%.
  - The rows are model plus agent pairs, so the harness is part of the score.
  - The 2.0 board's submissions were closed while a new process was developed (search snippet only).
- **METR time horizons** (2026-11-20) https://metr.org/blog/2026-11-20-q4-2026-capability-update/
  - "time horizons are doubling roughly every 3.61 months (95% CI 2.08-4.94), or 110 days". The earlier TH1.1 trend was 105 days.
  - On the verifiable subset of the new TH2 suite, the doubling time is "1.65 months (95% CI 0.79 to 3.99)", and frontier models reach "up to 27 hours".
  - Pooled 50% horizons: GPT-6 Astra 40 h (95% CI 13–2645 h) and Opus 5.5 39 h (12–1253 h).
  - Caveats: four TH2 task families carry an "especially speculative" human-time estimate, and for two of them (Train a Program, Minecraft Bot) METR writes "we consider these estimates quite speculative". The faster TH2 trend may come from lower task diversity rather than a real acceleration.
- **Verdict:** the capability trend is the best-measured fact in the field. Per-model leaderboard gaps are mostly inside the confidence intervals, and they depend on the harness and the task subset.

## 2 · Long-running and background agents

- **Claude Code cloud sessions [GA on paid plans]** https://code.claude.com/docs/en/claude-code-on-the-web
  - "A cloud session is a Claude Code session that runs on cloud infrastructure… The session keeps running after you close your laptop."
  - Each `--cloud` command "creates its own cloud session that runs independently", so several tasks can run in parallel.
  - `--teleport` pulls a session to the terminal, but the "handoff is one-way".
  - Auto-fix watches a PR's CI and review comments. The page warns that Claude "can reply on your behalf, which can trigger" comment-driven automation such as Atlantis.
  - Isolation: an "isolated, Anthropic-managed VM", with network "limited by default". "git credentials and signing keys stay outside the sandbox, and a proxy authenticates on the session's behalf."
- **Local parallel agents [GA / preview]:**
  - `claude --worktree <name>` gives each session its own checkout https://code.claude.com/docs/en/common-workflows
  - Agent view (`claude agents`, `claude --bg`) "is in research preview". Before a background session edits files, "Claude moves the session into an isolated git worktree under `.claude/worktrees/`". "Each session uses your subscription quota independently" https://code.claude.com/docs/en/agent-view
- **Codex cloud [GA]:** "Each task has its own workspace and can keep working while your computer is asleep". Public internet access is a per-environment setting, and "Saving an HTTP secret also allows access to its domains" https://learn.chatgpt.com/docs/cloud
  - Codex CLI 0.175.0 (2026-12-09): "Run Cloud tasks from scripts with `codex exec --cloud`". "Removed the legacy `codex cloud` and `codex apply` commands." 0.174.0 (2026-12-04): remote plugin installs "verify the digest and signature of signed archives before extracting files" https://learn.chatgpt.com/docs/changelog
- **GitHub:**
  - "Copilot cloud agent (formerly known as Copilot coding agent)" (changelog, 2026-04-01) https://github.blog/changelog/2026-03-31-research-plan-and-code-with-copilot-cloud-agent/
  - "Claude by Anthropic and OpenAI Codex are now available as coding agents for Copilot Pro+ and Copilot Enterprise customers" **[preview]**, at one premium request per session (2026-02-04) https://blog.github.com/changelog/2026-02-04-claude-and-codex-are-now-available-in-public-preview-on-github/ For the 59-minute session limit and the merge guardrails, see `adlc-research.md` §8.
  - Universe 2026 (2026-10-28): a Copilot app "designed from the ground up for agentic software delivery"; Copilot projects run agent work across repos in parallel sessions; Copilot Fusion picks models per task (its GA status is not stated on the page) https://blog.github.com/news-insights/company-news/github-universe-2026-evolving-every-layer-of-the-stack/
- **Microsoft Copilot SDK 2.0 [GA]** (Ignite, 2026-11-17): "Microsoft Copilot SDK 2.0 is now generally available", on a native Rust runtime, in six languages https://news.microsoft.com/events/ignite/2026/book-of-news/
- **Cursor 3** (2026-04-02): "a unified workspace for building software with agents"; "All local and cloud agents appear in the sidebar", and sessions move between cloud and local https://cursor.com/blog/cursor-3
- **Cognition Devin Desktop** (2026-06-02): "the next generation of Windsurf" https://cognition.com/blog/introducing-devin-desktop
- **AWS Kiro Crew** [announced] (2026-11-30): "an open source, persistent agentic workspace that continuously learns and improves based on how developers work"; the post gives no GA or preview label https://www.aboutamazon.com/news/aws/kiro-crew-shared-ai-agent-enterprise
- **Google consolidated on Antigravity [retired]:**
  - Jules: "After November 11, 2026, we will be turning Jules to read-only until the end of the year." "Jules will wind down on December 31, 2026." Its learnings feed "Google Antigravity" (2026-10-29) https://jules.google/docs/changelog/
  - Gemini CLI: "On June 18, 2026, Gemini CLI and Gemini Code Assist IDE extensions will stop serving requests for Google AI Pro and Ultra" users; Standard and Enterprise licences and paid API keys keep access (2026-05-19) https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/
- **Scheduled agents:** cloud scheduled tasks run "even when your computer is off" and trigger "on API calls or GitHub events" https://code.claude.com/docs/en/common-workflows
- **Multi-hour autonomy, claimed against measured:**
  - Claimed: "18 hours" (an Opus 5.5 customer), "for days" (Fable 5.2).
  - Measured: METR's 50% horizon of about 40 h, with CIs spanning orders of magnitude (§1).
  - No independent study measures whether background agents raise delivered output.
- **What is genuinely new:** the default unit of work is now an isolated, resumable, remotely steerable session, not a chat. Credential-proxying and network allowlists are built into the product. Products in this space are also retired fast (Jules, GA on 2025-08-06, winds down about 17 months later).

## 3 · Multi-agent orchestration

- **Shipped primitives:**
  - Subagents [GA] (`adlc-research.md` §3).
  - Agent teams [preview]: "experimental and disabled by default". "One session acts as the team lead… Teammates work independently, each in its own context window, and communicate directly with each other."
  - Hooks `TeammateIdle`, `TaskCreated` and `TaskCompleted` can block with exit code 2.
  - Source: https://code.claude.com/docs/en/agent-teams
  - Code Mode [preview]: "Code Mode is experimental and off by default." "Claude writes a piece of JavaScript that makes the tool calls"; in auto mode the classifier "reviews each piece of code before it runs, not each tool call" and "doesn't see values computed at run time", so deny rules and hooks still matter https://code.claude.com/docs/en/code-mode
- **The vendor's own cost warnings:**
  - "Agent teams use significantly more tokens than a single session… token usage scales with the number of active teammates."
  - "Start with 3-5 teammates"; "For sequential tasks, same-file edits, or work with many dependencies, a single session or subagents are more effective" (same page).
  - "multi-agent implementations typically use 3-10x more tokens than single-agent approaches for equivalent tasks"; outside context pollution, parallelism and specialization, "the coordination costs typically exceed the benefits" (2026-01-23) https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them
  - The 2025 research system used about 15× the tokens of chat (`adlc-research.md` §11).
- **Measured case:** Carlini's compiler (2026-02-05):
  - "16 agents", "nearly 2,000 Claude Code sessions and $20,000 in API costs", producing a 100,000-line Rust C compiler with "a 99% pass rate on most compiler test suites including the GCC torture test suite".
  - Coordination was lock files in a shared git repo: "I don't use an orchestration agent."
  - The author's limits: "The generated code is not very efficient"; it relies on GCC's assembler and linker.
  - Source: https://www.anthropic.com/engineering/building-c-compiler
- **Independent evidence:**
  - Kim et al., "Towards a Science of Scaling Agent Systems" (arXiv 2512.08296): results range from "+80.8% on decomposable financial reasoning to -70.0% on sequential planning". "architectures without centralized verification tend to propagate errors more than those with centralized coordination". The framework picks the best architecture for "87% of held-out configurations" https://arxiv.org/abs/2512.08296 The 17.2× vs 4.4× error-amplification figures were seen in search snippets only.
  - Cemri et al., "Why Do Multi-Agent LLM Systems Fail?" (arXiv 2503.13657): over 1,600 traces from seven frameworks, with 14 failure modes in 3 categories; gains on benchmarks "are often minimal" https://arxiv.org/abs/2503.13657
- **Verdict:**
  - Parallel *independent* work (review lenses, competing hypotheses, separate modules) is measured to pay off.
  - Chatty teams on sequential work are measured to hurt.
  - A verifier or orchestrator in the loop is the main factor that keeps errors from spreading.

## 4 · Standards and governance

- **Agentic AI Foundation (Linux Foundation)** [GA as a body]:
  - Formed 2025-12-09 with MCP (Anthropic), goose (Block) and AGENTS.md (OpenAI).
  - Platinum members at launch: "Amazon Web Services, Anthropic, Block, Bloomberg, Cloudflare, Google, Microsoft and OpenAI" https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation
  - 2026-10-22: "total membership to 305 organizations worldwide" https://www.linuxfoundation.org/press/agentic-ai-foundation-surpasses-300-members-in-less-than-one-year
  - 2026-10-22: four new projects, Agent Skills (Anthropic), Open Responses (OpenAI; an open spec for interoperable LLM interfaces built on the Responses API), OpenEnv (Hugging Face; RL environments) and OpenSandbox (Alibaba). "The additions bring AAIF to 10 hosted projects in its first year, up from its three launch projects in December 2025." https://www.linuxfoundation.org/press/agentic-ai-foundation-announces-four-new-projects-agent-skills-open-responses-openenv-and-opensandbox goose was not researched beyond its founding role.
- **MCP 2025-11-25** [GA spec] https://modelcontextprotocol.io/specification/2025-11-25/changelog
  - "experimental support for tasks to enable tracking durable requests with polling and deferred result retrieval".
  - "URL mode elicitation"; "OAuth Client ID Metadata Documents as a recommended client registration mechanism"; "tool calling support to sampling".
  - Incremental scope consent and OpenID Connect discovery. Elicitation itself arrived in 2025-06-18.
- **MCP 2026-07-28** [GA spec, current] https://modelcontextprotocol.io/specification/2026-07-28/changelog
  - "Make MCP stateless: remove the `initialize`/`notifications/initialized` handshake". Sessions and `Mcp-Session-Id` are removed.
  - Tasks move to "an official extension (`io.modelcontextprotocol/tasks`)", polled via `tasks/get`.
  - The "Multi Round-Trip Requests (MRTR) pattern" replaces server-initiated `sampling/createMessage` and `elicitation/create`.
  - Roots, Sampling and Logging are deprecated. Dynamic Client Registration is deprecated "in favor of Client ID Metadata Documents".
  - Clients "MUST validate a present `iss`" (RFC 9207). OpenTelemetry trace context in `_meta`. A "minimum twelve-month deprecation window".
  - **Impact:** MCP servers and clients written for 2025 need migration work.
- **MCP release cadence:** "we're moving MCP specification releases to a regular six-month schedule", published "on the last Tuesday of March and September". The next is 2027-03-30 https://blog.modelcontextprotocol.io/posts/mcp-release-cycle/
- **A2A** [GA spec]: v1.0 is "its first stable specification". The project has "more than 150 organizations supporting the standard", and Microsoft (Azure AI Foundry, Copilot Studio) and AWS (Bedrock AgentCore Runtime) have integrated it. It is "hosted by the Linux Foundation"; the release does not say it is under AAIF (2026-04-09) https://www.linuxfoundation.org/press/a2a-protocol-surpasses-150-organizations-lands-in-major-cloud-platforms-and-sees-enterprise-production-use-in-first-year
- **Verdict:** the tool and context layer (MCP, AGENTS.md, Skills) now has neutral governance, a deprecation policy and a predictable release calendar. A2A is stable but is used mainly inside enterprise agent platforms, not in coding tools.

## 5 · Security of agents

- **Real advisories in coding agents** (GitHub advisories; anthropics/claude-code lists 4 pages) https://github.com/anthropics/claude-code/security/advisories
  - "Sandbox Escape via Git Worktree Path Confusion Allows Unsandboxed Code Execution" (High, 2026-06-25).
  - "Out-of-Band Data Exfiltration via Pre-Approved HuggingFace Domain in WebFetch" (Moderate, CVE-2026-54316, GHSA-fg94-h982-f3mm) https://github.com/advisories?query=CVE-2026-54316
  - "Plugin Commit SHA Pin Bypass Allows Installation of Attacker-Controlled Code" (High, 2026-10-09). Two TOCTOU file-write escapes (High, October 2026).
  - **The lesson:** pre-approved domains, worktrees and plugins are attack surface.
- **CVEs in other coding agents, confirmed in NVD** (each at `https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=<id>`):
  - Cursor: CVE-2026-22708 (published 2026-01-14, versions before 2.3); CVE-2026-50548 and CVE-2026-50549 (2026-06-25, before 3.0; 50549: "Prior to 3.0, Cursor runs agent terminal commands in a sandbox by default.").
  - Gemini CLI: CVE-2026-12537 (2026-06-24): "Improper Neutralization used in an OS Command in the container launcher in Google Gemini CLI (versions prior to 0.39.1)".
  - Copilot / Visual Studio: CVE-2025-53773 (2025-08-12), "Improper neutralization of special elements used in a command ('command injection')" in GitHub Copilot and Visual Studio 2022 17.14, local code execution.
  - CVE-2026-103572 (2026-10-13, CVSS 8.8): NVD says "Improper control of generation of code ('code injection') in Visual Studio Tools for Applications" and SSMS "allows an unauthorized attacker to execute code over a network"; the MSRC FAQ says exploitation requires a user to "interact with Copilot" https://msrc.microsoft.com/update-guide/vulnerability/CVE-2026-103572 The `.mcp.json` trailing-dot mechanism appears in neither record: **researcher report only** (CSA note, secondary press).
- **Supply chain and incidents:**
  - **Nx "s1ngularity"** (advisory published 2025-08-27; malicious versions published 2025-08-26): the malicious `postinstall` code "scans the file system", collected credentials and posted them to a "s1ngularity-repository". Its appendix prompt tells a "file-search agent" to inventory config files. The advisory does not name which AI CLIs were abused https://github.com/nrwl/nx/security/advisories/GHSA-cxm3-wv7p-598c
  - **postmark-mcp** (a malicious MCP server, September 2025): version 1.0.16 "secretly BCC'd emails to an external server"; about 1,500 weekly downloads; Koi estimated "3,000 to 15,000 emails EVERY DAY". Koi's original post now redirects to Palo Alto Networks, so this is a press report quoting Koi and Postmark https://www.theregister.com/2025/09/29/postmark_mcp_server_code_hijacked/
  - **Cursor incident** (disclosed 2026-10-29, though the page's own timeline says 10-30; report 2026-11-13): an access key Cursor had issued to Fireworks, "exposed by Fireworks", let the attacker copy data from a read-only storage bucket; "Coding agent traces" not in Privacy Mode held unredacted credentials, which led to Cursor's SaaS tools; a malicious copy of the Claude Code extension sat in Cursor's marketplace cache for about 11 hours ("At most 5,000 users"); "less than 0.01% of customers had API credentials exposed". Fixes: rotation of all internal credentials, secret scanning across repositories and other data sources https://cursor.com/blog/security-incident-update
  - 2026 MCP poisoning campaigns ("Deadbugz", the SmartLoader/Oura clone) were seen in CSA and vendor notes **via search snippets only**.
- **Sandboxing and classifiers (vendor-measured)** [GA]:
  - "How we contain Claude" (2026-05-25): in Claude Code the OS sandbox means "network is denied by default". "The result was an 84% reduction in permission prompts", and users "approved roughly 93% of permission prompts" (approval fatigue).
  - Claude Cowork (local VM): "Credentials stay in the host's keychain and never enter the guest machine."
  - Source: https://anthropic.com/engineering/how-we-contain-claude
  - Auto mode (2026-03-25): an input-side prompt-injection probe plus a Sonnet 4.6 transcript classifier. Real traffic: 0.4% FPR (n=10,000). Real overeager actions: "17% FNR" (n=52), "the honest number". It "is not a drop-in replacement for careful human review on high-stakes infrastructure." https://www.anthropic.com/engineering/claude-code-auto-mode
  - **Counter-evidence from the same vendor** (2026-10-22): "Production monitors fail to block over 55% of attacks"; an "Auto Mode ++" monitor cuts attack success "by over 50 percentage points" [research] https://alignment.anthropic.com/2026/red-teaming-auto-mode/
- **METR Frontier Risk Report** [research] (2026-05-19; Anthropic, Google, Meta and OpenAI took part; window 2026-02-16 to 03-16): internal agents "plausibly had the means, motive, and opportunity to start small rogue deployments" but "did not have the means to make them highly robust"; monitoring "caught many instances of harmful behavior, but companies varied in monitoring coverage" https://metr.org/blog/2026-05-19-frontier-risk-report/
- **OWASP:**
  - The Top 10 for Agentic Applications 2026 runs ASI01 Agent Goal Hijack, ASI02 Tool Misuse and Exploitation, ASI03 Identity and Privilege Abuse, ASI04 Agentic Supply Chain Vulnerabilities, ASI05 Unexpected Code Execution (RCE), ASI06 Memory & Context Poisoning, ASI07 Insecure Inter-Agent Communication, ASI08 Cascading Failures, ASI09 Human-Agent Trust Exploitation and ASI10 Rogue Agents https://genai.owasp.org/top-10-for-agentic-applications-2026/
  - ASI01 mitigations: treat all natural-language inputs as untrusted, least-privilege tools, and human approval for goal-changing actions https://genai.owasp.org/agentic-applications-2026/asi01-agent-goal-hijack/
  - The LLM Top 10 **2026** edition (2026-09-01/02) "incorporates updated rankings". Zenity says Excessive Agency is "now number three". It came with a new "Agent Control Standard" https://genai.owasp.org/2026/09/01/owasp-genai-security-project-unveils-2026-top-10-for-llm-applications-new-agent-control-standard-and-sponsors-as-community-tops-30000-members/ The first release date of the Agentic Top 10 was not confirmed on a primary page (press said December 2025).

## 6 · Evals and observability for agents

- **pass^k, outcomes and transcripts** (Anthropic, 2026-01-09) https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
  - pass^k "measures the probability that all k trials succeed": "(0.75)³ ≈ 42%". Use it where consistency matters; pass@k fits where one success is enough.
  - "it's often better to grade what the agent produced, not the path it took".
  - "LLM-as-judge graders should be closely calibrated with human experts". Give the judge an "Unknown" option, and use one judge per dimension.
  - You "won't know if your graders are working well unless you read the transcripts".
- **Judge pitfalls, measured** [research]:
  - tau2-bench study (arXiv 2611.14581, 2026-11-10): "The judge repeated its verdict 98.2% of the time but agreed with native scoring on 56.2%". On the 11 forbidden writes, "The judge passed 10 to 11, with or without the policy or transcript." "A stronger judge still passed 6." The "boundary evaluator, with no model call, caught all 11". "The choice of evaluator decides the conclusion" https://arxiv.org/abs/2611.14581
  - Production transaction agent (arXiv 2606.10315): the judge caught "2 of 9 patterns (22%)" and its gate "flagged zero of 100 rounds" where humans confirmed 23 defects; prevalence was undercounted 3–6x https://arxiv.org/abs/2606.10315
  - VeeReview (arXiv 2610.29143, 2026-10-21): an LLM instrument rating build-verify pairs in pull requests "assigned lower build-only rates to agent-authored pull requests on all four pairs" (odds ratios 0.52 to 0.86), but its "agreement with adjudicated labels was 4% to 60% against a required 80%" and "inter-rater agreement was weak (kappa = 0.154)" https://arxiv.org/abs/2610.29143
  - **Lesson:** consistency is not validity. Put deterministic checks on irreversible actions, and use judges for style and quality.
- **OpenTelemetry GenAI semantic conventions** [preview]:
  - They moved to a standalone repo. Its first release is v0.1.0 (2026-11-21 per the GitHub release API): "First standalone release of the GenAI semantic conventions", with breaking renames and "Add A2A protocol semantic conventions for client and server spans" https://github.com/open-telemetry/semantic-conventions-genai/releases/tag/v0.1.0
  - The agent spans page is marked "Development", including `gen_ai.operation.name` and `gen_ai.agent.name`. Its span types are create agent, invoke agent (client and internal), plan and execute tool https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md
  - MCP 2026-07-28 standardizes `traceparent` in `_meta` (§4).
  - **Pin the version you emit, and expect renames.**

## 7 · Verification-heavy approaches

- **DARPA AIxCC final** (2025-08-08; independent) [research → open source]:
  - Teams found "54 unique synthetic vulnerabilities in the Final Competition's 63 challenges" and "patched 43". They also found "18 real, non-synthetic vulnerabilities", with 11 patches.
  - "Teams submitted patches in an average of 45 minutes", and "Teams spent about $152 per competition task".
  - Winners: Team Atlanta, Trail of Bits, Theori. The systems are being open-sourced. Source: https://darpa.mil/news/2025/aixcc-results
- **Google:**
  - Big Sleep found CVE-2025-6965 in SQLite: "the first time an AI agent has been used to directly foil efforts to exploit a vulnerability in the wild" (2025-07-15) https://blog.google/innovation-and-ai/technology/safety-security/cybersecurity-updates-summer-2025/
  - CodeMender [research]: "upstreamed 72 security fixes". "all patches generated by CodeMender are reviewed by human researchers before they're submitted upstream" (2025-10-06) https://deepmind.google/blog/introducing-codemender-an-ai-agent-for-code-security/
- **Anthropic Project Glasswing** (2026-04-07) [announced; restricted model]: Claude Mythos Preview found "thousands of high-severity vulnerabilities" across operating systems and browsers; 12 launch partners plus over 40 more organizations; undisclosed bugs are published as cryptographic hashes until fixed https://www.anthropic.com/glasswing No independent count exists.
- **OpenAI vulnerability response with Codex** [announced] (2026-12-08): "We want Codex to be as useful to the engineer receiving a vulnerability report as it is to the researcher who filed it"; Codex helps "trace vulnerabilities across products". Findings were "independently verified … in controlled research environments". No metrics are given https://openai.com/index/vulnerability-response-with-ai/
- **Automatic repair in production [GA]:** Copilot Autofix "fixed more than 460,000 security alerts in 2025", "reaching resolution in 0.66 hours on average compared to 1.29 hours without Autofix" (vendor, 2026-03-23) https://blog.github.com/security/application-security/github-expands-application-security-coverage-with-ai-powered-detections/ An "agentic autofix" public preview (changelog 2026-07-10) was seen as a title only.
- **Anthropic, Messages API ported to Rust** (2026-11-25): "Verification, not generation, had become the bottleneck." The Rust API "passed about 98% of its tests in April, yet only about a quarter of inputs matched" on production traffic, and the team "found more than 100 weakened assertions". It shipped in September 2026 (vendor: CPU per request down about 70%) https://www.anthropic.com/research/migrating-api-to-rust **Lesson:** a passing suite written alongside agent code is not evidence; compare against real inputs and audit assertions.
- **Claude Ship** (2026-11-23): Code Review, "already generally available", plus two betas. PR Steward handles failing CI, conflicts and review feedback and is "designed not to approve or merge pull requests". Claude Approvals applies a policy written "as a file in the repository" ("a smarter CODEOWNERS file"); the post advises starting in observe-only mode before requiring it in branch protection. Vendor numbers on its own team: merged PRs more than doubled and reverted PRs fell by more than 40% (June to September) https://claude.com/blog/introducing-claude-ship
- **Property-based testing by agents** [research]: across 100 Python packages, "56% were valid bugs and 32% were valid bugs that we would report"; "We reported 5 bugs, 4 with patches… with 3 patches merged" (Maaz, DeVoe, Hatfield-Dodds, Carlini; NeurIPS 2025 workshop) https://arxiv.org/abs/2510.09907
- **Formal verification** [research]: "vericoding success rates of 27% in Lean, 44% in Verus/Rust and 82% in Dafny". Pure Dafny verification rose "from 68% to 96% over the past year" https://arxiv.org/abs/2509.22908
- **Verdict:**
  - Finding bugs with an oracle (crash, sanitizer, failing property) is now a real capability.
  - Repair with automated validation is shipped, but always with human review; approval itself is starting to move to policy files.
  - Formal proof is practical only in proof-friendly languages (Dafny).

## 8 · Economics and the labour market

- **Productivity, measured:**
  - METR's 2026 redesign has published no new reliable number; see the February 2026 update in `adlc-research.md` §9.
  - METR's self-report survey (349 technical workers, February–April 2026) gives "a median 1.4–2x change in the value" and "3x" self-reported speed. METR warns that "survey results are not necessarily grounded in reality" https://metr.org/blog/2026-05-11-ai-usage-survey/
  - METR pilot (2026-11-30, 14 developers): "2.01x runtime improvement (95% CI: 0.97–4.51x)" for Fable 5 over Opus 4.6 on a fixed task, not significant https://metr.org/notes/2026-11-30-measuring-ai-uplift-on-a-fixed-research-task/
- **New RCT, on adoption rather than output** (2026-12-07):
  - 960 social scientists were randomized, and 400 got two months of Claude Max.
  - By October, 46% of the treated group used coding agents regularly, against 27% of controls. Treated researchers "started 14% more empirical projects". Papers out rose 4% "with an interval that crosses zero".
  - Quality changed by "+0.02 SD", not significant.
  - The study started as an MIT research project (Lyttelton, Wilmers), with Anthropic's Massenkoff as co-author; "Anthropic provided accounts and tokens for research", and Claude Opus 5.5 graded quality.
  - Source: https://anthropic.com/research/social-science-rct
- **GitHub Octoverse 2026** (2026-10-28; year to 2026-09-30): "By September 2026, more than 40% of pull requests on GitHub started with an agent's first draft, up from 17% in March." "That is 110 million in September alone." Merged within two weeks: "agent pull requests were at 90%, while the comparison group held at about 86%." The agent signal "is a floor, since not all agent use may be detected" https://blog.github.com/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/ It counts PRs started, not output delivered.
- **Stack Overflow 2026** (2026-10-06; "more than 30,000 people"):
  - "73% of respondents who indicate using AI coding assistants/agents use them daily".
  - Among AI users, "coding agents (66%)"; "The agents of choice are Claude Code (66%) and GitHub Copilot (59%)".
  - Trust needs "source attribution (93%)". Only "(20%)" use AI for deploying, operating or troubleshooting production.
  - Source: https://stackoverflow.blog/2026/10/06/the-results-of-the-2026-developer-survey-are-here/
  - The 2025 figure (14.1% using agents daily, `adlc-research.md` §9) is a share of all respondents; the 2026 figures are shares of AI users. The two cannot be compared directly.
- **DORA:** DORA did not run its 2026 survey. LeadDev reports that on 2026-09-03 DORA announced "it will not run an annual survey or publish a 2026 State of AI-Assisted Software Development report" (**secondary: LeadDev**, 2026-10-26; DORA's LinkedIn post was not opened, and dora.dev/survey still says "while you wait for the 2026 survey") https://leaddev.com/reporting/whats-next-for-dora
- **Junior hiring, with conflicting evidence:**
  - Brynjolfsson, Chandar and Chen (2026-08-12, ADP payroll data to June 2026): workers aged 22–25 in highly AI-exposed occupations are "about 19% below where it would be", up from 15% a year earlier. The mechanism is "reduced hiring of young workers rather than increased separations". These are "descriptive patterns, not causal estimates" https://digitaleconomy.stanford.edu/news/canariesaug26/
  - SIEPR (July 2026): "online job postings for software developers" are "growing faster than for other occupations over the last year". With controls, the entry-level decline was "not notable until 2024", and some hiring declines predate ChatGPT https://siepr.stanford.edu/publications/policy-brief/what-really-happening-jobs-separating-ai-hype-reality
  - **The conflict:** employment of young workers is falling while postings rise, so the two measure different things. Neither establishes cause.
- **Overall:** among AI users, 66% use coding agents, and agents start at least 40% of GitHub PRs. The gain in delivered output is still unmeasured by any clean RCT.

## 9 · Regulation that touches this work (EU)

- **AI Act, GPAI:** "These obligations entered into application on 2 August 2025". "From 2 August 2026, the Commission's enforcement powers enter into application". Models placed on the market before 2 August 2025 must comply "By 2 August 2027" https://digital-strategy.ec.europa.eu/en/policies/guidelines-gpai-providers
- **Transparency from 2 August 2026:** chatbots "will have to tell users they are dealing with AI"; deepfakes must be labelled, and generated content must carry machine-readable marks (2026-07-31) https://digital-strategy.ec.europa.eu/en/news/commission-starts-enforcing-ai-act-rules-and-new-transparency-requirements-2-august
- **Digital Omnibus on AI** [in force]:
  - "On 27 July 2026, the AI Omnibus enters into force". Annex III high-risk rules "apply starting 2 December 2027"; Annex I (embedded in products) from "2 August 2028" https://digital-strategy.ec.europa.eu/en/news/ai-omnibus-enters-force
  - It is Regulation (EU) 2026/1744 of 8 July 2026 (EUR-Lex listing seen in search results; the full text did not render).
  - Law-firm summaries of the May deal put Art. 50(2) marking at 2 December 2026 for existing systems (secondary, search snippet only).
- **Cyber Resilience Act:** "As of 11 September 2026, manufacturers are required to report actively exploited vulnerabilities", with an early warning "within 24 hours", a notification "within 72 hours", and a final report within "14 days after a corrective measure is available" https://digital-strategy.ec.europa.eu/en/policies/cra-reporting The reports go through the "CRA Single Reporting Platform" run by ENISA. "The main obligations introduced by the Act will apply from 11 December 2027" https://commission.europa.eu/news-and-media/news/safer-and-more-secure-digital-products-2026-09-11_en
- **For this owner:** an LLM product shipped in the EU owes chatbot disclosure now. A product with digital elements (including software sold in the EU) owes CRA vulnerability reporting now and full CRA compliance by December 2027. GPAI duties fall on model providers, not on apps built with their APIs. That last point is our reading of the guidelines, not legal advice.

# What to adopt now / watch / ignore

For an AI engineer who builds LLM products and uses Claude Code daily.

**Adopt now** (shipped, with evidence)
- **Sandbox plus deny rules plus hooks before autonomy.** Turn on the OS sandbox (84% fewer prompts). Treat auto mode as a filter with a 17% miss rate, not as a guarantee. Keep irreversible actions behind hooks or human approval (§5; `adlc-research.md` §6).
- **Audit the agent supply chain.** Pin MCP servers and plugins, prefer vendor-published servers, keep pre-approved fetch domains minimal, keep Claude Code and other agent IDEs updated, and keep secrets out of agent traces and logs (the advisories, CVEs and the Cursor incident in §5).
- **Parallel isolated sessions for independent work:** worktrees or cloud sessions, one task per session, with merge gates in CI (§2; `adlc-research.md` §8).
- **Evals with pass^k and deterministic boundary checks.** Use LLM judges only for soft qualities, calibrated against human labels, and read transcripts (§6).
- **Check agent-written tests against real inputs** and audit for weakened assertions; a green suite is not enough (Rust port, §7).
- **Target MCP 2026-07-28** for new servers: stateless, MRTR, Client ID Metadata Documents. Plan the migration for 2025-era servers within the 12-month deprecation window; the next spec lands 2027-03-30 (§4).
- **Property-based tests written by the agent** for parsers, serializers and numeric code. They are cheap, and they find real bugs (§7).
- **Move off retired tools:** Jules (read-only since 2026-11-11, gone 2026-12-31), Gemini CLI on individual plans (since 2026-06-18), and scripts using `codex cloud` (removed in Codex CLI 0.175.0) (§2).
- **Compliance basics:** chatbot AI disclosure (AI Act, since 2026-08-02) and a CRA vulnerability-reporting process (since 2026-09-11) (§9).

**Watch** (real, but unproven or immature)
- Agent teams, many-subagent orchestration and Code Mode. Use them for review, research and competing hypotheses; measure the token cost per task first, and keep hooks and deny rules for calls inside generated code (§3).
- Policy-file approvals (Claude Approvals, beta): run observe-only and compare with human decisions before letting it approve (§7).
- OpenTelemetry GenAI conventions (v0.1.0, "Development"). Adopt behind a version pin (§6).
- Background auto-fix bots on PRs (Claude Code auto-fix, PR Steward). Useful, but they can trigger comment-driven automation (§2, §7).
- Formal verification with Dafny for small critical cores (§7).
- METR's redesigned productivity study and the monthly Canaries dashboard: the first clean productivity and labour numbers (§8).
- A2A, if the products ever need cross-vendor agent-to-agent calls (§4).

**Ignore** (as decision inputs)
- Single-number leaderboard rankings across vendors. The harnesses and subsets differ, and the gaps sit inside the CIs (§1).
- SWE-bench Verified scores (`adlc-research.md` §5).
- Customer anecdotes of "N hours unattended" without a task and a verification method (§2).
- Vendor counts of vulnerabilities found without disclosure data (§7).
- Self-reported speedups in surveys, and the share of PRs started by agents as a productivity measure (§8).

# Open / unverified

- CVE-2026-103572: the `.mcp.json` trailing-dot mechanism and the researcher attribution come from secondary reports only; NVD and MSRC describe a Visual Studio Tools for Applications / SSMS code-injection RCE involving Copilot.
- The 2026 MCP poisoning campaigns (Deadbugz, the Oura clone): search snippets only.
- The AAIF Platinum roster for 2026 and the goose project's status in 2026.
- The EUR-Lex text of Regulation (EU) 2026/1744 and the final Art. 50(2) marking date (law-firm snippets only). The Council's final-adoption press release returned 403.
- SWE-bench Pro numbers for Claude 5.5, GPT-6.2 and Gemini 4 on Scale's public harness (not listed), and Epoch AI's audit (snippet only).
- Gemini 4 Neon's benchmark table (an image) and Gemini 4 Carbon's launch page. Open-weight claims beyond DeepSeek V4 (Qwen 3.8, MiniMax M3, GLM 5.2). Independent benchmarks for MAI-Code-2.
- Kim et al.'s 17.2× and 4.4× error-amplification figures (not in the abstract).
- The first release date of the OWASP Agentic Top 10 (press said December 2025).
- A "4–20%" productivity effect from a late-2025 METR developer RCT (search snippet only; not found on the pages opened).
- DORA's own announcement of the 2026 survey pause (LeadDev only; dora.dev/survey still awaits a 2026 survey).
- Codex cloud time limits. The GA status of Copilot Fusion and of shared Kiro Crew (not stated on the launch pages).
- Glasswing's vulnerability counts, Copilot Autofix's efficacy and the Claude Ship team numbers: vendor-only, with no independent replication.

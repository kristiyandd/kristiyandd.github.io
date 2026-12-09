# Agentic Development Lifecycle (ADLC): research notes

What is new from 2025 to December 2026 in building software where coding agents (Claude Code, Codex, Copilot coding agent) write most of the code, and what measurably keeps quality up. This is the ground for the planned AI Lab section of the portfolio. It also checks a LinkedIn post, "8 layers of Quality for AI coding Agents (Claude / Codex)", layer by layer. The classic SDLC baseline and the phase-by-phase mapping are in `sdlc-research.md`. Not published.

Every source below was opened and read on 2026-12-09, and every quote is **as of 2026-12-09** unless marked "search snippet only". Sources are primary: vendor docs and engineering blogs, specs, papers, and the official reports. Vendor numbers are the vendor's own claims and are labelled that way. Each topic was searched at least twice with different wording. Model memory was used only as a lead: it did not know OKF (§4), and its picture of Copilot approvals was out of date (§7).

# Summary

- **"ADLC" has no standard definition.** For "agent development lifecycle", IBM, Salesforce and Microsoft describe building *AI agents as products*. Spelled "Agentic Development Lifecycle", in the sense of building software *with* coding agents, the term appears mostly in LinkedIn posts. Anthropic uses "**Agentic SDLC**". AWS uses "**AI-DLC**". Anthropic also says "AI-native software development lifecycle" (Clinton, 2026-07-21, §12), so that LinkedIn attribution holds.
- **What the vendors agree on:**
  - give the agent a check it can run (tests, types, e2e);
  - separate the agent that does the work from the agent or human that judges it;
  - enforce must-never rules in the harness (hooks, permissions, CI), not in prompts;
  - keep agent context short and in the repo (AGENTS.md / CLAUDE.md / skills).
- **Measured evidence is mixed and mostly vendor-run:**
  - METR's RCT found experienced OSS developers **19% slower** with early-2025 AI. METR's 2026 follow-up could not produce a trustworthy new number because of selection effects.
  - DORA 2025: **90%** use AI, and AI raises throughput "often at the cost of stability".
  - Stack Overflow 2025: **46%** distrust AI accuracy and **3%** highly trust it.
  - Veracode: **45%** of tasks gave insecure code.
  - Agent PRs are merged less often than human PRs.
  - Anthropic's own data: users approve 93–97% of permission prompts, and learners using AI scored 17 points lower on a skills quiz with no significant speedup (§12).
  - GitHub Octoverse 2026: by September 2026, more than 40% of pull requests on GitHub started with an agent's first draft, up from 17% in March (§12.12).
  - Anthropic's Rust port of its Messages API: 98% of tests passed while about a quarter of production inputs matched; "Verification, not generation, had become the bottleneck" (§12.12).
- **"Google OKF" is real** (Google Cloud, June 2026; v0.3 in November 2026), but it is a format for *data and metadata knowledge* (BigQuery tables, metrics) and is pre-1.0. The standard for *coding-agent* context is AGENTS.md (60k+ projects, Linux Foundation AAIF) plus Agent Skills (AAIF since October 2026).

## 1 · ADLC: who uses the term, and is there a definition?

- **IBM** (Dave Bergmann, IBM Think, undated) defines the ADLC as "a structured, scalable end-to-end methodology for building and managing enterprise AI agents". The phases are Plan, Code and build, Test and release, Deploy, Operate and Monitor. It is about agents as the *product*, not coding agents https://www.ibm.com/think/topics/agent-development-lifecycle-adlc
- Salesforce, Cognizant and Microsoft Learn use the same "agent-as-product" sense (search snippets only, not opened). An arXiv survey (2611.23260) applies lifecycle thinking to LLM agents as the system under development (search snippet only).
- **Anthropic** (2026 Agentic Coding Trends Report) contrasts "Traditional SDLC (Weeks-Months per cycle)" with "Agentic SDLC (Hours-Days per cycle)". A heading reads "Role transformation: From implementer to orchestrator", and "being a software engineer increasingly means orchestrating agents that write code" https://claude.com/resources/guides/2026-agentic-coding-trends-report/foundation-trends-the-tectonic-shift The page has no date, and its one number ("4 to 8 months" → "two weeks") is a customer anecdote.
- **AWS** "AI-Driven Development Life Cycle" (AI-DLC) has Inception, Construction and Operations phases, and "bolts" replace sprints. **Search snippet only:** the page https://aws.amazon.com/blogs/devops/ai-driven-development-life-cycle/ returned only navigation when fetched.
- **"Agentic Development Lifecycle" spelled out:** the only hits were near-identical LinkedIn posts. They say "Anthropic calls it the 'AI-native SDLC'". **Corrected 2026-12-09:** Anthropic uses both terms. The 2026 trends report says "Agentic SDLC", and Jason Clinton's post is titled "How Anthropic secures its AI-native software development lifecycle" (2026-07-21, §12). "AI-native SDLC" is Anthropic's wording; "Agentic Development Lifecycle" spelled out is not.
- **Verdict:** no standards body (ISO, IEEE, NIST) defines an ADLC. A page should say "ADLC is an informal name. Vendors call it agentic SDLC (Anthropic) or AI-DLC (AWS)". It should also keep it apart from IBM's ADLC, which is about building agents.
- **How it differs from the SDLC:** the phases stay. Cycle time, the human role (specify, orchestrate, review) and where the bottleneck sits all change. See the mapping table in `sdlc-research.md` §0.7.

## 2 · Spec-driven development (SDD)

- **GitHub Spec Kit:**
  - The launch post (Den Delimarsky, 2025-09-02) says: "in spec-driven development, you start with a (you guessed it) spec". The spec is "a contract for how your code should behave".
  - Phases: Specify → Plan → Tasks → Implement.
  - Caveats in the same post: "The AI will make reasonable assumptions, and some will be wrong" and "your role isn't just to steer. It's to verify."
  - Source: https://blog.github.com/ai-and-ml/generative-ai/spec-driven-development-with-ai-get-started-with-a-new-open-source-toolkit/
  - Status: the site now lists "Specify → Plan → Tasks → Implement → Converge", "147K+ GitHub stars", "320+ Contributors" and "43 Integration options" (last updated November 4, 2026) https://github.github.com/spec-kit/ A 1.0.0 release is mentioned in the README; that is a search snippet only and was not confirmed.
- **AWS Kiro:**
  - Specs "formalize the development process" with three files. requirements.md (or bugfix.md) holds "user stories, acceptance criteria, or bug analysis in structured notation". design.md holds "technical architecture, sequence diagrams, and implementation considerations". tasks.md holds "discrete, trackable tasks".
  - There are Feature and Bugfix specs (page updated November 15, 2026) https://kiro.dev/docs/specs/
  - The current page does not mention EARS. EARS notation appears in older Kiro pages and in search snippets.
- **Criticism (primary):**
  - Birgitta Böckeler (martinfowler.com, 2025-10-15) on Kiro for a small bug: "like using a sledgehammer to crack a nut".
  - On Spec Kit's files: "repetitive, both with each other, and with the code that already existed"; and "I'd rather review code than all these markdown files".
  - "I frequently saw the agent ultimately not follow all the instructions".
  - She compares SDD with Model-Driven Development, which "never took off for business applications".
  - Source: https://www.martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html
- **Secondary critics** (not used as sources): Marmelab's "waterfall strikes back" reports a trivial feature producing 8 files and 1,300 lines of spec. That figure is the author's own and was seen in a search snippet only.
- **Lightweight variant from Anthropic:** the agent interviews the user, then "write it to SPEC.md", then "start a fresh session to build from it, so the build begins with a clean context and a written definition of done" https://code.claude.com/docs/en/best-practices
- **Evidence:** no controlled study was found showing that SDD improves defect rates. The value claims are vendor claims or anecdotes.

## 3 · Agent harnesses: planner / executor / validator

- **Anthropic, "Building effective agents"** (Erik S. and Barry Zhang, 2024-12-19), the baseline vocabulary:
  - "Workflows are systems where LLMs and tools are orchestrated through predefined code paths"; agents "dynamically direct their own processes and tool usage".
  - Patterns include orchestrator-workers ("a central LLM dynamically breaks down tasks, delegates them to worker LLMs, and synthesizes their results") and evaluator-optimizer ("one LLM call generates a response while another provides evaluation and feedback in a loop").
  - Advice: "we recommend finding the simplest solution possible, and only increasing complexity when needed". On coding: "Code solutions are verifiable through automated tests".
  - Source: https://www.anthropic.com/engineering/building-effective-agents
- **"Effective harnesses for long-running agents"** (2025-11-26):
  - "an initializer agent that sets up the environment on the first run" plus a coding agent for later sessions.
  - A feature file where every feature starts "failing", and the agent is "asked to work on only one feature at a time".
  - Observed failure: a "tendency to mark a feature as complete without proper testing". Fix: "Providing Claude with these kinds of testing tools dramatically improved performance."
  - Source: https://anthropic.com/engineering/effective-harnesses-for-long-running-agents
- **"Harness design for long-running apps"** (Prithvi Rajasekaran, 2026-03-24):
  - Planner → Generator → Evaluator, where the evaluator tests the running app with Playwright against hard thresholds.
  - "Separating the agent doing the work from the agent judging it proves to be a strong lever".
  - Cost: solo run about 20 min and $9; full harness about 6 h and $200, "over 20x more expensive, but the difference in output quality was immediately apparent".
  - Source: https://www.anthropic.com/engineering/harness-design-long-running-apps
- **Claude Code building blocks** (docs, read 2026-12-09):
  - The loop: "gather context, take action, and verify results". "Claude Code is the layer around the model that provides the tools and manages the context the model sees. This surrounding layer is what the term agentic harness refers to." https://code.claude.com/docs/en/how-claude-code-works
  - Subagents: "Each subagent runs in its own context window with a custom system prompt, specific tool access, and your permission rules". One stated benefit: "Enforce constraints by limiting which tools a subagent can use" https://code.claude.com/docs/en/sub-agents
  - Hooks: "user-defined shell commands, HTTP endpoints, MCP tool calls, LLM prompts, or subagents that execute automatically at specific points". A `PreToolUse` hook can block: "Exit with code 2 to block the action" https://code.claude.com/docs/en/hooks
  - Plan mode: "Claude reads files, runs shell commands to explore, and writes a plan, but does not edit your source" https://code.claude.com/docs/en/permission-modes
  - The key distinction in the best-practices guide is deterministic vs non-deterministic. CLAUDE.md, prompts and skills are followed "usually", with no "*guarantee*". Hooks, deny rules and managed settings are applied "every time, no matter what the model decided". "If something has to happen every time, make it a hook, a deny rule, or a managed setting." Also: "keep the enforced set small … If you ever find yourself at forty of them, most are probably preferences" https://code.claude.com/docs/en/best-practices
- **Codex equivalents:** cloud tasks run "in its own cloud sandbox environment, preloaded with your repository", guided by AGENTS.md (launch 2025-05-16) https://openai.com/index/introducing-codex/ Sandbox and approval settings are in §6. Codex hook and subagent features were **not researched** in primary docs.

## 4 · Context management: AGENTS.md, CLAUDE.md, Agent Skills, MCP, and "Google OKF"

- **AGENTS.md:**
  - "A simple, open format for guiding coding agents", "used by over 60k open-source projects". It is "now stewarded by the Agentic AI Foundation" (Linux Foundation).
  - Precedence: "The closest AGENTS.md to the edited file wins; explicit user chat prompts override everything".
  - Listed support includes Codex, Jules, Cursor, Gemini CLI, VS Code and the GitHub Copilot coding agent https://agents.md/ (Jules shuts down on 2026-12-31 and Gemini CLI moved to Antigravity CLI for individual users from 2026-06-18; see agentic-innovation-2026.md).
  - OpenAI contributed it to the AAIF at the foundation's launch on December 9, 2025, together with Anthropic's MCP and Block's goose. It is adopted by "more than 60,000 open-source projects and agent frameworks" since its August 2025 release https://openai.com/index/agentic-ai-foundation/
- **CLAUDE.md:**
  - Claude Code reads AGENTS.md "in place of a CLAUDE.md" if one exists https://code.claude.com/docs/en/how-claude-code-works
  - Guidance: keep it short, because "every line in it takes a little of Claude's attention on *every* task". "If Claude keeps ignoring a line that *is* in `CLAUDE.md`, adding IMPORTANT probably won't fix it" https://code.claude.com/docs/en/best-practices
- **OpenAI practice:** "A short `AGENTS.md` (roughly 100 lines) is injected into context and serves primarily as a map", with docs/ "treated as the system of record" https://openai.com/index/harness-engineering/
- **Agent Skills (open standard):**
  - A skill is a directory with `SKILL.md`. Required frontmatter is `name` (≤64 chars) and `description` (≤1024 chars).
  - Progressive disclosure: metadata "~100 tokens" at startup, full body "< 5000 tokens recommended" on activation, and resources as needed https://agentskills.io/specification
  - Published as an open standard in December 2025. Donated to the AAIF in a post dated "Oct 22, 2026". "More than 70 agent platforms" have integrated it. The lead maintainers are David Soria Parra and Mahesh Murag https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation
- **MCP:** "an open protocol that enables seamless integration between LLM applications and external data sources and tools". The current schema is dated 2026-07-28.
  - Security principles: "Hosts must obtain explicit user consent before invoking any tool", and tool descriptions "should be considered untrusted, unless obtained from a trusted server".
  - "MCP itself cannot enforce these security principles at the protocol level" https://modelcontextprotocol.io/specification/latest
  - MCP was donated to the AAIF (Anthropic post above).
- **Google OKF (Open Knowledge Format): real, but not what the LinkedIn post implies.**
  - "Introducing the Open Knowledge Format", Google Cloud blog, June 12, 2026, by Sam McVeety and Amir Hormati (Data Analytics / BigQuery).
  - It is "a vendor-neutral, agent- and human-friendly standard for representing the metadata, context, and curated knowledge that modern AI systems need". It formalizes Karpathy's "LLM-wiki" pattern as "a directory of markdown files with YAML frontmatter", where only `type` is required.
  - The examples are BigQuery tables and metric definitions.
  - Source: https://cloud.google.com/blog/products/data-analytics/how-the-open-knowledge-format-can-improve-data-sharing
  - v0.3 (November 19, 2026) adds conformance rules, trust tiers, `superseded_by`, and two skills in the Agent Skills format. The project moved to a standalone GitHub org. "Before 1.0, minor versions may include breaking changes" https://cloud.google.com/blog/products/data-analytics/introducing-okf-v0-3
  - The repo exists, is Apache-2.0, and had 592 stars on 2026-12-09 https://github.com/open-knowledge-format/open-knowledge-format
  - **Verdict:** OKF exists and is from Google. It targets data and analytics knowledge for agents, not repo instructions for coding agents, and it is pre-1.0. "I prefer OKF" for coding-agent context is an unusual choice next to AGENTS.md, CLAUDE.md and skills. It is not false.
  - Note: the model's training memory did not know OKF, because it postdates the cutoff. It was confirmed only from the primary sources above.

## 5 · Testing agent-written code

- **Vendor guidance (Anthropic):**
  - "Give Claude something it can run that comes back pass or fail."
  - "If it has nothing to run … In practice that makes you the test suite".
  - Example prompt: "write a failing test that reproduces it, then fix it".
  - Ask for evidence: "'All tests pass' on its own tells you very little".
  - Enforce with a `Stop` hook that exits 2 until the typecheck passes.
  - Source: https://code.claude.com/docs/en/best-practices
  - The older Anthropic engineering post on TDD (write tests, confirm they fail, commit, then implement) now redirects to this docs page. The old TDD wording could not be re-read.
- **Vendor guidance (OpenAI):** "Codex provides verifiable evidence of its actions through citations of terminal logs and test outputs", and "it still remains essential for users to manually review and validate all agent-generated code" https://openai.com/index/introducing-codex/
- **Evidence:**
  - Mathews & Nagappan, "Test-Driven Development for Code Generation" (arXiv 2402.13521, 2024): "including test cases leads to higher success in solving programming challenges". This is benchmark-level (MBPP/HumanEval), and the abstract gives no effect size https://arxiv.org/abs/2402.13521
  - Anthropic's harness posts: testing tools "dramatically improved performance" (§3). This is a qualitative claim with no published number.
- **Counter-evidence and pitfalls:**
  - Tests can be wrong too. OpenAI stopped reporting SWE-bench Verified (2026-02-23) after an audit found "59.4% of the 138 problems contained material issues in test design and/or problem description", and because scores "increasingly reflect how much the model was exposed to the benchmark at training time" https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/
  - Agents may claim done without testing (Anthropic, §3).
  - A community warning, not from a primary source: agents sometimes edit the test to make it pass. Hence "make the test pass without modifying the test file".

## 6 · Human in the loop: permission and approval systems

- **Claude Code permission modes** https://code.claude.com/docs/en/permission-modes:
  - `default` (Manual): "stops and asks you before most actions that edit files, run shell commands, or reach the network".
  - `acceptEdits`: "Reads, file edits, and common filesystem commands".
  - `plan`: "Reads, plus classifier-approved commands when auto mode is available".
  - `auto`: "Everything, with background safety checks".
  - `dontAsk`: "anything that would prompt is denied"; for "Locked-down CI and scripts".
  - `bypassPermissions`: "Isolated containers and VMs only".
- **Auto mode:** "A separate classifier model reviews actions before they run and blocks the ones it judges risky".
  - Warning: "Auto mode reduces permission prompts but does not guarantee safety".
  - It pauses after the classifier blocks "3 times in a row or 20 times total".
  - Default: "With Claude Code v2.1.283 or later, it's the built-in starting permission mode for interactive terminal and VS Code sessions. On earlier versions, it's the built-in starting permission mode only on Pro, Max, Ultra, and Team plans." `claude -p` and Agent SDK runs still start in Manual (v2.1.302+) https://code.claude.com/docs/en/how-claude-code-works, https://code.claude.com/docs/en/permission-modes The plan rollout began on 2026-08-14 (§12.4).
  - The best-practices page: "your \"never\" rules belong in deny rules or hooks".
- **Codex** https://learn.chatgpt.com/docs/agent-approvals-security:
  - Sandbox modes `read-only`, `workspace-write` and `danger-full-access` ("No sandbox; no approvals (not recommended)").
  - Approval policies `on-request`, `never` and `granular`. "`approval_policy = "untrusted"`" is no longer supported.
  - "By default, the agent runs with network access turned off".
  - Cloud: "Secrets configured for cloud environments are available only during setup and are removed before the agent phase starts."
- **GitHub Copilot cloud/coding agent:** see §8. The human gate is structural: it cannot approve or merge its own PR.
- **Evidence that humans still matter:** in 9,799 human-reviewed closed agent PRs, "Among merged PRs, 15.4% required explicit reviewer involvement through feedback or direct commits". Of the rejected PRs, only 35.7% showed clear agent failures, 31.2% failed on workflow constraints, and 33.1% had no visible rationale. So "rejection outcomes substantially overstate agent error" (Peralta et al., arXiv 2605.22534, MSR 2026) https://arxiv.org/abs/2605.22534

## 7 · AI code review

- **Copilot code review:**
  - GitHub blog (Ria Gopu and David Apirian, 2026-03-05): "more than one in five code reviews on GitHub"; "In 71% of the reviews, Copilot code review surfaces actionable feedback. In the remaining 29%, the agent says nothing at all"; "More than 12,000 organizations" run it on every PR; "about 5.1 comments per review". No precision figure is given, only relative changes (+8.1% positive feedback after the agentic redesign) https://blog.github.com/ai-and-ml/github-copilot/60-million-copilot-code-reviews-and-counting/
  - **Changed in 2026 (memory was wrong):** "When Copilot approvals are enabled … Copilot can submit an approving review that satisfies your repository's required-approval rule". By default, "Copilot's reviews do not count toward required approvals". Also: "Copilot is not guaranteed to spot all problems" https://docs.github.com/en/copilot/concepts/agents/code-review
- **Claude Code Review** (2026-03-09):
  - "The agents look for bugs in parallel, verify bugs to filter out false positives, and rank bugs by severity".
  - Anthropic internal numbers: "Before, 16% of PRs got substantive review comments. Now 54% do"; on PRs over 1,000 lines, "84% get findings, averaging 7.5 issues"; "less than 1% of findings are marked incorrect".
  - In the March research preview: about 20 min and "$15–25" per review. Since GA (2026-10-15): "most reviews now finish in 6 to 10 minutes, down from about 20 in research preview" https://claude.com/changelog/code-review-generally-available. "It won't approve PRs." (Code Review itself; Claude Approvals can, §12.12.)
  - Source: https://claude.com/blog/code-review
  - The <1% figure is a self-report from engineers' marks. It measures something closer to precision and says nothing about recall.
- **Independent field study:** Cihan et al., "Automated Code Review In Practice" (ICSE 2025 SEIP):
  - About 238 practitioners across ten projects; "73.8% of automated comments were resolved".
  - But "the average pull request closure duration increased from five hours 52 minutes to eight hours 20 minutes".
  - Drawbacks: "faulty reviews, unnecessary corrections, and irrelevant comments".
  - Source: https://arxiv.org/abs/2412.18531
- **Benchmarks:** the vendor-run benchmarks disagree. GitHub's ReviewBench puts Copilot first; Martian and AIMultiple put CodeRabbit near the top; Augment's puts Augment first. All of these were seen only via search snippets and secondary coverage, and each is run by an interested party. **No neutral precision/recall figure** for these tools was found.
- **Pitfall** (Anthropic best practices): "A reviewer that's asked to find problems will always find *something*. If you fix every finding, you end up with extra abstraction layers".

## 8 · CI/CD quality gates for agent PRs

- **GitHub's built-in mitigations for the Copilot cloud agent** https://docs.github.com/en/copilot/concepts/agents/cloud-agent/risks-and-mitigations:
  - It "only has the ability to push to a single branch".
  - It "cannot mark its pull requests as 'Ready for review' and cannot approve or merge a pull request".
  - It "Prevents the user who asked Copilot cloud agent to create a pull request from approving it".
  - "By default, workflows are not triggered until Copilot cloud agent's code is reviewed".
  - Internet access is restricted.
  - GitHub "filters hidden characters before passing user input".
  - "CodeQL is used to identify code security issues", secret scanning runs, and new dependencies are checked "against the GitHub Advisory Database for malware advisories".
- **Runtime:** sessions on GitHub Actions have "a maximum execution time of 59 minutes". "A ruleset or branch protection rule can prevent Copilot from creating or updating pull requests". "Review and test the output before using it in production" https://docs.github.com/en/copilot/concepts/agents/coding-agent/about-coding-agent
- **DORA AI Capabilities Model** (2025-09-24):
  - "Working in small batches, a long-standing DORA principle, is especially powerful in an AI-assisted environment".
  - "frequent commits amplify AI's positive influence on individual effectiveness, while the frequent use of rollback features boosts the performance of AI-assisted teams".
  - Source: https://cloud.google.com/blog/products/ai-machine-learning/introducing-doras-inaugural-ai-capabilities-model
- **Harness-side gates:** a `Stop` hook as the in-session gate and CI as the merge gate (Anthropic best practices, §5). Provenance: SLSA v1.2 Source track (`sdlc-research.md` §0.5).

## 9 · Measured evidence

- **DORA 2025, "State of AI-assisted Software Development"** (Google blog, Ryan J. Salva, 2025-09-23; "nearly 5,000 technology professionals"):
  - "AI adoption among software development professionals has surged to 90%"; 65% rely heavily on it; a median of two hours a day.
  - "Over 80%" report enhanced productivity; 59% report a positive effect on code quality.
  - Trust: 24% trust it "a great deal"/"a lot"; 30% trust it "a little"/"not at all".
  - AI is a "mirror and a multiplier".
  - Source: https://blog.google/technology/developers/dora-report-2025/
  - Year in review (2026-01-07): "AI improves throughput, but often at the cost of stability if your foundation isn't solid" https://dora.dev/insights/dora-2025-year-in-review/
  - The full PDF was too large to fetch (over 10 MB), so these are DORA's and Google's own summary pages. The page also gives the earlier DORA figure: "a 25% increase in AI adoption is associated with a 1.5% decrease in delivery throughput" and "a 7.2% decrease in delivery stability" https://dora.dev/ai/gen-ai-report/report/ That comes from the Accelerate State of DevOps 2024 report (this page gives no year); do not attribute it to the 2025 report.
- **METR RCT** (2025-07-10):
  - 16 experienced developers, 246 issues on their own large OSS repos: "they take 19% longer to complete issues".
  - The developers had expected a 24% speedup and afterwards believed they were "sped up by 20%".
  - METR's own caveats: "a snapshot of early-2025 AI capabilities"; "These results are out of date."
  - Source: https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/
- **METR follow-up** (2026-02-24):
  - 10 returning plus 47 new developers.
  - Returning developers: "-18% with a confidence interval between -38% and +9%". New developers: "-4% … between -15% and +9%" (negative means speedup).
  - "30% to 50% of developers told us that they were choosing not to submit some tasks". The estimate is "likely a bad proxy for the real productivity impact"; the study is being redesigned.
  - Source: https://metr.org/blog/2026-02-24-uplift-update/
  - A METR self-report survey (349 workers, Feb–Apr 2026) found median value uplift of 1.4x–2x. METR warns "survey results are not necessarily grounded in reality" https://metr.org/blog/2026-05-11-ai-usage-survey/ (opened in the review pass; details in agentic-innovation-2026.md §8).
- **Stack Overflow Developer Survey 2025** https://survey.stackoverflow.co/2025/ai:
  - "84% of respondents are using or planning to use AI tools".
  - "More developers actively distrust the accuracy of AI tools (46%) than trust it (33%)"; "3%" highly trust it.
  - Top frustration: "AI solutions that are almost right, but not quite" (66%); "Debugging AI-generated code is more time-consuming" (45%).
  - AI agents at work: 14.1% daily, 9% weekly, 37.9% don't plan to use them.
- **Veracode 2025 GenAI Code Security Report** (press release 2025-07-30):
  - "80 curated coding tasks", "more than 100 large language models".
  - Vulnerabilities "in 45 percent of cases". Java has "a security failure rate over 70 percent"; Python, C# and JavaScript "between 38 percent and 45 percent".
  - XSS and log injection failed in "86 percent and 88 percent of cases".
  - "larger models do not perform significantly better than smaller models".
  - Source: https://www.veracode.com/press-release/ai-generated-code-poses-major-security-risks-in-nearly-half-of-all-development-tasks-veracode-research-reveals/
  - Caveats: Veracode sells AppSec tools. These are single-shot generation tasks, not agent loops with scanners.
- **Agent PRs on GitHub:**
  - Li, Zhang & Hassan, "The Rise of AI Teammates in SE 3.0" (arXiv 2507.15003, 2025-07-20), the AIDev dataset: "over 456,000 pull requests by five leading agents" across 61,000 repos. "although agents often outperform humans in speed, their PRs are accepted less frequently" https://arxiv.org/abs/2507.15003
  - Pinna et al. (arXiv 2602.08915, MSR'26), 7,156 PRs:
    - Documentation PRs are accepted at 82.1% against 66.1% for features, a gap that "exceeds typical inter-agent variance for most tasks".
    - Codex ranges from 59.6% to 88.6% across categories.
    - Claude Code leads documentation (92.3%) and features (72.6%); Cursor leads fixes (80.4%).
    - "No single agent" is best.
    - Source: https://arxiv.org/abs/2602.08915
  - A second paper (Rahman et al., arXiv 2602.02345; search snippet only) reports Copilot at 0.45 and Codex at 0.83 on a different subset. The numbers are **not comparable** across papers.
  - Peralta et al. 2026 (§6): rejection ≠ agent error.

## 10 · The LinkedIn post: "8 layers of Quality for AI coding Agents (Claude / Codex)"

| # | Layer as posted | Verdict | Why (source) |
|---|---|---|---|
| 1 | AI agent as primary interface | **Partly** | The vendors frame it this way: "orchestrating agents that write code" (Anthropic trends report), "no manually-written code" (OpenAI harness engineering). Usage is not there yet: 14.1% use agents daily and 37.9% don't plan to (Stack Overflow 2025). |
| 2 | Harness: engineer, planner, executor, validator | **Supported** | Anthropic's planner/generator/evaluator harness; "Separating the agent doing the work from the agent judging it proves to be a strong lever". Caveats: "over 20x more expensive", and "finding the simplest solution possible" (§3). |
| 3 | Spec-driven development | **Partly** | Real tools (Spec Kit 147K+ stars, Kiro). No controlled evidence of better outcomes. Böckeler: "sledgehammer to crack a nut", and the agent did not "follow all the instructions" (§2). |
| 4 | Context management, "I prefer Google OKF" | **Partly** | Context management is strongly supported (AGENTS.md 60k+ projects, Agent Skills, CLAUDE.md guidance). OKF is real (Google Cloud, June 2026, v0.3) but built for data and metadata knowledge and pre-1.0. Not the standard for coding-agent context (§4). |
| 5 | Testing: TDD, unit, integration, e2e | **Supported** | "Give Claude something it can run that comes back pass or fail"; testing tools "dramatically improved performance"; e2e via Playwright in Anthropic's harness. Benchmark evidence that tests help (Mathews & Nagappan). Pitfall: flawed tests (SWE-bench Verified audit) (§5). |
| 6 | Human in the loop | **Supported, but not per action** | Humans still matter at the plan and PR: Copilot cannot approve its own PR; 15.4% of merged agent PRs needed reviewer involvement (§6); plan approvals are rejected 39% of the time. Per-action approval is weak: users approve 93–97% of prompts, and in a vendor-run test humans caught 13.6% of planted dangerous commands against 89% for the classifier (§12.3–12.4). Skill risk: learners using AI scored 17 points lower on a quiz, 50% vs 67% (§12.5). New since 2026-11-23: Claude Approvals (beta) lets an agent give the approving review under a policy file in the repo (§12.12). |
| 7 | AI audit incl. GitHub Copilot PR reviews | **Partly** | Widely used (more than 1 in 5 GitHub reviews; 71% actionable, per GitHub). No neutral precision/recall. A field study found 73.8% of comments resolved, but PR closure time rose from 5 h 52 min to 8 h 20 min. Copilot can now *approve* when enabled, so keep a human approval required (§7). |
| 8 | CI/CD and QA gates | **Supported** | GitHub holds workflows until review and runs CodeQL, secret scanning and dependency checks on agent PRs; DORA: small batches and version control amplify AI's benefit (§8). |
| — | "Smaller teams, reduce time and costs" | **Partly / not generalizable** | Vendor self-reports: OpenAI, 3 engineers, about 1,500 PRs, "about 1/10th the time", but "should not be assumed to generalize without similar investment". Counter-evidence: METR −19% (early 2025), and the 2026 follow-up is inconclusive; DORA reports throughput up "at the cost of stability"; the harness cost 20x. No independent study shows team-size reduction. |

Missing from the post: **security** (Veracode 45%, prompt injection, sandboxing §12.2–12.3) and **architecture guardrails** (§11). Both have stronger primary support than layer 4's OKF choice.

## 11 · Architecture

**(a) How vendors describe the architecture of agentic coding systems**

- **The single agent loop (Claude Code):** "gather context, take action, and verify results". "The agentic loop is powered by two components: models that reason and tools that act". Skills, MCP, hooks and subagents "form a layer on top of the core agentic loop".
  - Execution runs Local, in the Cloud ("Anthropic-managed VMs, or self-hosted environments"), or via Remote Control.
  - Checkpoints "only cover file changes"; "Actions that affect remote systems … can't be checkpointed".
  - Source: https://code.claude.com/docs/en/how-claude-code-works
- **Orchestrator/subagents (Anthropic multi-agent research system, 2025-06-13):**
  - "uses a multi-agent architecture with an orchestrator-worker pattern".
  - It "outperformed single-agent Claude Opus 4 by 90.2% on our internal research eval".
  - "multi-agent systems use about 15× more tokens than chats".
  - It is weaker for code: "most coding tasks involve fewer truly parallelizable tasks than research".
  - Source: https://www.anthropic.com/engineering/multi-agent-research-system
- **Multi-agent review (Claude Code Review):** parallel finders, then verifiers that filter false positives, then a ranker (§7).
- **Codex (OpenAI):** each task runs "in its own cloud sandbox environment, preloaded with your repository". At launch, "internet access is disabled" during the task; AGENTS.md guides it (2025-05-16) https://openai.com/index/introducing-codex/ Secrets are removed "before the agent phase starts" (§6).
- **GitHub Copilot coding/cloud agent:** it "can research a repository, plan changes, and implement them in the background". It works on one branch, with one PR per task. Sessions run on GitHub Actions, up to 59 minutes https://docs.github.com/en/copilot/concepts/agents/coding-agent/about-coding-agent The guardrails are in §8.

**(b) Keeping architecture decisions in an agentic workflow**

- **ADRs:** Michael Nygard (2011-11-15): "An architecture decision record is a short text file in a format similar to an Alexandrian pattern". It has Title, Context, Decision, Status and Consequences, kept "in the project repository under doc/arch/adr-NNN.md" https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions Because ADRs live in the repo, an agent can read them like code. That is an inference; no vendor doc says "write ADRs for agents".
- **Architecture docs as agent context (OpenAI, 2026-02-11):**
  - The AGENTS.md is a ~100-line "map", and docs/ is "the system of record". Its layout includes design docs and ARCHITECTURE.md (search snippet).
  - Layering rule: "code can only depend 'forward' through a fixed set of layers (Types → Config → Repo → Service → Runtime → UI)".
  - "These constraints are enforced mechanically via custom linters (Codex-generated, of course!) and structural tests."
  - Source: https://openai.com/index/harness-engineering/
- **Path-scoped rules (Claude Code):** rules in `.claude/rules/` with a `paths:` filter load "only … when Claude is actually working there" https://code.claude.com/docs/en/best-practices
- **Mechanical dependency rules:**
  - import-linter "allows you to impose constraints on the imports between your Python modules". Its contracts are Layers ("Enforce a 'layered architecture'"), Forbidden and Independence https://import-linter.readthedocs.io/en/stable/
  - dependency-cruiser: "Validate and visualise dependencies. With your rules." It covers JS and TS https://github.com/sverweij/dependency-cruiser
- **Why mechanical:** the same deterministic/non-deterministic split as §3. A layering rule in AGENTS.md is followed "usually"; a linter in CI fails every time. This is our application of Anthropic's rule, and it matches OpenAI's practice above.

## 12 · Anthropic sources the first pass missed

All opened on 2026-12-09; quotes are verbatim **as of 2026-12-09**. The fetch tool returns quotes of at most ~125 characters, so long sentences appear as fragments joined by "…". All numbers are Anthropic's own unless marked.

1. **Effective context engineering for AI agents** (Applied AI team, 2025-09-29) https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
   - Agents: "LLMs autonomously using tools in a loop". Context engineering is "the set of strategies for curating and maintaining the optimal set of tokens".
   - "LLMs have an “attention budget” that they draw on when parsing large volumes of context." Context rot: "as the number of tokens in the context window increases … the model’s ability to accurately recall information from that context decreases." So "good context engineering means finding the smallest possible" set of high-signal tokens.
   - Just in time: "Rather than pre-processing all relevant data up front, agents built with the “just in time” approach maintain lightweight identifiers".
   - "Compaction is the practice of taking a conversation nearing the context window limit, summarizing its contents," and restarting from the summary. "Structured note-taking, or agentic memory, is a technique where the agent regularly writes notes persisted to memory".
   - "Sub-agent architectures provide another way around context limitations." Each sub-agent "returns only a condensed, distilled summary of its work (often 1,000-2,000 tokens)".
   - **Changes:** gives the *reason* behind §4's "keep CLAUDE.md short" (a finite attention budget, not style) and behind §3's subagents and §2's fresh session after SPEC.md. Strengthens the context half of layer 4; the OKF half is unchanged.
2. **Beyond permission prompts: making Claude Code more secure and autonomous** (David Dworken, Oliver Weller-Davies, 2025-10-20) https://www.anthropic.com/engineering/claude-code-sandboxing
   - "In our internal usage, we've found that sandboxing safely reduces permission prompts by 84%."
   - "Filesystem isolation, which ensures that Claude can only access or modify specific directories." "Network isolation, which ensures that Claude can only connect to approved servers."
   - "effective sandboxing requires both filesystem and network isolation." "Without network isolation, a compromised agent could exfiltrate sensitive files like SSH keys; … without filesystem isolation, a compromised agent could easily escape the sandbox".
   - **Changes:** adds the boundary layer that §6 lacked: Claude Code now has an OS sandbox like Codex's, not only prompts and a classifier. Supports the "security is missing" note under §10.
3. **How we contain Claude across products** (McGuinness, Grace, De Jonghe, Eaton, Ribbink, 2026-05-25) https://www.anthropic.com/engineering/how-we-contain-claude
   - "Our telemetry showed users approved roughly 93% of permission prompts." "The more approvals a user sees, the less attention they pay to each," and "approval fatigue showed up within weeks."
   - "Rather than supervising what the agent does, we supervise what it's able to do by enforcing access boundaries". "Design for containment at the environment layer first, then steer behavior at the model layer." "The deterministic boundary is what gets hit when everything probabilistic misses."
   - "experienced users auto-approve roughly twice as often as new users".
   - **Changes:** weakens layer 6 as *per-action* approval and supports §3's deterministic-first rule from the security side.
4. **How we built Claude Code auto mode** (John Hughes, 2026-03-25) https://www.anthropic.com/engineering/claude-code-auto-mode
   - "Manual prompts sit in the middle, and in practice users accept 93% of them anyway." "Over time that leads to approval fatigue, where people stop paying close attention to what they're approving."
   - How it works: "The classifier runs in two stages: a fast single-token filter (deciding 'yes' to block or 'no' to allow)"; "if it flags, stage 2 re-evaluates the same input with chain-of-thought reasoning to reduce false positives." "The classifier sees only user messages and the agent's tool calls"; "We strip assistant text so the agent can't talk the classifier into making a bad call."
   - Blocks, for example: "Cause irreversible loss by force-pushing over history"; "Skip safeguards on shared infrastructure by pushing directly to main". Other examples: credential hunting, public Gists, deploy retries with a skip-verification flag.
   - Measured (post's table): false positives 0.4% on real traffic (n = 10,000); false negatives 17% on real overeager actions (n = 52) and 5.7% on synthetic exfiltration (n = 1,000). "The 17% false-negative rate on real overeager actions is the honest number." "It is not a drop-in replacement for careful human review on high-stakes infrastructure."
   - **Default, reconciled with §6:** the post names no version. **Auto mode is now the default in Claude Code** (Conner Phillippi, 2026-08-07, updated 2026-10-22) https://claude.com/blog/auto-mode-default-in-claude-code: "Starting on August 14, new sessions on Pro, Max, and Team plans will run in auto mode" (Ultra listed separately; the post said Enterprise would follow. The permission-modes docs now say "on Team and Enterprise, auto mode is available by default"). The docs then made it version-based: v2.1.283+ for interactive terminal and VS Code sessions (§6, now quoted exactly). The same post: "users approve 97% of permission prompts in Claude Code"; plan approvals: "users reject 39% of them"; "human review caught just 13.6% of dangerous commands, while auto mode caught 89%" (1,053 paid testers in a study environment, one planted dangerous command each); humans "blocked about 17% of dangerous commands early in a session, dropping to about 5% after 50 or more prior prompts"; "auto mode users ship about 25% more PRs" (Teams & Enterprise adopters, not controlled).
   - **Changes:** §6's "default" line was right in substance but incomplete (fixed). Layer 6 verdict reworded: the human is valuable at the plan and PR, weak at the per-command prompt. The 93% (March, May) and 97% (August) approval figures are both Anthropic's, from different periods.
5. **How AI assistance impacts the formation of coding skills** (Judy Hanwen Shen, Alex Tamkin, 2026-01-29) https://www.anthropic.com/research/AI-assistance-coding-skills; paper "How AI Impacts Skill Formation", arXiv 2601.20245 (v1 2026-01-28, v3 2026-11-23) https://arxiv.org/abs/2601.20245
   - Design: "In a randomized controlled trial, we examined 1) how quickly software developers picked up a new skill"; the skill was the Trio async library. n: "We recruited 52 (mostly junior) software engineers".
   - Speed: "about 23 minutes with AI versus about 25 without (p = 0.391)". Abstract: "without delivering significant efficiency gains on average."
   - Quiz: "the AI group averaged 50% on the quiz, compared to 67% in the hand-coding group" ("Cohen's d=0.738, p=0.01"); "The largest gap in scores between the two groups was on debugging questions".
   - Styles: delegation, progressive reliance and iterative AI debugging averaged "less than 40%"; "High-scoring interaction patterns" (65%+) were "Generation-then-comprehension," "Hybrid code-explanation," and "Conceptual inquiry." Abstract: three of six patterns "involve cognitive engagement … and preserve learning outcomes".
   - Limits: "Our sample was relatively small, and our assessment measured comprehension shortly after the coding task." Mostly junior engineers, one library, one session.
   - **Changes:** a new layer 6 cost not in §6: a human who delegates fully may lose the skill needed to review (§5's "you are the test suite", §7's review). Consistent with METR (§9): no significant speedup.
6. **Anthropic Economic Index: AI's impact on software development** (2025-04-28) https://www.anthropic.com/research/impact-software-development
   - "79% of conversations on Claude Code were identified as “automation”" against "only 49% of Claude.ai conversations". Feedback-loop patterns "were nearly twice as common on Claude Code (35.8% of interactions) as Claude.ai (21.3%)."
   - Limits: "Our dataset likely captures early adopters."; "We only studied what developers delegate to AI—not how they ultimately use AI outputs in their codebase".
   - **Agentic coding and persistent returns to expertise** (Hitzig et al., 2026-06-16) https://www.anthropic.com/research/claude-code-expertise: "people make about 70% of the planning decisions but only 20% of the execution decisions"; "19% of sessions where the user appears to be a novice end abandoned, against 5-7% for everyone else"; caveat "we cannot measure real-world outcomes".
   - **Changes:** supports layer 1 (agent as primary interface) for Claude Code users, and §1's "implementer to orchestrator". The expertise result fits §12.5: the human's judgment is the input that matters. Usage data, not outcome data.
7. **Demystifying evals for AI agents** (Grace, Hadfield, Olivares, De Jonghe, 2026-01-09) https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
   - "A task (a.k.a problem or test case) is a single test with defined inputs and success criteria." "Each attempt at a task is a trial." "A grader is logic that scores some aspect of the agent’s performance."
   - "Capability or “quality” evals ask, “What can this agent do well?”" "Regression evals ask, “Does the agent still handle all the tasks it used to?”"
   - pass@k "measures the likelihood that an agent gets at least one correct solution in k attempts"; pass^k "measures the probability that all k trials succeed."
   - "it’s often better to grade what the agent produced, not the path it took." "You won't know if your graders are working well unless you read the transcripts and grades from many trials."
   - **Changes:** gives §5 and §9 vocabulary for checking the harness itself. pass^k is the right reading for a CI gate (every run must pass). Supports layer 5.
8. **How AI is transforming work at Anthropic** (Huang et al., 2025-12-02) https://www.anthropic.com/research/how-ai-is-transforming-work-at-anthropic
   - "We surveyed 132 Anthropic engineers and researchers"; 53 interviews; "200,000 internal transcripts from Claude Code from February and August 2025."
   - "Employees self-report using Claude in 60% of their work and achieving a 50% productivity boost" (59% in the body); "27% of Claude-assisted work consists of tasks that wouldn't have been done otherwise"; they can "fully delegate" 0-20% of their work; "the 67% increase in merged pull requests … per engineer per day".
   - Caveats: "these self-reports should be taken with a grain of salt."; "they had to do more debugging and cleanup of Claude's code"; worry about "skills atrophying as [they] delegate more".
   - **How Anthropic teams use Claude Code** (2025-07-24) https://claude.com/blog/how-anthropic-teams-use-claude-code: anecdotes only, e.g. "an 80% reduction in research time"; one team builds visualizations "without understanding the code themselves". No error or quality data.
   - **Changes:** the "smaller teams" row in §10 gains one more vendor self-report, not independent evidence. The 0-20% "fully delegate" figure supports keeping layer 6.
9. **Building agents with the Claude Agent SDK** (Thariq Shihipar, 2025-09-29; now redirects to claude.com) https://claude.com/blog/building-agents-with-the-claude-agent-sdk
   - "gather context -> take action -> verify work -> repeat." Idea: "give your agents a computer, allowing them to work like humans do."
   - "The best form of feedback is providing clearly defined rules for an output, then explaining which rules failed and why." "visual feedback (in the form of screenshots or renders) can be helpful." LLM as judge: "This is generally not a very robust method, and can have heavy latency tradeoffs".
   - **Changes:** ranks verification: rules (tests, linters) first, screenshots second, LLM judge last. Supports §5, §11's mechanical rules, and the caution in §7.
10. **Writing effective tools for agents — with agents** (Ken A, 2025-09-11) https://www.anthropic.com/engineering/writing-tools-for-agents
    - "More tools don't always lead to better outcomes." "We recommend building a few thoughtful tools targeting specific high-impact workflows".
    - "For Claude Code, we restrict tool responses to 25,000 tokens by default." Errors should "clearly communicate specific and actionable improvements, rather than opaque error codes or tracebacks".
    - **Changes:** applies to hooks and MCP servers in §3–4: a hook's error message is the agent's next prompt, so it should say how to fix the call.
11. **Other 2026 posts not yet in this file** (engineering index and claude.com, read 2026-12-09):
    - Building a C compiler with a team of parallel Claudes (Nicholas Carlini, 2026-02-05) https://www.anthropic.com/engineering/building-c-compiler: "it's important that the task verifier is nearly perfect, otherwise Claude will solve the wrong problem."
    - Quantifying infrastructure noise in agentic coding evals (2026-02-05) https://www.anthropic.com/engineering/infrastructure-noise: "the gap between the most- and least-resourced setups on Terminal-Bench 2.0 was 6 percentage points".
    - An update on recent Claude Code quality reports (2026-04-23) https://www.anthropic.com/engineering/april-23-postmortem: "We will run a broad suite of per-model evals for every system prompt change to Claude Code."
    - Running an AI-native engineering org (talk summary, 2026-06-03) https://claude.com/resources/articles/running-an-ai-native-engineering-org: "Verification, code review, and security took their place."
    - How Anthropic secures its AI-native SDLC (Jason Clinton, 2026-07-21) https://claude.com/blog/how-anthropic-secures-its-ai-native-software-development-lifecycle: "Claude authors about 80% of the code merged into our codebase today."; "a risk-weighted sample is reviewed by humans."; "More than half of all code is being merged by our internal version of Claude Tag".
    - Code Review is now generally available (2026-10-15) https://claude.com/changelog/code-review-generally-available: "Code Review has left research preview."; "admins choose Quick, Standard (the default), or Deep for each repository."
    - The enterprise guide to securing coding agents (2026-11-23) https://claude.com/resources/articles/enterprise-guide-to-securing-coding-agents: "Automated security review with a person approving high-risk changes."
    - Listed on the engineering index but not read: "Scaling Managed Agents" (2026-04-08), "Redesigning source control at Anthropic" (2026-10-13), "The components of agent memory" (2026-11-06).
    - **Changes:** the full sentence reads "More than half of all code is being merged by our internal version of Claude Tag while human engineers focus on directing, setting intent, and owning final approval." It is a share of code, not of PRs, and humans keep final approval, with a risk-weighted sample reviewed. A partial counterpoint to §7's per-PR human approval; vendor practice, no published defect data.

### 12.12 · Added after the freshness review (2026-12-09)

- **Claude Ship** (2026-11-23) https://claude.com/blog/introducing-claude-ship: Code Review GA, PR Steward (beta) and Claude Approvals (beta). "Claude Approvals applies an approval policy that the team writes as a file in the repository."; "we recommend enabling this first in observe-only mode to build confidence before configuring branch protection". **Changes §6–§8:** an agent can now give the approving review, under a policy the team writes.
- **Migrating the Messages API to Rust** (2026-11-25) https://www.anthropic.com/research/migrating-api-to-rust: "Verification, not generation, had become the bottleneck."; the port "passed about 98% of its tests in April, yet only about a quarter of inputs matched on production traffic"; an audit found "more than 100 weakened assertions". **Confirms §5:** agents weaken tests, and a production oracle beats a test suite.
- **GitHub Octoverse 2026** (2026-10-28) https://github.blog/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/: "By September 2026, more than 40% of pull requests on GitHub started with an agent's first draft, up from 17% in March." GitHub's own telemetry; detected agents only. **Updates §1 and §9:** the adoption figures from 2025 surveys are now outrun.
- **Claude Code Code Mode** (experimental, about 2026-11-12) https://code.claude.com/docs/en/code-mode: "Code Mode is experimental and off by default."; in auto mode "the classifier reviews each piece of code before it runs, not each tool call". **Matters for §3:** hooks that match single tool calls see less.
- Source of these four: an independent freshness review opened each page on 2026-12-09; the Claude Ship, Octoverse and Rust figures were also confirmed by separate searches.

**Corrections** (existing quotes re-checked on 2026-12-09):

- §1: "from implementer to orchestrator" is a heading, "Role transformation: From implementer to orchestrator". Requoted.
- §6: the auto-mode default line was incomplete. It now quotes the docs (v2.1.283+ for interactive terminal and VS Code; plan-based before that; `claude -p` and SDK start in Manual).
- §6: the best-practices quote uses double quotes around "never"; fixed.
- No other misquote found. Re-checked verbatim: §2 SPEC.md; §3 all three engineering posts, subagents, hooks, plan mode, best practices; §4 CLAUDE.md lines and the Agent Skills post; §5 best practices; §6 all permission-mode rows (the `default` quote is from the prose, not the table); §7 Code Review (the "about 20 min" is the page's "around 20 minutes"); §11 how-it-works, multi-agent research, path-scoped rules.

# What a careful page could claim

- "Adoption is near-universal but trust is low: 90% of DORA 2025 respondents use AI. In the Stack Overflow 2025 survey, 46% distrust AI accuracy and only 3% highly trust it." (DORA 2025; SO 2025)
- "In the one randomized trial with experienced open-source developers (METR, early 2025), AI use made tasks take 19% longer, while the developers believed it made them 20% faster. METR's 2026 follow-up could not produce a reliable new estimate." (METR 2025, 2026)
- "DORA finds that AI raises delivery throughput, but often at the cost of stability unless the foundations are solid. Frequent commits amplify AI's positive effect, small batches are 'especially powerful', and version control is 'more crucial than ever'." (DORA 2025 year in review; AI Capabilities Model)
- "In Veracode's 2025 test of 100+ models on 80 tasks, 45% of cases produced code with security flaws, and bigger models did not do better." (Veracode 2025)
- "Agent PRs are merged less often than human PRs. In one MSR'26 study, acceptance differs more by task type (82% for docs against 66% for features) than between agents, for most tasks." (Li et al. 2025; Pinna et al. 2026)
- "The vendors converge on the same controls: give the agent a check it can run, judge its work with a separate agent or human, and put must-never rules in hooks, permissions and CI rather than in prompts." (Anthropic docs and engineering posts; GitHub docs; OpenAI)
- "Approving every command is a weak control. Claude Code users approve 93–97% of permission prompts, and in Anthropic's own test humans caught 13.6% of planted dangerous commands, against 89% for the auto-mode classifier. Anthropic puts the human at the plan and the pull request, and the hard limits in a sandbox." (Anthropic engineering 2026; auto-mode post 2026-08; vendor numbers)
- "In Anthropic's randomized trial (52 mostly junior engineers learning a new library), AI gave no significant speedup but quiz scores 17 points lower (50% against 67%). Learners who asked for explanations or conceptual help kept their scores." (Shen & Tamkin 2026)
- "Context is a budget: model recall drops as the context grows, so agents should load files just in time and hand work to sub-agents that return short summaries." (Anthropic context engineering 2025)
- "'Agentic Development Lifecycle' is an informal term. Anthropic calls the new cycle the 'agentic SDLC' and AWS calls it 'AI-DLC'. No standards body defines it." (§1)

# Open / unverified

- No primary source found that defines "Agentic Development Lifecycle" (spelled out). (The LinkedIn claim that Anthropic says "AI-native SDLC" is confirmed by the Clinton post, §12.)
- The body of the AWS AI-DLC blog post (navigation only when fetched). Kiro's EARS usage on current pages.
- Spec Kit 1.0.0 release (search snippet only).
- Codex hook, subagent and skill equivalents in primary docs (not researched in depth).
- The full DORA 2025 PDF (too large to fetch): any effect sizes beyond the summary pages.
- Rahman et al. (2602.02345): search snippet only.
- Neutral precision/recall for Copilot code review, CodeRabbit or Claude Code Review: none found. All the benchmarks are vendor-run.
- Any controlled study showing that spec-driven development or AI code review lowers production defect rates: none found.
- Any independent evidence that agentic workflows shrink team size: none found. Only vendor case studies.
- Independent replication of the auto-mode figures (13.6% against 89%, 17% false negatives): none; all are Anthropic-run or Anthropic-commissioned. Defect data for Anthropic's sampled-approval merge process: none published.
- The full abstract of arXiv 2601.20245 was read only as fragments (fetch quote limit). Three 2026 engineering posts listed in §12.11 were not read.

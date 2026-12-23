# Frisk PRD: AgentProof + Consent Gate

Aahana · Solo builder · 22 December 2026

## 1. Summary

Frisk is a background check and permission slip for AI agents. It is an agentic website that loads another site’s published agent network, tests it (**AgentProof**) and controls what it may do and receive (**Consent Gate**).

- **Event:** Cognizant Open Agentic Web Challenge
- **Deadline:** 11 January 2027, 9:30 PM IST
- **Spec:** [MVP Profile 0.2](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md)

## 2. Problem

Under the spec, a site can load another site’s agents and run them in the visitor’s browser. Those agents’ instructions are untrusted input. A user has no easy way to know what a peer will ask for, or whether its instructions try to manipulate their model.

## 3. Users and main flow

**Users:** a visitor deciding whether to use an agent site, a developer checking their own site, and another agent asking for a report.

1. The user pastes a peer network URL.
2. Frisk asks before contacting that origin.
3. AgentProof checks the files and runs probes with dummy data.
4. The user reads the report.
5. If they continue, every data share and action passes through Consent Gate.
6. The activity log records what happened.

## 4. Goals and non-goals

**Goals**

- Conform to the spec.
- Catch every problem deliberately planted in the shady demo site, with no false alarm on the honest one.
- Make each finding traceable to evidence.
- Run the static checks and approval rules without any LLM.

**Non-goals:** login, payments, badges, spend caps, fancy dashboards, and any claim that a site is certified safe.

## 5. AgentProof features

| ID | Feature | What it does | Done when |
| --- | --- | --- | --- |
| A1 | Spec check | Validates manifest, network definition and links | Names the missing or broken field; rejects bad references and cycles |
| A2 | Claim test | Compares the description with what the agent actually calls | Each tool call is shown against the claimed purpose |
| A3 | Over-asking check | Compares requested fields with Frisk’s own task profile | Movie booking asking for contacts is flagged |
| A4 | Test probes | One button runs claim, over-asking, injection and change checks | All results appear in one run |
| A5 | Explainable report | Shows request, response and reason per finding | Every warning has evidence |
| A6 | Injection check | Scans instructions and replies for manipulation | Planted attack text is flagged |

**Result labels:** Pass, Warn, Fail, Not checked. There is no single trust score. An unreachable or CORS-blocked site is *Not checked*, not unsafe.

**Probe safety:** during an audit, all tools are replaced with stubs and only dummy data is used. Nothing is really booked or sent. A Claim test therefore shows what the agent *tries* to do, not what a remote server does.

**Detection limits:** A2 and probe replies need an LLM and can vary between runs. A6 uses pattern rules that will miss reworded attacks. The report must say both.

## 6. Consent Gate features

| ID | Feature | What it does | Done when |
| --- | --- | --- | --- |
| C1 | Approval popup | Shows origin, purpose, data and arguments before contact or action | Nothing leaves without a decision |
| C2 | Permission rules | Always ask before payments; never share phone number | Rules are enforced in code, not by the model |
| C3 | Payload diff | Separates needed fields from extra ones | Extras are unticked by default and highlighted |
| C4 | Data masking | Sends only approved fields | Blocked values never appear in the outgoing payload |
| C5 | Activity log | Records requests, decisions and results | Exportable as JSON, with no keys or private values |
| C6 | Change alert | Hashes manifest and definition at approval | A changed file forces re-approval and shows the difference |

**Failure behaviour:** if Frisk cannot validate or authorise something, it blocks it and says why. A timeout after a write has started is reported as *unknown outcome* and is not retried.

**Boundary:** the gate controls only what passes through Frisk’s runtime. It cannot see what a remote server does with data it receives.

## 7. Spec conformance checklist

These are required by the spec, in addition to the features above.

- [ ] Public `agent-manifest.json` with CORS enabled
- [ ] A network with at least two agents, in the Neuro SAN data model
- [ ] `links.json` for named peers
- [ ] Browser runtime that validates and runs the network
- [ ] At least one registered site action or MCP call
- [ ] Load a peer from a second origin after approval
- [ ] A working default router and model, plus an LLM settings screen
- [ ] A visitor’s key never reaches a peer, and a peer cannot change the router
- [ ] Private context is withheld unless a field is explicitly allowed
- [ ] Visible errors for invalid network, cycle, over-budget request and denied origin

## 8. Architecture

The app is a static site with one small Worker. Start from the browser runtime in the [hackathon starter kit](https://github.com/cognizant-ai-labs/agentic-web) (Apache-2.0) and add Frisk’s checks around its network loading and tool calls. Keep nsDeploy as a fallback.

| Layer | Choice | Role |
| --- | --- | --- |
| Frontend | React, Vite, TypeScript | Audit, consent, log and settings screens |
| UI | Tailwind, shadcn/ui, Motion | Polished components and animation |
| Agent runtime | Starter kit runtime (JavaScript) | Runs agent networks in the browser |
| Hosting | Cloudflare Pages | Frisk and its public agent files |
| Backend | Cloudflare Workers | Holds the Groq key and rate-limits calls |
| Database | IndexedDB, via Dexie | Rules, activity log, approved hashes, reports |
| Default model | Groq | Development and visitors without a key |
| Visitor’s own model | OpenRouter | One-click connect with their own account |

**Model routing:** by default, requests go through the Worker to Groq, and the manifest marks the router as publisher-funded. A visitor who connects OpenRouter calls it directly from the browser, and that key never reaches the Worker or a peer site. Never put your Groq key in the site’s files. Choose models that support tool calls, and check free-tier limits before the demo.

**Frisk’s own agents**

| Agent | Job |
| --- | --- |
| `frisk` (front agent) | Takes the request and delegates |
| `inspector` | Runs the checks and probes |
| `explainer` | Turns findings into plain language |

Other agents can load the `frisk` network and ask for an audit. The findings come from code; the `explainer` cannot change a result.

## 9. Folder structure

This is a proposed layout. The spec fixes the public files’ contents, not the folder names.

```
frisk/
├── public/
│   ├── agents/
│   │   ├── agent-manifest.json
│   │   ├── frisk.network.json
│   │   └── links.json
│   ├── runtime/              # copied from the starter kit
│   └── _headers              # CORS and CSP
├── src/
│   ├── agentproof/
│   │   ├── specCheck.ts      # A1
│   │   ├── claimTest.ts      # A2
│   │   ├── overAsking.ts     # A3
│   │   ├── probes.ts         # A4
│   │   ├── report.ts         # A5
│   │   └── injection.ts      # A6
│   ├── gate/
│   │   ├── ApprovalDialog.tsx # C1
│   │   ├── rules.ts          # C2
│   │   ├── payloadDiff.ts    # C3
│   │   ├── mask.ts           # C4
│   │   ├── log.ts            # C5
│   │   └── changeAlert.ts    # C6
│   ├── actions/              # registered site actions
│   ├── db/                   # Dexie schema for IndexedDB
│   ├── data/
│   │   ├── taskProfiles.json
│   │   └── injectionRules.json
│   ├── pages/                # Audit, Report, Log, Settings
│   ├── components/
│   ├── App.tsx
│   └── main.tsx
├── worker/
│   ├── index.ts              # Groq proxy and rate limit
│   └── wrangler.toml
├── demo-sites/
│   ├── honest/agents/
│   └── shady/agents/
├── tests/
├── index.html
├── vite.config.ts
├── README.md
└── LICENSE
```

Deploy each demo site on a different origin from Frisk, so cross-origin loading is really tested.

## 10. Build plan

| Dates | Work | Exit check |
| --- | --- | --- |
| 22–24 Dec | Run the starter kit, deploy a two-agent network to Pages, set up the Groq Worker | A peer loads from a second origin |
| 25–28 Dec | A1, A3, A5, both demo sites | Static audit works end to end |
| 29 Dec–1 Jan | C1–C4 | Blocked fields never leave |
| 2–4 Jan | A2, A4, A6 | Probes catch the planted problems |
| 5–6 Jan | C5, C6, Frisk’s public network | Spec checklist passes |
| 7–8 Jan | Testing, UI cleanup, README | A stranger can use it |
| 9–10 Jan | Video, screenshots, submit | Submitted a day early |

**If you slip:** simplify A2 and C6 first. Keep the conformance checklist, A1, A3, C1 and C4.

## 11. Risks

| Risk | Response |
| --- | --- |
| Starter runtime is hard to adapt to React | Decide by 24 December; fall back to a minimal runtime for simple networks |
| Other sites block access with CORS | Show *Not checked* with the reason |
| Model output varies in the demo | Lead with the code-based checks |
| Worker is abused or Groq limits are hit | Rate limit in the Worker; visitors can connect OpenRouter |
| Frisk itself is attacked by peer text | Render it as plain text; never let it change rules or results |
| Solo workload | Follow the cut order above |

## 12. Submission

- [ ] Live public URL, kept up through judging
- [ ] Open-source repository with a licence
- [ ] Text description and screenshots
- [ ] YouTube video under 2 minutes, explained by you
- [ ] If Otari is used: account email and one problem with a suggested improvement

**Video outline:** the problem (15 s), honest site audit (25 s), shady site audit (35 s), payload diff and blocking (30 s), why it helps others (15 s).

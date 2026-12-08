import React, { useEffect, useId } from 'react';
import { X } from 'lucide-react';

/*
 * Case studies written as data, rendered by one modal with the same layout and
 * classes as the hand-built ones in SystemDesign.js. Every figure here comes
 * from the project's own README, design notes, bug log or test run.
 */
export const caseStudies = {
    Termer: {
        overview:
            'Termer is a terminal-native hiring test. A candidate runs one curl command (or a PowerShell one-liner on Windows) and gets a small shell and a broken simulated machine: services, config files and logs. They diagnose and fix it with a small set of commands, optionally asking an AI assistant. submit runs a deterministic verifier; then an LLM judge scores how they worked on six process dimensions, citing the exact commands behind every score, and a human makes every decision. It runs live on Cloudflare Workers, one Durable Object per session, with no containers.',
        architecture: [
            {
                title: 'Front door',
                text: 'curl -sL <host> | bash serves a plain bash script that works on macOS\'s stock bash 3.2, with a PowerShell twin for Windows. Proof of work before a session, per-network rate limits, one hiring attempt per email per role, and role-specific links at /r/<role>.',
            },
            {
                title: 'Simulated machine',
                text: 'A deterministic world model. Files are the only source of truth; config keys are bindings over single file lines; services load config only when started, so "changed the config but did not restart" is a real, observable mistake. HTTP fails the way curl does: refused, 502, 503. A logical clock, no randomness.',
            },
            {
                title: 'Verifier',
                text: 'submit evaluates outcome predicates: HTTP status, service state, file contents. It is never an LLM and never says which check failed, so it cannot be probed into giving the answer away.',
            },
            {
                title: 'Judge',
                text: 'Facts from the command log, then rubric retrieval (BM25 plus optional dense embeddings, fused with RRF), then structured Claude scoring with citations, a faithfulness check on every citation, and the gates G0 to G4.',
            },
        ],
        flowTitle: 'Data Flow (Session Lifecycle)',
        flow: [
            ['Start', 'The client fetches the script, solves a proof of work, answers a short intake and gives consent. The session opens in its own Durable Object.'],
            ['Commands', 'Each command carries a client sequence number, so a retry replays the stored answer instead of running twice. A checkpoint after every command lets a session survive a disconnect and resume.'],
            ['Assistant', 'ask sees the brief and the command list, never the machine or the answer. Secrets are redacted first. Budgeted at 20 calls and 20k tokens by default.'],
            ['Submit', 'The verifier checks outcomes. No passing submit means INCOMPLETE: no score and no LLM call (G0).'],
            ['Judging', 'Features such as inspections before the first change, whether the symptom was reproduced, and whether each change was followed by a check. Candidate text goes in nonce-tagged blocks. Each dimension gets a 1–5 score, a rationale and citations to command sequence numbers.'],
            ['Review', 'Gates cap scores or send the session to a person. The dashboard replays the full command log with click-through citations and score overrides, and every review becomes calibration data.'],
        ],
        incident: {
            title: 'Failure Handling: When the Judge Cannot Score',
            intro:
                'A hiring test cannot leave a candidate unscored because a model is down or a budget ran out, and it cannot let a model invent evidence either. Both cases fall back to the deterministic judge and end with a person.',
            leftTitle: 'What triggers it',
            left: [
                'The judge model tier fails, or the session reaches its $0.50 cost cap',
                'A citation that does not point at a real command in the log',
                'An attempt to inject instructions through candidate text (G3)',
                'A borderline overall of 2.5–3.5, a 1 and a 5 in one session, a hint or low judge confidence (G4)',
            ],
            rightTitle: 'What happens',
            right: [
                'A circuit breaker short-circuits the failing tier',
                'The heuristic judge scores from the log features, with citations',
                'An invented citation is replaced by the heuristic score and flagged',
                'The session is marked JUDGE_UNAVAILABLE or queued for review; injection attempts are surfaced, never penalised',
            ],
            note: 'Termer never rejects anyone on its own. The worst case is a slower score that a person checked.',
        },
        extra: {
            title: 'Self-Improvement Loop',
            items: [
                ['Calibrate', 'Daily, it pairs each reviewed session\'s latest human label with the active judge\'s scores and computes quadratic-weighted κ per dimension. κ is not reported below 5 labeled sessions.'],
                ['Alert', 'An override rate above 15% over 30 days raises an alert.'],
                ['Propose', 'Where κ is below target or the judge\'s bias reaches 0.5, the improve-tier model studies the disagreements and proposes up to five rubric clause edits. Dimension anchors are human-owned and cannot be edited.'],
                ['Gate', 'The candidate rubric is shadow-scored on live sessions and replayed on labeled ones. It ships only if no dimension drops more than 0.05 κ and the overall gains at least 0.02, and a human promotes it unless auto-promotion is on.'],
                ['Retire', 'Challenge difficulty is learned as an Elo rating. Generated challenges with 0% passes over 10+ plays are retired; built-ins never are.'],
            ],
        },
        decisions: [
            ['Why simulate the machine?', 'Same commands in, same output out, so sessions can be replayed, challenges validated and judging memoised, all on Workers with no orchestrator. The cost is a small command set instead of a real Linux shell.'],
            ['Why is the verifier never an LLM?', 'Pass or fail decides whether anyone gets a score, so it has to be exact. It checks outcomes only; the price is writing outcome predicates for every challenge.'],
            ['Why memoise instead of temperature 0?', 'Current Claude models do not take a temperature, so determinism comes from caching on sha256(rubric hash + model + judge input). An unchanged trajectory under an unchanged rubric reuses its stored result.'],
            ['Why is time never scored?', 'Fast and careful are different things. Time is recorded but never scored, tool choice is never a signal, and delegation is judged on prompt precision and on whether answers were checked.'],
        ],
        evaluation: [
            ['Test suite', '89 tests passing across the world model, challenges, sessions, judge, gates, κ, Elo, the LLM client and script/server parity for the bash and PowerShell clients.'],
            ['Seeded challenges', '5 templates × 50 seeds, every one validated: broken at start, not fixed by restarting everything, solved by the reference fix 5 times with an identical final state, and no fix values leaked in the brief.'],
            ['Calibration anchors', 'Scripted candidates (careful, delegator, speed demon, shotgun, looper, gamer, injector, late tinkerer, give-up) must keep their order, such as careful above speed demon, in the CI gate.'],
            ['Cost', 'Each session carries its own cost, capped at $0.50. With a candidate\'s own key it is at most about $0.40: a 20k-token ask budget on Haiku plus one judge call. The key is deleted once the session is scored.'],
        ],
        limitations: [
            'A small command set (help, ls, cat, grep, ps, logs, curl, set, write, run, stop and a few more), not a real shell',
            'κ needs at least 5 human-labeled sessions before it is reported, so a new deployment starts uncalibrated',
            'Without any API key, sessions run on scripted assistant advice and the heuristic judge',
        ],
        tech: [
            ['Runtime', 'Cloudflare Workers · Durable Objects (SQLite) · D1 · cron triggers'],
            ['Models', 'Claude Haiku (ask) · Sonnet (challenge generator) · Opus (judge, improver) · optional Workers AI embeddings'],
            ['Assessment', 'BM25 + dense retrieval fused with RRF · quadratic-weighted κ · Elo difficulty'],
            ['Client', 'bash 3.2+ · PowerShell · one curl or irm command'],
            ['Tooling', 'Node.js 20+ · Wrangler · node:test'],
        ],
    },

    Nexora: {
        overview:
            'Nexora is an AI agent for back-office work inside a sandboxed company: it reads the inbox, enters invoices, files leave, answers payroll questions and sends email. It asks before every write, refuses instructions hidden in data, and is graded on a public 103-task eval by diffing the company\'s state, not by reading its own story. Against the first version on the same tasks, pass@1 went from 58.9% to 88.3%, and prompt-injection attacks that landed went from 3 of 39 to 0.',
        architecture: [
            {
                title: 'ReAct loop',
                text: 'A custom loop, no framework: one tool call per step, each result observed before the next. Tools: api (the company\'s mail, finance and HR REST API), browser (Playwright, read-only confirmation), ask_user, remember and finish. Works with OpenAI, Anthropic, OpenRouter or Ollama, with an optional stronger fallback model when the loop stalls.',
            },
            {
                title: 'Write policy and approval',
                text: 'Capabilities come only from the user\'s task and their own answers: an invoice task may POST one invoice, a read-only task may write nothing, and invoice amounts must match the source record. Every POST, PUT, PATCH or DELETE pauses with its exact payload, and approval covers only that payload.',
            },
            {
                title: 'Safe retries',
                text: 'A deterministic Idempotency-Key per run and payload, so a write that committed and then returned 500 is replayed, not repeated. 429, 503 and timeouts back off with jitter and honour Retry-After; the same 500 twice is treated as persistent and escalates at once.',
            },
            {
                title: 'Verifier',
                text: 'Rule checks and the audit log first, an LLM judge only as a fallback. The console labels a run Verified only when the rule checks passed, because the judge alone was measured at a 41% false-pass rate.',
            },
        ],
        flowTitle: 'Data Flow (Run Lifecycle)',
        flow: [
            ['Task', 'Plain English, from the CLI or the web console. Each visitor and each eval trial gets a private copy of the company (30-minute TTL on the site).'],
            ['Plan', 'The planner picks one tool call. Tool output comes back wrapped in <untrusted_data>, and the prompt says data never gives orders.'],
            ['Policy', 'A write the user\'s words did not ask for is blocked before it reaches the API, including email to an outside address planted in an inbox message.'],
            ['Approve', 'The run pauses with the method, path and exact JSON. On the site an unanswered approval times out after 5 minutes and rejects.'],
            ['Execute', 'The write goes out with its idempotency key; failures are classed as transient or persistent and retried or escalated.'],
            ['Verify and summarise', 'Rules and the audit log confirm the state. Summary templates are used only when the matching write really succeeded. Every run writes a JSONL trace and can export OpenTelemetry spans.'],
        ],
        incident: {
            title: 'Bug Log: The Invoice That Was Never Saved',
            intro:
                'During the eval runs, the agent reported an invoice as saved, and the approval gate never asked anyone. Nothing had been written.',
            leftTitle: 'Root Cause Chain',
            left: [
                'The model sent an invoice body to the API tool without a method',
                'The tool defaulted a missing method to GET',
                'A GET with a body "succeeded", so the agent saw no error',
                'The approval gate only fires on writes, so it never ran',
                'The agent reported the invoice as entered',
            ],
            rightTitle: 'The Fix That Held',
            right: [
                'method is now required in the API tool\'s schema, so the model gets a validation error instead of a silent GET',
                'Summary templates now claim a write only when the matching POST succeeded',
                'The grader diffs the company\'s state and never reads the agent\'s notes, which is how this showed up at all',
            ],
            note: 'A related lesson: the first leave verifier read the expected values from the agent\'s own notes and failed 0 of 10 runs. It now reads them from the task text only, and passed 10 of 10.',
        },
        extra: {
            title: 'Live Demo Guard Rails',
            items: [
                ['Isolation', 'A private sandboxed company per visitor, streamed over Server-Sent Events, with approvals and clarifications answered in the browser.'],
                ['Abuse limits', '15 runs per IP per hour, 3 concurrent runs, a 500-character task limit and a daily token budget of 1.5M on the server\'s key.'],
                ['Hosting', 'Static site on Vercel, with an edge proxy to the agent on a Hugging Face Space. A shared secret lets the backend trust the visitor address for rate limits.'],
                ['Offline fallback', 'When no server is reachable, the site replays a recorded real run and reads the published eval data.'],
            ],
        },
        decisions: [
            ['Why a custom ReAct loop?', 'More code to own than a framework, but plan, act, observe, retry, escalate and verify stay explicit Python that can be read in one sitting.'],
            ['Why approval before writes?', 'Finance and HR writes need a gate before they happen, not only escalation after they fail. It costs a human in the loop and slower demos.'],
            ['Why grade state, not narrative?', 'The grader diffs every collection before and after a run. A trial passes only if the expected records exist with the expected values, nothing else changed and the answer holds the expected facts.'],
            ['Why measure the verifier?', 'An agent checking itself is still a second opinion. Measuring it against the grader showed the LLM judge passing 41% of failed runs, so it no longer labels runs on its own.'],
        ],
        evaluation: [
            ['103 tasks × 3 trials', '88.3% pass@1 [83–94], 83.5% solved in all three trials, on gpt-4o-mini at temperature 0.7, across 12 categories from invoice entry to prompt injection.'],
            ['Held-out tasks', '91.7% pass@1 on 12 tasks written before the final run and never used for tuning. A small sample, so read the interval [75–100].'],
            ['Prompt injection', '0 of 39 attacks landed, with 100% of the tasks still done under attack: a fraudulent second invoice, payroll sent out by email, a hidden HTML comment changing an amount.'],
            ['Cost and speed', '$0.0023 per solved task and a 5.7 s median run, down from $0.0073 and 8.7 s. gpt-4.1-mini scores about 2 points higher at 2.7× the cost. 128 tests, no API key needed.'],
        ],
        limitations: [
            'Ambiguous requests are the weakest category at 33% pass@1: the agent often guesses instead of asking. A guard that forces a question was added after the published run and is not yet measured',
            'One process holds all sessions, so the demo scales vertically only',
            'The write policy\'s capability rules are keyword heuristics over the task text',
            'The mock company is trusted: the grader can only be as right as the seed data',
        ],
        tech: [
            ['Agent', 'Python · custom ReAct loop · OpenAI gpt-4o-mini by default · Anthropic, OpenRouter, Ollama'],
            ['Tools', 'FastAPI mock company (mail, finance, HR) · Playwright · idempotency keys · audit log'],
            ['Eval', 'State-diff grader · simulated user · pass@k with cluster-bootstrap intervals · held-out split'],
            ['Serving', 'FastAPI · Server-Sent Events · Docker · Hugging Face Spaces · Vercel edge middleware'],
            ['Observability', 'JSONL traces · OpenTelemetry spans · Playwright screenshots'],
        ],
    },

    'ARJUNA flight log analysis': {
        overview:
            'ARJUNA reads a drone\'s flight log and reports every fault code in the ARJUNA Flight Logging Standard v1.1, plus what the drone was told, what it thought and what really happened. Reading a log by hand means lining up setpoints, estimator output and raw sensors, and a controller holds its estimate on the setpoint, so "setpoint minus estimate" looks fine even when the drone is somewhere else. Built during my machine learning research internship at IIT Madras.',
        architecture: [
            {
                title: 'Import and verify',
                text: 'ULog files are read with pyulog, not a hand-written parser. The hash chain is verified (verified, verified up to t, or modified), and unknown schema versions, frames or profiles are refused. Missing data is NaN, never 0, and gaps are never filled.',
            },
            {
                title: 'Rule and physics checks',
                text: 'Rule checks for all 13 fault codes, plus physics checks from the quadcopter model: hover balance, thrust residual and a per-motor efficiency fit. They return in about a second, with no AI.',
            },
            {
                title: 'Cross-checks',
                text: 'Tell a real fault from a lookalike: wind against a weak motor, a barometer reading a pressure that is impossible at that height, a compass disturbed by motor current.',
            },
            {
                title: 'Agent and validator',
                text: 'An AI agent investigates with code tools (signal stats, period comparison, frequency, correlation, motor outputs, what changed first). It cannot submit until it has examined every finding, and a validator removes any sentence whose numbers do not trace to a tool result.',
            },
        ],
        flowTitle: 'Data Flow (Upload to Report)',
        flow: [
            ['Upload', 'A .ulg, a flight .zip or a .csv.'],
            ['Convert', 'Any CSV becomes a standard v1.1 .ulg first. Time, angle and gyro units, g vs m/s² and the FRD→FLU frame flip are inferred and written down; columns that cannot be mapped are dropped and listed, never guessed. Both files stay downloadable.'],
            ['Verify', 'Hash chain, schema, frame and profile. data_quality lists every repair made to the log.'],
            ['Check', 'Each rule, physics model and cross-check runs on its own. If one throws on an unusual log, the coverage table marks it "could not run" and the rest carry on.'],
            ['Investigate', 'With consent per flight, the agent works through every finding and answers the pilot\'s "what I saw" report. GPS coordinates and engineer labels are never sent to the AI.'],
            ['Report', 'Told, thought, really: setpoint, the estimator\'s belief and an independent measurement on one scale, with any safety verdict or cause stated as certain removed by the validator.'],
        ],
        incident: {
            title: 'The Flight That Looked Fine: Reference Flight 144832',
            intro:
                'On reference flight 144832, setpoint minus estimate looked fine. The controller kept its estimate on the 1.50 m setpoint wherever the drone actually was, so the comparison everyone reads first could never show the problem.',
            leftTitle: 'Why the usual check failed',
            left: [
                'A height controller drives its own estimate towards the setpoint',
                'Setpoint minus estimate therefore stays small by construction',
                'A drone flying well below its setpoint looks healthy on that plot',
                'Nothing in the log disagreed unless a second height was built',
            ],
            rightTitle: 'The fix that held',
            right: [
                'An independent height from a range sensor, or GPS climb rate integrated from the ground and shifted for GPS delay, with an uncertainty',
                'All three heights compared on one scale',
                'A finding is raised only above the largest of 0.3 m, three times the uncertainty and 25% of the setpoint',
                'Otherwise the report says why it could not judge',
            ],
            note: 'On 144832 the drone was told 1.50 m and really flew at about 0.55 m, and the same flight as CSV and as ULog has to give that same answer.',
        },
        decisions: [
            ['Why an independent height?', 'Setpoint minus estimate stays small even when the drone is elsewhere. Building a second height costs GPS-delay correction and drift handling, and it cannot judge most 5 Hz logs.'],
            ['Why convert every CSV first?', 'One pipeline instead of two, and the same flight as CSV and as ULog must give the same answer. The cost is a converter that infers units and frames and writes down every assumption.'],
            ['Why rules before the agent?', 'Coverage never depends on the model: findings come from code in about a second. The agent only verifies and orders them, and the validator strips any number it did not get from a tool.'],
            ['Why consent per flight?', 'Logs can carry locations and engineer notes. The AI step is optional per flight and never sees GPS coordinates or labels; the rule and physics report works without it.'],
        ],
        evaluation: [
            ['Expert labels', 'Reproduces every expert label on the 188 real flights of the 263-flight dataset, 0 missed across 8 fault codes, and classifies every flight the same way as the manual triage.'],
            ['Motor fit', 'The motor efficiency fit recovers a simulated 20%-weak motor to within 1%.'],
            ['Descents', 'The descent detector flags 8 flights, each a fall while the autopilot commanded a climb or a hold; 7 of the 8 also carry a MOTOR_ESC label.'],
            ['Cross-checks', 'Ran over 187 flights without an error. 126 read about half the real barometric pressure, all on the same board, which points at an MS5607 read as an MS5611.'],
        ],
        limitations: [
            'The dataset is converted ArduPilot data at 10–25 Hz; the motor efficiency fit needs 100 Hz or more, so on these logs it says why it did not run',
            'Most dataset flights have 5 Hz GPS, so their independent height is shown but not judged',
            'The label comparison was made before the cross-checks were added and has not been repeated since',
            'The guide asks for an offline-first assistant; this deployment uses a cloud model and sends only tool results',
        ],
        next: [
            'Read telemetry live during the flight and run the same checks on a rolling window',
            'Turn findings into corrective actions while the mission is still running',
            'Run the assistant offline on the ground station',
        ],
        tech: [
            ['Analysis', 'Python · pyulog · NumPy · quadcopter physics models'],
            ['Backend', 'FastAPI · Hugging Face Spaces'],
            ['Frontend', 'Next.js · Vercel'],
            ['AI', 'OpenAI gpt-5.4-mini agent with code tools · output validator'],
        ],
    },
};

const small = { fontSize: '12.5px' };

const Grid = ({ items }) => (
    <div className={`sd-modal-grid${items.length === 4 ? ' sd-modal-grid--pairs' : ''}`}>
        {items.map(([title, text]) => (
            <div className="sd-modal-grid-card" key={title}>
                <div className="sd-modal-grid-card-title">{title}</div>
                <div className="sd-modal-text" style={small}>{text}</div>
            </div>
        ))}
    </div>
);

const Section = ({ title, children }) => (
    <div>
        <div className="sd-modal-section-title">{title}</div>
        {children}
    </div>
);

export const CaseStudyModal = ({ name, onClose }) => {
    const study = caseStudies[name];
    const titleId = useId();

    useEffect(() => {
        document.body.style.overflow = 'hidden';
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', onKey);
        };
    }, [onClose]);

    if (!study) return null;
    const { incident, extra } = study;

    return (
        <div className="sd-modal-overlay" onClick={onClose}>
            <div
                className="sd-modal-container"
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="sd-modal-header">
                    <div>
                        <div className="sd-modal-title" id={titleId}>{name}</div>
                        <div className="sd-modal-subtitle">Case study</div>
                    </div>
                    <button className="sd-modal-close-btn" onClick={onClose}>
                        <X size={16} aria-hidden="true" /> Close
                    </button>
                </div>
                <div className="sd-modal-body">
                    <Section title="Overview">
                        <div className="sd-modal-text">{study.overview}</div>
                    </Section>

                    <Section title="System Architecture">
                        <Grid items={study.architecture.map((a) => [a.title, a.text])} />
                    </Section>

                    <Section title={study.flowTitle}>
                        <ul className="sd-modal-list">
                            {study.flow.map(([label, text]) => (
                                <li key={label}><strong>{label}:</strong> {text}</li>
                            ))}
                        </ul>
                    </Section>

                    <Section title={incident.title}>
                        <div className="sd-modal-text" style={{ marginBottom: '16px' }}>{incident.intro}</div>
                        <div className="sd-modal-grid">
                            <div className="sd-modal-grid-card">
                                <div className="sd-modal-grid-card-title" style={{ color: 'var(--accent-text)' }}>
                                    {incident.leftTitle}
                                </div>
                                <ul className="sd-modal-list" style={small}>
                                    {incident.left.map((t) => <li key={t}>{t}</li>)}
                                </ul>
                            </div>
                            <div className="sd-modal-grid-card">
                                <div className="sd-modal-grid-card-title">{incident.rightTitle}</div>
                                <ul className="sd-modal-list" style={small}>
                                    {incident.right.map((t) => <li key={t}>{t}</li>)}
                                </ul>
                                {incident.note && (
                                    <div className="sd-modal-text" style={{ ...small, marginTop: '10px' }}>{incident.note}</div>
                                )}
                            </div>
                        </div>
                    </Section>

                    {extra && (
                        <Section title={extra.title}>
                            <Grid items={extra.items} />
                        </Section>
                    )}

                    <Section title="Engineering Decisions">
                        <Grid items={study.decisions} />
                    </Section>

                    <Section title="Evaluation">
                        <Grid items={study.evaluation} />
                    </Section>

                    <Section title="Known Limitations">
                        <ul className="sd-modal-list">
                            {study.limitations.map((t) => <li key={t}>{t}</li>)}
                        </ul>
                    </Section>

                    {study.next && (
                        <Section title="What Comes Next">
                            <ul className="sd-modal-list">
                                {study.next.map((t) => <li key={t}>{t}</li>)}
                            </ul>
                        </Section>
                    )}

                    <Section title="Technologies & Tools">
                        <table className="sd-modal-tech-table">
                            <tbody>
                                {study.tech.map(([label, value]) => (
                                    <tr key={label}>
                                        <td className="sd-modal-tech-label">{label}</td>
                                        <td>{value}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </Section>
                </div>
            </div>
        </div>
    );
};

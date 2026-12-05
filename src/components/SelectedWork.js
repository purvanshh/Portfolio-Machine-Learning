import React from 'react';

const work = [
    {
        name: 'ARJUNA',
        line: 'Reads drone flight logs and reports each fault code, and what the drone was told, thought and really did.',
        figure: '0 labels missed',
        figureNote: '188 real flights, 8 fault codes',
    },
    {
        name: 'Nexora',
        line: 'An agent for office tasks that asks before every write and re-checks the result against the source.',
        figure: '10 / 10 runs',
        figureNote: 'happy-path sample, not a rate',
    },
    {
        name: 'Termer',
        line: 'Terminal hiring tests on a simulated broken machine, scored on how the engineer worked, with every score citing a command.',
        figure: '250 / 250',
        figureNote: 'seeded challenges valid',
    },
    {
        name: 'DRISE',
        line: 'Pulls fields out of receipts and invoices with LayoutLMv3, then cleans them with rules instead of an LLM.',
        figure: '0.8576 F1',
        figureNote: 'token-level, CORD test split',
    },
    {
        name: 'PRGuard AI',
        line: 'Three review agents (style, logic, security) whose findings get weighed against each other.',
        figure: '0.92 F1',
        figureNote: '50 real CVE-fix PRs',
    },
    {
        name: 'AuditLend (ALICe)',
        line: 'Credit decisions with calibrated default probabilities and an audit log the database refuses to edit.',
        figure: '0.0036 ECE',
        figureNote: '49,230 held-out loans',
    },
    {
        name: 'SentinelOps AI',
        line: 'Incident triage for SRE teams that drops to a local model, then to plain rules, when LLM APIs fail.',
        figure: '121 incidents',
        figureNote: 'replayed in the benchmark',
    },
    {
        name: 'PayShield',
        line: 'Scores e-commerce orders for return risk before they ship, so risky ones go to review or prepaid.',
        figure: '0.7991 PR-AUC',
        figureNote: 'conservative synthetic setting',
    },
    {
        name: 'Codebase Intelligence',
        line: 'Answers questions about a repo by following its real imports and calls, with file and line citations.',
        figure: '3 repos',
        figureNote: 'nanoGPT, FastAPI, LangChain',
    },
];

const SelectedWork = ({ onSelect }) => (
    <section className="panel" id="work">
        <h2 className="panel-heading">Selected work</h2>
        <div className="panel-content">
            <ul className="work-list">
                {work.map((item) => (
                    <li key={item.name}>
                        <button className="work-row" onClick={() => onSelect('projects')}>
                            <span className="work-name">{item.name}</span>
                            <span className="work-line">{item.line}</span>
                            <span className="work-figure">
                                <span className="work-figure-value">{item.figure}</span>
                                <span className="work-figure-note">{item.figureNote}</span>
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    </section>
);

export default SelectedWork;

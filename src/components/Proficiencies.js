import React from 'react';

const proficiencyGroups = [
    {
        title: 'Modelling',
        items: [
            'Supervised classification',
            'Token classification',
            'Sequence labeling',
            'Multimodal models (LayoutLMv3)',
            'Transformer architectures',
            'RAG pipelines',
            'LLM prompt engineering',
            'Ablation studies',
            'Precision / recall evaluation',
            'Confidence calibration',
        ],
    },
    {
        title: 'Agents',
        items: [
            'LangGraph / stateful agents',
            'Multi-agent orchestration',
            'Human-in-the-loop (HITL)',
            'Agent reflection + critic patterns',
            'Tool-augmented LLMs',
            'LLM provider resilience / fallback',
            'Async agent pipelines',
            'RAG-grounded agents',
            'MCP servers',
            'Long-context planning agents',
            'Agent evals / benchmarking',
        ],
    },
    {
        title: 'Backend',
        items: [
            'Async task pipelines (Celery + Redis)',
            'Transactional outbox',
            'Idempotent APIs',
            'Circuit breakers',
            'Confidence arbitration',
            'PostgreSQL',
            'SQLAlchemy',
            'Database-level constraints',
        ],
    },
    {
        title: 'Tools',
        items: [
            'Python',
            'PyTorch',
            'FastAPI',
            'Docker',
            'GitHub Actions CI/CD',
            'ChromaDB',
            'tree-sitter',
            'NetworkX',
            'Prometheus',
            'Structured logging',
        ],
    },
];

const Proficiencies = () => {
    return (
        <section className="panel panel--page" id="skills">
            <h2 className="panel-heading">Skills</h2>
            <div className="panel-content">
                <div className="skills-grid">
                    {proficiencyGroups.map((group) => (
                        <div key={group.title} className="skills-group">
                            <h3 className="skills-title">{group.title}</h3>
                            <ul className="skills-list">
                                {group.items.map((item) => (
                                    <li key={item}>{item}</li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Proficiencies;

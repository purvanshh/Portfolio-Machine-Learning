import React from 'react';

const contactLinks = [
    { label: 'Email', value: 'purvanshhsahu@gmail.com', url: 'mailto:purvanshhsahu@gmail.com' },
    { label: 'GitHub', value: 'github.com/purvanshh', url: 'https://github.com/purvanshh', external: true },
    { label: 'LinkedIn', value: 'linkedin.com/in/purvansh-sahu-25b24228a', url: 'https://linkedin.com/in/purvansh-sahu-25b24228a', external: true },
    { label: 'Frontend work', value: 'purvansh-sahu.vercel.app', url: 'https://purvansh-sahu.vercel.app/', external: true },
];

const Contact = () => {
    return (
        <section className="panel panel--page" id="contact">
            <h2 className="panel-heading">Contact</h2>
            <div className="panel-content">
                <p className="page-intro">
                    Write to me about a role, a project, or a question about anything on this site. The code
                    for my personal projects is on GitHub.
                </p>
                <ul className="contact-list">
                    {contactLinks.map((link) => (
                        <li key={link.label}>
                            <a
                                href={link.url}
                                target={link.external ? '_blank' : undefined}
                                rel={link.external ? 'noopener noreferrer' : undefined}
                                className="contact-row"
                            >
                                <span className="contact-label">{link.label}</span>
                                <span className="contact-value"><span>{link.value}</span></span>
                            </a>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
};

export default Contact;

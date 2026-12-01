import React from 'react';

const Experience = () => {
    return (
        <section className="panel" id="experience">
            <h2 className="panel-heading">Experience</h2>
            <div className="panel-content">
                <article className="entry">
                    <div className="entry-header">
                        <h3 className="entry-title">Machine learning research intern</h3>
                        <p className="entry-meta">IIT Madras · Jan 2026 to now</p>
                    </div>

                    <div className="entry-part">
                        <h4 className="entry-part-title">
                            ARJUNA flight log analysis <span className="entry-part-status">Now</span>
                        </h4>
                        <p className="entry-summary">
                            A tool that reads a drone's flight log and reports every fault code in the ARJUNA Flight
                            Logging Standard v1.1, with what the drone was told, what it thought and what really
                            happened.
                        </p>
                        <ul className="entry-list">
                            <li>
                                Rule checks for all 13 fault codes plus physics checks from the quadcopter model,
                                returning in about a second with no AI.
                            </li>
                            <li>
                                Built an independent height from a range sensor or integrated GPS climb rate, because
                                a controller keeps its estimate on the setpoint even when the drone is elsewhere.
                            </li>
                            <li>
                                Cross-checks that separate a real fault from a lookalike: wind against a weak motor,
                                an impossible barometer reading, a compass disturbed by motor current.
                            </li>
                            <li>
                                An AI agent that verifies each finding on the raw signals; a validator removes any
                                number it did not get from a tool.
                            </li>
                            <li>
                                Reproduces every expert label on the 188 real flights of the dataset, with 0 missed
                                across 8 fault codes.
                            </li>
                            <li>
                                Next: reading telemetry live during a flight and suggesting corrective and preventive
                                actions so the pilot can finish the mission.
                            </li>
                        </ul>
                    </div>

                    <div className="entry-part">
                        <h4 className="entry-part-title">
                            Crop health from drone imagery, with ICAR–NRCB{' '}
                            <span className="entry-part-status entry-part-status--done">Completed</span>
                        </h4>
                        <p className="entry-summary">
                            Crop health classification across several ICAR field sites. The hard part was the model
                            working at a site it hadn't seen, in a different season and different light.
                        </p>
                        <ul className="entry-list">
                            <li>
                                Built the classification pipeline to hold up under seasonal change, illumination
                                shifts and mixed crop conditions.
                            </li>
                            <li>
                                Ran ablations to separate the effect of illumination normalisation, augmentation and
                                feature subsets on cross-site accuracy.
                            </li>
                            <li>
                                Added data checks that caught mislabeled samples, corrupt captures and annotation
                                drift before they reached training.
                            </li>
                            <li>
                                Reported in-distribution accuracy and cross-site robustness as separate numbers:
                                "does it work here" and "will it work there" are different questions.
                            </li>
                            <li>
                                Set confidence thresholds with ICAR agronomists, tied to what happens in the field.
                                Anything below the threshold went to a person for inspection.
                            </li>
                        </ul>
                    </div>
                </article>
            </div>
        </section>
    );
};

export default Experience;

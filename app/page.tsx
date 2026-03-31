'use client';

import { useState } from 'react';
import { AppState, ParsedResume } from '@/lib/types';

export default function Home() {
  const [state, setState] = useState<AppState>({ stage: 'INPUT' });
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [copied, setCopied] = useState(false);

  const handleParse = async () => {
    if (!resumeText.trim() || !jobDescription.trim()) {
      return;
    }

    setState({ stage: 'PARSING' });

    try {
      const response = await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setState({
          stage: 'ERROR',
          error: result.error || 'Failed to parse resume',
          returnTo: 'INPUT',
        });
        return;
      }

      setState({
        stage: 'CONFIRMING',
        parsedResume: result.data,
      });
    } catch (error) {
      setState({
        stage: 'ERROR',
        error: 'Network error while parsing resume',
        returnTo: 'INPUT',
      });
    }
  };

  const handleGenerate = async () => {
    if (state.stage !== 'CONFIRMING') return;

    setState({ stage: 'GENERATING' });

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parsedResume: state.parsedResume,
          jobDescription,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setState({
          stage: 'ERROR',
          error: result.error || 'Failed to generate resume',
          returnTo: 'CONFIRMING',
        });
        return;
      }

      setState({
        stage: 'OUTPUT',
        latexCode: result.latex,
      });
    } catch (error) {
      setState({
        stage: 'ERROR',
        error: 'Network error while generating resume',
        returnTo: 'CONFIRMING',
      });
    }
  };

  const handleCopy = async () => {
    if (state.stage !== 'OUTPUT') return;

    try {
      await navigator.clipboard.writeText(state.latexCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      alert('Failed to copy to clipboard');
    }
  };

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">Resume Tailor</h1>
        <p className="text-foreground opacity-75 mb-8">
          AI-powered resume tailoring agent
        </p>

        {/* INPUT STAGE */}
        {state.stage === 'INPUT' && (
          <div className="space-y-6">
            <div>
              <label className="block text-lg font-bold mb-3">
                Paste Your Resume
              </label>
              <textarea
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your resume here..."
                rows={12}
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-lg font-bold mb-3">
                Paste Job Description
              </label>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job description here..."
                rows={8}
                className="w-full"
              />
            </div>

            <button
              onClick={handleParse}
              disabled={!resumeText.trim() || !jobDescription.trim()}
              className="btn-primary"
            >
              Parse Resume →
            </button>
          </div>
        )}

        {/* PARSING STAGE */}
        {state.stage === 'PARSING' && (
          <div className="text-center space-y-4">
            <div className="spinner mx-auto"></div>
            <p className="text-lg">Parsing your resume...</p>
          </div>
        )}

        {/* CONFIRMING STAGE */}
        {state.stage === 'CONFIRMING' && (
          <div className="space-y-6">
            {state.parsedResume.parsingFlags &&
              state.parsedResume.parsingFlags.length > 0 && (
                <div className="warning">
                  <p className="font-bold mb-2">⚠️ Parsing Issues Detected</p>
                  <ul className="text-sm space-y-1">
                    {state.parsedResume.parsingFlags.map((flag, idx) => (
                      <li key={idx}>• {flag}</li>
                    ))}
                  </ul>
                </div>
              )}

            <div className="card">
              <h2 className="text-2xl font-bold">{state.parsedResume.name}</h2>
              <div className="text-sm opacity-75 mt-2 grid grid-cols-2 gap-2">
                {state.parsedResume.contact.email && (
                  <div>{state.parsedResume.contact.email}</div>
                )}
                {state.parsedResume.contact.phone && (
                  <div>{state.parsedResume.contact.phone}</div>
                )}
                {state.parsedResume.contact.linkedin && (
                  <div>{state.parsedResume.contact.linkedin}</div>
                )}
                {state.parsedResume.contact.github && (
                  <div>{state.parsedResume.contact.github}</div>
                )}
                {state.parsedResume.contact.website && (
                  <div>{state.parsedResume.contact.website}</div>
                )}
                {state.parsedResume.contact.location && (
                  <div>{state.parsedResume.contact.location}</div>
                )}
              </div>
            </div>

            {state.parsedResume.education.length > 0 && (
              <div>
                <h3 className="text-lg font-bold mb-3">Education</h3>
                {state.parsedResume.education.map((edu, idx) => (
                  <div key={idx} className="card">
                    <div className="font-bold">{edu.school}</div>
                    <div className="text-sm opacity-75">
                      {edu.degree}
                      {edu.major && ` in ${edu.major}`}
                      {edu.gpa && ` | ${edu.gpa}`}
                    </div>
                    <div className="text-sm opacity-75">
                      {edu.dates}
                      {edu.location && ` | ${edu.location}`}
                    </div>
                    {edu.additionalInfo && (
                      <div className="text-sm mt-2">{edu.additionalInfo}</div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {state.parsedResume.experiences.length > 0 && (
              <div>
                <h3 className="text-lg font-bold mb-3">Experience</h3>
                {state.parsedResume.experiences.map((exp, idx) => (
                  <div key={idx} className="card">
                    <div className="font-bold">{exp.company}</div>
                    <div className="text-sm opacity-75">
                      {exp.position}
                      {exp.location && ` | ${exp.location}`}
                    </div>
                    <div className="text-sm opacity-75 mb-2">{exp.dates}</div>
                    {exp.bullets.length > 0 && (
                      <ul className="text-sm space-y-1">
                        {exp.bullets.map((bullet, bidx) => (
                          <li key={bidx}>• {bullet}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}

            {state.parsedResume.projects.length > 0 && (
              <div>
                <h3 className="text-lg font-bold mb-3">Projects</h3>
                {state.parsedResume.projects.map((proj, idx) => (
                  <div key={idx} className="card">
                    <div className="font-bold">{proj.name}</div>
                    <div className="text-sm opacity-75">
                      {proj.technologies}
                      {proj.dates && ` | ${proj.dates}`}
                    </div>
                    {proj.bullets.length > 0 && (
                      <ul className="text-sm space-y-1 mt-2">
                        {proj.bullets.map((bullet, bidx) => (
                          <li key={bidx}>• {bullet}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}

            {Object.keys(state.parsedResume.skills).length > 0 && (
              <div>
                <h3 className="text-lg font-bold mb-3">Skills</h3>
                <div className="card">
                  {Object.entries(state.parsedResume.skills).map(
                    ([category, skills]) => (
                      <div key={category} className="mb-2">
                        <div className="font-bold text-sm">{category}</div>
                        <div className="text-sm opacity-75">
                          {skills.join(', ')}
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}

            {state.parsedResume.interests &&
              state.parsedResume.interests.length > 0 && (
                <div>
                  <h3 className="text-lg font-bold mb-3">Interests</h3>
                  <div className="card text-sm">
                    {state.parsedResume.interests.join(', ')}
                  </div>
                </div>
              )}

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setState({ stage: 'INPUT' })}
                className="btn-secondary"
              >
                ← Go Back
              </button>
              <button
                onClick={handleGenerate}
                className="btn-primary flex-1"
              >
                Generate Tailored Resume →
              </button>
            </div>
          </div>
        )}

        {/* GENERATING STAGE */}
        {state.stage === 'GENERATING' && (
          <div className="text-center space-y-4">
            <div className="spinner mx-auto"></div>
            <p className="text-lg">Generating tailored resume...</p>
          </div>
        )}

        {/* OUTPUT STAGE */}
        {state.stage === 'OUTPUT' && (
          <div className="space-y-6">
            <div className="relative">
              <button
                onClick={handleCopy}
                className="absolute top-4 right-4 btn-primary z-10"
              >
                {copied ? '✓ Copied!' : 'Copy'}
              </button>
              <pre>
                <code>{state.latexCode}</code>
              </pre>
            </div>

            <button
              onClick={() => {
                setResumeText('');
                setJobDescription('');
                setState({ stage: 'INPUT' });
              }}
              className="btn-primary w-full"
            >
              Start Over
            </button>
          </div>
        )}

        {/* ERROR STAGE */}
        {state.stage === 'ERROR' && (
          <div className="space-y-6">
            <div className="error">
              <p className="font-bold mb-2">❌ Error</p>
              <p className="text-sm">{state.error}</p>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setState({ stage: state.returnTo })}
                className="btn-primary flex-1"
              >
                Try Again
              </button>
              {state.returnTo === 'INPUT' && (
                <button
                  onClick={() => {
                    setResumeText('');
                    setJobDescription('');
                    setState({ stage: 'INPUT' });
                  }}
                  className="btn-secondary"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { apiClient } from '../../services/apiClient';
import { Candidate } from '../../types/recruitment';

export const CandidateSearch: React.FC = () => {
  const [name, setName] = useState('');
  const [skills, setSkills] = useState('');
  const [minScore, setMinScore] = useState('');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = (await apiClient.searchCandidates({
        name: name || undefined,
        skills: skills || undefined,
        min_score: minScore ? Number(minScore) : undefined,
      })) as { candidates?: Candidate[] };
      setCandidates(res.candidates ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="panel">
      <form className="search-bar" onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="Candidate name..."
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          type="text"
          placeholder="Skills (comma-separated)..."
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
        />
        <input
          type="number"
          placeholder="Min score"
          min={0}
          max={100}
          value={minScore}
          onChange={(e) => setMinScore(e.target.value)}
        />
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error && <div className="error-banner">{error}</div>}

      <div className="results-list">
        {candidates.length === 0 && !loading ? (
          <p className="empty-state">No candidates loaded. Run a search to view profiles.</p>
        ) : (
          candidates.map((c) => (
            <article key={c.candidate_id} className="candidate-card">
              <div className="candidate-header">
                <h3>{c.name || c.candidate_id}</h3>
                {c.score !== undefined && <span className="score-pill">{c.score}%</span>}
              </div>
              {c.skills && c.skills.length > 0 && (
                <div className="skills-row">
                  {c.skills.slice(0, 6).map((skill) => (
                    <span key={skill} className="skill-tag">
                      {skill}
                    </span>
                  ))}
                </div>
              )}
              {c.summary && <p className="candidate-summary">{c.summary}</p>}
            </article>
          ))
        )}
      </div>
    </section>
  );
};

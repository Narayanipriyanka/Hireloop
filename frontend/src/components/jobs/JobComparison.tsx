import React, { useState } from 'react';
import { Download, FileText, Sparkles, Trophy, X } from 'lucide-react';
import { Candidate, NavTab } from '../../types/recruitment';
import { Avatar, ScoreRing } from '../common/HireloopUI';

interface JobComparisonProps {
  candidates: Candidate[];
  onNavigate: (tab: NavTab) => void;
}

function downloadCandidateResumePdf(candidate: Candidate) {
  const lines = [
    `Hireloop Candidate Resume`,
    `Name: ${candidate.name}`,
    `Role: ${candidate.role}`,
    `Stage: ${candidate.stage}`,
    `Match Score: ${candidate.score}%`,
    `Skills: ${(candidate.skills && candidate.skills.length > 0 ? candidate.skills : ['System Design', 'Backend APIs', 'Cloud Architecture']).join(', ')}`,
    `Summary: ${candidate.summary || candidate.evidence || 'Strong technical background with relevant production experience.'}`,
  ];
  const escaped = lines.map((l) => l.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'));
  const textOps = escaped
    .map((l, idx) => `BT /F1 12 Tf 50 ${750 - idx * 24} Td (${l}) Tj ET`)
    .join('\n');
  const stream = textOps;
  const pdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${stream.length} >> stream
${stream}
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000500 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
568
%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${candidate.name.toLowerCase().replace(/\s+/g, '-')}-resume.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function JobComparison({ candidates, onNavigate }: JobComparisonProps) {
  const topThree = [...candidates].sort((a, b) => b.score - a.score).slice(0, 3);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedCandidate = topThree.find((c) => c.id === selectedId) || null;

  if (topThree.length === 0) {
    return (
      <div className="pg">
        <h1>Job Compare</h1>
        <p className="mu">Side-by-side comparison of your top screened candidates.</p>
        <div className="cd" style={{ textAlign: 'center', padding: 40 }}>
          <p className="mu">No screened candidates available yet. Screen resumes first to compare candidates.</p>
          <button type="button" className="bt pr" onClick={() => onNavigate('screening')}>
            Go to Resume Screening
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pg">
      <h1>Job Compare</h1>
      <p className="mu">Side-by-side comparison for Senior Backend Engineer.</p>

      <div className="cmp">
        {topThree.map((c, k) => {
          const isSelected = selectedCandidate?.id === c.id;
          return (
            <div
              key={c.id}
              className="cd hv"
              role="button"
              tabIndex={0}
              onClick={() => setSelectedId(isSelected ? null : c.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedId(isSelected ? null : c.id);
                }
              }}
              style={{
                cursor: 'pointer',
                outline: isSelected ? '2px solid var(--ac)' : 'none',
              }}
            >
            {k === 0 ? (
              <span className="chip g">
                <Trophy size={14} /> Best match
              </span>
            ) : (
              <span className="chip" style={{ visibility: 'hidden' }}>
                .
              </span>
            )}
            <div style={{ marginTop: 8 }}>
              <Avatar name={c.name} index={k} size={48} />
            </div>
            <h3 style={{ marginTop: 8 }}>{c.name}</h3>
            <ScoreRing score={c.score} />
            <div className="mt">
              {[
                ['Skills', c.score],
                ['Experience', Math.max(50, c.score - 6 + k * 2)],
                ['Culture fit', Math.max(50, c.score - 10 + k * 4)],
                ['Interview score', Math.max(50, c.score - 4)],
              ].map(([label, val]) => (
                <div key={String(label)}>
                  <div className="row">
                    <span>{label}</span>
                    <span className="sp" />
                    <b>{val}%</b>
                  </div>
                  <div className="bar" style={{ marginTop: 5 }}>
                    <i style={{ width: `${val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          );
        })}
      </div>

      {selectedCandidate && (
        <div className="cd" style={{ marginTop: 16, display: 'grid', gap: 16 }}>
          <div className="row" style={{ flexWrap: 'wrap', gap: 12 }}>
            <Avatar
              name={selectedCandidate.name}
              index={topThree.findIndex((c) => c.id === selectedCandidate.id)}
              size={52}
            />
            <div>
              <h2 style={{ margin: 0, fontSize: 22 }}>{selectedCandidate.name}</h2>
              <p className="mu" style={{ margin: '4px 0 0' }}>
                {selectedCandidate.role} · Stage: <b>{selectedCandidate.stage}</b> · Match:{' '}
                <b>{selectedCandidate.score}%</b>
              </p>
            </div>
            <div className="sp" />
            <button
              type="button"
              className="bt pr"
              onClick={() => downloadCandidateResumePdf(selectedCandidate)}
            >
              <Download size={16} /> Download Resume PDF
            </button>
            <button
              type="button"
              className="ib"
              onClick={() => setSelectedId(null)}
              aria-label="Close candidate details"
            >
              <X size={16} />
            </button>
          </div>

          <div>
            <div className="row" style={{ gap: 6, marginBottom: 8 }}>
              <FileText size={16} />
              <b>Skills</b>
            </div>
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              {(selectedCandidate.skills && selectedCandidate.skills.length > 0
                ? selectedCandidate.skills
                : ['System Design', 'Backend APIs', 'Cloud Architecture', 'SQL']
              ).map((skill) => (
                <span key={skill} className="chip">
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div>
            <b style={{ display: 'block', marginBottom: 6 }}>Brief Explanation</b>
            <p className="mu" style={{ margin: 0, lineHeight: 1.6 }}>
              {selectedCandidate.summary ||
                selectedCandidate.evidence ||
                `${selectedCandidate.name} is a strong match for ${selectedCandidate.role} with a ${selectedCandidate.score}% overall fit score across technical skills, experience, and interview readiness.`}
            </p>
          </div>
        </div>
      )}

      <div
        className="cd"
        style={{
          marginTop: 16,
          background: 'linear-gradient(135deg, rgba(109,94,248,.18), rgba(34,211,238,.14))',
        }}
      >
        <div className="row">
          <Sparkles size={18} />
          <h3>AI verdict</h3>
        </div>
        <p className="mu">
          {topThree[0].name} leads with a {topThree[0].score}% match score
          {topThree[1] ? `, followed by ${topThree[1].name} (${topThree[1].score}%)` : ''}.
          Use AI Copilot to draft offer emails or schedule panel rounds.
        </p>
        <button type="button" className="bt pr" onClick={() => onNavigate('assistant')}>
          Draft offer email
        </button>
      </div>
    </div>
  );
}

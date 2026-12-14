import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import { Candidate, PIPELINE_STAGES, PipelineStage } from '../../types/recruitment';
import { Avatar, ScoreRing } from '../common/HireloopUI';

interface PipelineBoardProps {
  candidates: Candidate[];
  onMoveStage: (candidateId: string, stage: PipelineStage) => void;
  onShortlist: (candidateId: string) => void;
}

export function PipelineBoard({ candidates, onMoveStage, onShortlist }: PipelineBoardProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = candidates.find((c) => c.id === selectedId) || null;

  return (
    <div className="pg">
      <h1>Hiring Pipeline</h1>
      <p className="mu">Click a card for its scorecard. Shortlist moves candidates forward.</p>

      <div className="kb">
        {PIPELINE_STAGES.map((stage) => {
          const items = candidates.filter((c) => c.stage === stage);
          return (
            <div key={stage} className="col">
              <h3>
                {stage}
                <span className="chip">{items.length}</span>
              </h3>
              {items.map((c, idx) => (
                <div key={c.id} className="kc" onClick={() => setSelectedId(c.id)}>
                  <div className="row">
                    <Avatar name={c.name} index={idx} size={30} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b style={{ fontSize: 14 }}>{c.name}</b>
                      <div className="mu" style={{ fontSize: 12 }}>
                        {c.role}
                      </div>
                    </div>
                  </div>
                  <div className="row" style={{ marginTop: 10 }}>
                    <span className="chip g">{c.score}% match</span>
                    <span className="sp" />
                    {stage === 'New' && (
                      <button
                        type="button"
                        className="chip"
                        onClick={(e) => {
                          e.stopPropagation();
                          onShortlist(c.id);
                        }}
                      >
                        <Star size={13} /> Shortlist
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {selected && (
        <>
          <div className="ov" onClick={() => setSelectedId(null)} />
          <div className="dr on">
            <div className="row">
              <Avatar name={selected.name} index={0} size={48} />
              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: 20 }}>{selected.name}</h2>
                <span className="mu">{selected.role}</span>
              </div>
              <button
                type="button"
                className="ib"
                onClick={() => setSelectedId(null)}
                aria-label="Close drawer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="row" style={{ marginTop: 20 }}>
              <ScoreRing score={selected.score} />
              <div>
                <b>Match score</b>
                <div className="mu" style={{ fontSize: 13 }}>
                  Names and college masked during scoring
                </div>
              </div>
            </div>

            <h3>Evidence from resume</h3>
            <div className="bb" style={{ fontSize: 13 }}>
              {selected.evidence || selected.summary || 'No resume evidence recorded yet.'}
            </div>

            <h3>Skill gaps</h3>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(selected.gaps && selected.gaps.length > 0 ? selected.gaps : []).map((gap) => (
                <span key={gap} className="chip r">
                  {gap}
                </span>
              ))}
              {(!selected.gaps || selected.gaps.length === 0) && (
                <span className="mu" style={{ fontSize: 13 }}>No skill gaps recorded.</span>
              )}
            </div>

            <h3>Suggested interview questions</h3>
            {selected.questions && selected.questions.length > 0 ? (
              <ul>
                {selected.questions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            ) : (
              <p className="mu" style={{ fontSize: 13 }}>No interview questions generated yet.</p>
            )}

            <h3>Move to stage</h3>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              {PIPELINE_STAGES.map((stage) => (
                <button
                  key={stage}
                  type="button"
                  className={`chip ${selected.stage === stage ? 'on' : ''}`}
                  onClick={() => onMoveStage(selected.id, stage)}
                >
                  {stage}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

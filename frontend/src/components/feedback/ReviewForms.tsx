import React, { useCallback, useEffect, useState } from 'react';
import { BellRing, CheckCircle2, ClipboardList, Send, Sparkles, X } from 'lucide-react';
import { Candidate, Panelist } from '../../types/recruitment';
import { apiClient } from '../../services/apiClient';

interface FeedbackFormRecord {
  id: string;
  candidate_id: string;
  candidate_name: string;
  role: string;
  panelist_name: string;
  panelist_email: string;
  hr_email: string;
  token: string;
  technical_rating?: number;
  communication_rating?: number;
  problem_solving_rating?: number;
  remarks?: string;
  decision?: string;
  status: 'pending' | 'submitted';
  created_at: string;
  submitted_at?: string;
}

interface ReviewFormsProps {
  candidates: Candidate[];
  panelists?: Panelist[];
  userEmail: string;
  onNotify: (msg: string) => void;
  onShortlistCandidate?: (candidateId: string) => void;
  onNavigateToPanelists?: () => void;
}

export function ReviewForms({
  candidates,
  panelists = [],
  userEmail,
  onNotify,
  onShortlistCandidate,
  onNavigateToPanelists,
}: ReviewFormsProps) {
  const [forms, setForms] = useState<FeedbackFormRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [candidateId, setCandidateId] = useState(candidates[0]?.id || '');
  const [panelistName, setPanelistName] = useState('');
  const [panelistEmail, setPanelistEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [panelistError, setPanelistError] = useState(false);

  const [activeToken, setActiveToken] = useState<string | null>(null);
  const [techRating, setTechRating] = useState(4);
  const [commRating, setCommRating] = useState(4);
  const [psRating, setPsRating] = useState(4);
  const [decision, setDecision] = useState<'strong_hire' | 'hire' | 'hold' | 'no_hire'>('hire');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [summaries, setSummaries] = useState<Record<string, string>>({});

  const loadForms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.listFeedbackForms();
      setForms((res.forms || []) as FeedbackFormRecord[]);
    } catch {
      onNotify('Unable to load review forms');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadForms();
  }, [loadForms]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const cand = candidates.find((c) => c.id === candidateId);
    if (!cand || !panelistName.trim() || !panelistEmail.trim()) {
      onNotify('Select a candidate and enter panelist name & email');
      return;
    }
    setSending(true);
    setPanelistError(false);
    try {
      const res = await apiClient.sendFeedbackForm({
        candidate_id: cand.id,
        candidate_name: cand.name,
        role: cand.role,
        panelist_name: panelistName.trim(),
        panelist_email: panelistEmail.trim(),
        hr_email: userEmail || 'hr@hireloop.local',
        app_base_url: window.location.origin,
      });
      onNotify(
        res.email_sent
          ? `Feedback form emailed to ${panelistEmail}`
          : 'Feedback form created (configure SMTP/Gmail to send email)'
      );
      setPanelistName('');
      setPanelistEmail('');
      await loadForms();
    } catch (err: any) {
      const msg = err?.message || 'Failed to send feedback form';
      if (msg.toLowerCase().includes('not a panelist')) {
        setPanelistError(true);
      }
      onNotify(msg);
    } finally {
      setSending(false);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeToken) return;
    setSubmitting(true);
    try {
      const res = await apiClient.submitFeedbackForm(activeToken, {
        technical_rating: techRating,
        communication_rating: commRating,
        problem_solving_rating: psRating,
        remarks,
        decision,
      });
      onNotify(
        res.hr_notified
          ? 'Feedback submitted & HR notified via email ✓'
          : 'Feedback submitted ✓'
      );
      setActiveToken(null);
      setRemarks('');
      await loadForms();
    } catch {
      onNotify('Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemindPending = async () => {
    try {
      const res = await apiClient.remindPendingFeedback(true);
      onNotify(`Sent reminders for ${res.reminded_count} pending form(s)`);
    } catch {
      onNotify('Failed to send reminders');
    }
  };

  const handleAiSummary = async (cid: string) => {
    try {
      const res = await apiClient.getFeedbackAiSummary(cid);
      setSummaries((prev) => ({ ...prev, [cid]: res.summary }));
    } catch {
      onNotify('Unable to generate AI panel summary');
    }
  };

  return (
    <div className="pg">
      <div className="row" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1>Review Forms</h1>
          <p className="mu">
            Send post-interview feedback forms to panelists, track submissions, and review AI panel summaries.
          </p>
        </div>
        <div className="sp" />
        <button type="button" className="bt" onClick={handleRemindPending}>
          <BellRing size={16} /> Remind Pending (Slack / Teams)
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 12,
        }}
      >
        <div className="cd" style={{ padding: 14 }}>
          <span className="mu" style={{ fontSize: 12 }}>Total Forms</span>
          <b style={{ display: 'block', fontSize: 22, marginTop: 4 }}>{forms.length}</b>
        </div>
        <div className="cd" style={{ padding: 14 }}>
          <span className="mu" style={{ fontSize: 12 }}>Submitted</span>
          <b style={{ display: 'block', fontSize: 22, marginTop: 4, color: '#10B981' }}>
            {forms.filter((f) => f.status === 'submitted').length}
          </b>
        </div>
        <div className="cd" style={{ padding: 14 }}>
          <span className="mu" style={{ fontSize: 12 }}>Pending</span>
          <b style={{ display: 'block', fontSize: 22, marginTop: 4, color: '#F59E0B' }}>
            {forms.filter((f) => f.status === 'pending').length}
          </b>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 16,
          alignItems: 'start',
        }}
      >
        <form className="cd fm2" onSubmit={handleSend} style={{ display: 'grid', gap: 14 }}>
        <div className="row" style={{ gap: 8 }}>
          <ClipboardList size={18} />
          <h3 style={{ margin: 0 }}>Send Post-Interview Feedback Form</h3>
        </div>
        <div style={{ display: 'grid', gap: 12 }}>
          <div className="fd">
            <label htmlFor="rf-candidate">Candidate</label>
            <select
              id="rf-candidate"
              value={candidateId}
              onChange={(e) => setCandidateId(e.target.value)}
            >
              <option value="">Select candidate…</option>
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.role})
                </option>
              ))}
            </select>
          </div>
          <div className="fd">
            <label htmlFor="rf-panelist-name">Panelist Name</label>
            <input
              id="rf-panelist-name"
              type="text"
              placeholder="Enter panelist name"
              value={panelistName}
              onChange={(e) => {
                setPanelistName(e.target.value);
                setPanelistError(false);
              }}
            />
          </div>
          <div className="fd">
            <label htmlFor="rf-panelist-email">Panelist Email</label>
            <input
              id="rf-panelist-email"
              type="email"
              placeholder="Enter registered panelist email"
              value={panelistEmail}
              onChange={(e) => {
                setPanelistEmail(e.target.value);
                setPanelistError(false);
              }}
            />
          </div>
          {panelistError && (
            <div style={{ fontSize: 13, color: '#EF4444' }}>
              Not a panelist. Please add them as a panelist{' '}
              <button
                type="button"
                onClick={() => onNavigateToPanelists?.()}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: '#3B82F6',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  font: 'inherit',
                  fontWeight: 600,
                }}
              >
                here
              </button>
              .
            </div>
          )}
          <div>
            <button type="submit" className="bt pr" disabled={sending}>
              <Send size={15} /> {sending ? 'Sending…' : 'Send Form'}
            </button>
          </div>
        </div>
      </form>

      <div className="cd" style={{ display: 'grid', gap: 12 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0 }}>Registered Panelists</h3>
          <span className="mu" style={{ fontSize: 12 }}>
            {panelists.length} available
          </span>
        </div>
        {panelists.length === 0 ? (
          <p className="mu" style={{ margin: 0, fontSize: 13 }}>
            No panelists registered yet.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 8, maxHeight: 320, overflowY: 'auto' }}>
            {panelists.map((p) => {
              const isSelected =
                panelistEmail.trim().toLowerCase() === (p.email || '').trim().toLowerCase() &&
                Boolean(p.email);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPanelistName(p.name);
                    setPanelistEmail(p.email || '');
                    setPanelistError(false);
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: isSelected ? '1px solid var(--ac)' : '1px solid var(--bd)',
                    background: isSelected ? 'var(--gl)' : 'var(--bg)',
                    cursor: 'pointer',
                    display: 'grid',
                    gap: 2,
                  }}
                >
                  <b style={{ fontSize: 13 }}>{p.name}</b>
                  <span className="mu" style={{ fontSize: 12 }}>
                    {p.role}
                    {p.email ? ` • ${p.email}` : ' • No email'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      </div>

      {loading ? (
        <div className="cd">Loading review forms…</div>
      ) : forms.length === 0 ? (
        <div className="cd" style={{ textAlign: 'center', padding: 36 }}>
          <p className="mu">No feedback forms sent yet. Send one above after an interview completes.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {forms.map((f) => (
            <div key={f.id} className="cd" style={{ display: 'grid', gap: 10 }}>
              <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <b>{f.candidate_name}</b>{' '}
                  <span className="mu" style={{ fontSize: 13 }}>
                    ({f.role}) · Panelist: {f.panelist_name} ({f.panelist_email})
                  </span>
                </div>
                <div className="sp" />
                <span className={`chip ${f.status === 'submitted' ? 'g' : ''}`}>
                  {f.status === 'submitted' ? 'Submitted' : 'Pending'}
                </span>
                {f.status === 'pending' && (
                  <button
                    type="button"
                    className="bt pr"
                    onClick={() => setActiveToken(f.token)}
                  >
                    Fill Form
                  </button>
                )}
                {f.status === 'submitted' && (
                  <>
                    <button
                      type="button"
                      className="bt"
                      onClick={() => handleAiSummary(f.candidate_id)}
                    >
                      <Sparkles size={14} /> AI Summary
                    </button>
                    {onShortlistCandidate && (
                      <button
                        type="button"
                        className="bt pr"
                        onClick={() => onShortlistCandidate(f.candidate_id)}
                      >
                        <CheckCircle2 size={14} /> Shortlist
                      </button>
                    )}
                  </>
                )}
              </div>

              {f.status === 'submitted' && (
                <div style={{ fontSize: 13, display: 'grid', gap: 6 }}>
                  <div className="row" style={{ flexWrap: 'wrap', gap: 14 }}>
                    <span>
                      Technical: <b>{f.technical_rating}/5</b>
                    </span>
                    <span>
                      Communication: <b>{f.communication_rating}/5</b>
                    </span>
                    <span>
                      Problem Solving: <b>{f.problem_solving_rating}/5</b>
                    </span>
                    <span>
                      Decision: <b style={{ textTransform: 'capitalize' }}>{f.decision?.replace('_', ' ')}</b>
                    </span>
                  </div>
                  {f.remarks && (
                    <p className="mu" style={{ margin: 0 }}>
                      Remarks: {f.remarks}
                    </p>
                  )}
                </div>
              )}

              {summaries[f.candidate_id] && (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: 'rgba(109, 94, 248, 0.1)',
                    fontSize: 13,
                  }}
                >
                  <b>AI Panel Summary:</b> {summaries[f.candidate_id]}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {activeToken && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.55)',
            backdropFilter: 'blur(4px)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 80,
            padding: 20,
          }}
        >
          <form
            className="cd fm2"
            onSubmit={handleSubmitForm}
            style={{
              width: '100%',
              maxWidth: 520,
              display: 'grid',
              gap: 16,
              padding: 24,
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.3)',
            }}
          >
            <div className="row" style={{ alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ClipboardList size={18} />
                <h3 style={{ margin: 0 }}>Panelist Interview Feedback</h3>
              </div>
              <div className="sp" />
              <button
                type="button"
                className="ib"
                onClick={() => setActiveToken(null)}
                aria-label="Close form"
              >
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 12,
              }}
            >
              <div className="fd">
                <label htmlFor="fb-tech">Technical (1-5)</label>
                <input
                  id="fb-tech"
                  type="number"
                  min={1}
                  max={5}
                  value={techRating}
                  onChange={(e) => setTechRating(Number(e.target.value))}
                />
              </div>
              <div className="fd">
                <label htmlFor="fb-comm">Communication (1-5)</label>
                <input
                  id="fb-comm"
                  type="number"
                  min={1}
                  max={5}
                  value={commRating}
                  onChange={(e) => setCommRating(Number(e.target.value))}
                />
              </div>
              <div className="fd">
                <label htmlFor="fb-ps">Problem Solving (1-5)</label>
                <input
                  id="fb-ps"
                  type="number"
                  min={1}
                  max={5}
                  value={psRating}
                  onChange={(e) => setPsRating(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="fd">
              <label htmlFor="fb-decision">Decision</label>
              <select
                id="fb-decision"
                value={decision}
                onChange={(e) =>
                  setDecision(e.target.value as 'strong_hire' | 'hire' | 'hold' | 'no_hire')
                }
              >
                <option value="strong_hire">Strong Hire</option>
                <option value="hire">Hire</option>
                <option value="hold">Hold</option>
                <option value="no_hire">No Hire</option>
              </select>
            </div>

            <div className="fd">
              <label htmlFor="fb-remarks">Remarks</label>
              <textarea
                id="fb-remarks"
                rows={4}
                placeholder="Share interview notes, strengths, or concerns…"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>

            <div className="row" style={{ justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="bt"
                onClick={() => setActiveToken(null)}
              >
                Cancel
              </button>
              <button type="submit" className="bt pr" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit Feedback'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

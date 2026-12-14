import React, { useState } from 'react';
import { Briefcase, Calendar, CalendarPlus, FileCheck2, Plus, Sparkles, Timer, Users, Video, X } from 'lucide-react';
import { Candidate, NavTab, Panelist } from '../../types/recruitment';
import { Avatar, PanelistPic, Sparkline } from '../common/HireloopUI';

interface AnalyticsDashboardProps {
  candidates: Candidate[];
  panelists: Panelist[];
  analytics: Record<string, unknown> | null;
  userEmail?: string;
  onAddPanelist: (name: string, role: string, email?: string) => Promise<void>;
  onNavigate: (tab: NavTab) => void;
  onNotify: (msg: string) => void;
}

export function AnalyticsDashboard({
  candidates,
  panelists,
  analytics,
  userEmail,
  onAddPanelist,
  onNavigate,
  onNotify,
}: AnalyticsDashboardProps) {
  const rawName = (userEmail || 'Recruiter').split('@')[0];
  const displayName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const totalCandidates = candidates.length;
  const screenedCount = candidates.filter((c) => c.stage !== 'New').length;
  const interviewCount = candidates.filter((c) => c.stage === 'Interview Scheduled').length;
  const feedbackPendingCount = candidates.filter((c) => c.stage === 'Feedback Pending').length;
  const offerCount = candidates.filter((c) => c.stage === 'Offer').length;

  const openRoles =
    typeof analytics?.open_jobs === 'number'
      ? analytics.open_jobs
      : typeof analytics?.total_jobs === 'number'
        ? analytics.total_jobs
        : 0;

  const kpiCards = [
    { label: 'Open roles', value: String(openRoles), points: [20, 40, 35, 60, 55, 80], Icon: Briefcase },
    { label: 'Screened candidates', value: String(totalCandidates), points: [10, 30, 45, 50, 70, 90], Icon: Users },
    { label: 'Interviews scheduled', value: String(interviewCount), points: [50, 30, 60, 40, 75, 85], Icon: Calendar },
    { label: 'Panelists', value: String(panelists.length), points: [20, 30, 40, 50, 60, 70], Icon: Timer },
  ];

  const funnel = [
    { label: 'Applied / Screened', count: totalCandidates, color: '#6D5EF8' },
    { label: 'AI Shortlisted', count: screenedCount, color: '#8B5CF6' },
    { label: 'Interview Scheduled', count: interviewCount, color: '#22D3EE' },
    { label: 'Feedback Pending', count: feedbackPendingCount, color: '#F59E0B' },
    { label: 'Offer', count: offerCount, color: '#10B981' },
  ];
  const funnelTotal = funnel.reduce((sum, item) => sum + item.count, 0);
  const donutRadius = 50;
  const donutCircumference = 2 * Math.PI * donutRadius;

  const roleCounts = candidates.reduce<Record<string, number>>((acc, c) => {
    const r = c.role || 'Unspecified Role';
    acc[r] = (acc[r] || 0) + 1;
    return acc;
  }, {});
  const topRoles = Object.entries(roleCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const topCandidates = [...candidates].sort((a, b) => b.score - a.score).slice(0, 3);

  const countFreeSlots = (p: Panelist) => {
    const day0 = p.availability?.[0] || '0010100';
    return day0.split('').filter((c) => c === '0').length;
  };

  const handleCreatePanelist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newRole.trim()) {
      onNotify('Name and role are required');
      return;
    }
    setSubmitting(true);
    try {
      await onAddPanelist(newName.trim(), newRole.trim(), newEmail.trim() || undefined);
      setNewName('');
      setNewRole('');
      setNewEmail('');
      setShowAddForm(false);
    } catch {
      onNotify('Failed to add panelist');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pg">
      <h1>Good morning, {displayName} 👋</h1>
      <p className="mu">Here’s what’s happening across your hiring pipeline today.</p>

      <div className="g4">
        {kpiCards.map(({ label, value, points, Icon }) => (
          <div key={label} className="cd hv">
            <div className="row mu">
              <Icon size={18} />
              {label}
            </div>
            <div className="sv">{value}</div>
            <Sparkline points={points} />
          </div>
        ))}
      </div>

      <div className="g2">
        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <div className="cd" style={{ display: 'grid', gap: 14 }}>
          <div className="row">
            <h3 style={{ margin: 0 }}>Hiring funnel</h3>
            <span className="sp" />
            <span className="chip">{totalCandidates} total</span>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ position: 'relative', width: 132, height: 132, flexShrink: 0 }}>
              <svg width="132" height="132" viewBox="0 0 132 132" aria-label="Hiring funnel donut chart">
                <circle
                  cx="66"
                  cy="66"
                  r={donutRadius}
                  fill="none"
                  stroke="var(--bd)"
                  strokeWidth="14"
                />
                {(() => {
                  let offset = 0;
                  return funnel.map((f) => {
                    const pct = funnelTotal > 0 ? f.count / funnelTotal : 0;
                    const dash = pct * donutCircumference;
                    const el = (
                      <circle
                        key={f.label}
                        cx="66"
                        cy="66"
                        r={donutRadius}
                        fill="none"
                        stroke={f.color}
                        strokeWidth="14"
                        strokeDasharray={`${dash} ${donutCircumference - dash}`}
                        strokeDashoffset={-offset}
                        transform="rotate(-90 66 66)"
                        strokeLinecap="butt"
                        style={{ transition: 'stroke-dasharray 0.4s ease' }}
                      />
                    );
                    offset += dash;
                    return el;
                  });
                })()}
              </svg>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }}
              >
                <b style={{ fontSize: 20, lineHeight: 1 }}>{totalCandidates}</b>
                <span className="mu" style={{ fontSize: 10, marginTop: 3 }}>
                  Candidates
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 8, flex: 1, minWidth: 160 }}>
              {funnel.map((f) => {
                const pct = funnelTotal > 0 ? Math.round((f.count / funnelTotal) * 100) : 0;
                return (
                  <div key={f.label} className="row" style={{ fontSize: 12 }}>
                    <span
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: '50%',
                        background: f.color,
                        flexShrink: 0,
                      }}
                    />
                    <span>{f.label}</span>
                    <span className="sp" />
                    <b>{f.count}</b>
                    <span className="mu" style={{ fontSize: 11, minWidth: 30, textAlign: 'right' }}>
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {topRoles.length > 0 && (
            <div style={{ borderTop: '1px solid var(--bd)', paddingTop: 12, display: 'grid', gap: 8 }}>
              <span className="mu" style={{ fontSize: 12, fontWeight: 600 }}>
                Active roles ({topRoles.length})
              </span>
              <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
                {topRoles.map(([role, count]) => (
                  <span key={role} className="chip" style={{ fontSize: 12 }}>
                    {role} · <b>{count}</b>
                  </span>
                ))}
              </div>
            </div>
          )}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 16,
            }}
          >
            <div className="cd" style={{ display: 'grid', gap: 10 }}>
              <div className="row">
                <FileCheck2 size={16} />
                <h3 style={{ margin: 0, fontSize: 15 }}>Applications this week</h3>
                <span className="sp" />
                <span className="chip g">{totalCandidates}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 8,
                  height: 76,
                  paddingTop: 8,
                }}
                aria-label="Applications bar chart"
              >
                {[
                  {
                    label: 'New',
                    val: Math.max(0, totalCandidates - screenedCount - interviewCount - feedbackPendingCount - offerCount),
                    color: '#6D5EF8',
                  },
                  { label: 'Shortlist', val: screenedCount, color: '#8B5CF6' },
                  { label: 'Interview', val: interviewCount, color: '#22D3EE' },
                  { label: 'Offer', val: offerCount, color: '#10B981' },
                ].map((bar) => {
                  const pct = totalCandidates > 0 ? Math.max(12, Math.round((bar.val / totalCandidates) * 100)) : 12;
                  return (
                    <div
                      key={bar.label}
                      style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 4,
                        height: '100%',
                        justifyContent: 'flex-end',
                      }}
                    >
                      <span style={{ fontSize: 11, fontWeight: 600 }}>{bar.val}</span>
                      <div
                        style={{
                          width: '100%',
                          height: `${pct}%`,
                          background: bar.color,
                          borderRadius: '6px 6px 2px 2px',
                          minHeight: 6,
                          transition: 'height 0.3s ease',
                        }}
                      />
                      <span className="mu" style={{ fontSize: 10 }}>
                        {bar.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="cd" style={{ display: 'grid', gap: 10 }}>
              <div className="row">
                <Calendar size={16} />
                <h3 style={{ margin: 0, fontSize: 15 }}>Interviews scheduled</h3>
                <span className="sp" />
                <span className="chip">{interviewCount}</span>
              </div>
              <div style={{ display: 'grid', gap: 6, fontSize: 13 }}>
                <div className="row">
                  <span className="mu">Scheduled</span>
                  <span className="sp" />
                  <b>{interviewCount}</b>
                </div>
                <div className="row">
                  <span className="mu">Feedback Pending</span>
                  <span className="sp" />
                  <b>{feedbackPendingCount}</b>
                </div>
                <div className="row">
                  <span className="mu">Available Panelists</span>
                  <span className="sp" />
                  <b>{panelists.length}</b>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 16 }}>
          <div
            className="cd"
            style={{
              background: 'linear-gradient(135deg, rgba(109,94,248,.2), rgba(34,211,238,.18))',
            }}
          >
            <div className="row">
              <Sparkles size={18} />
              <h3>AI insight</h3>
            </div>
            <p className="mu">
              {feedbackPendingCount > 0
                ? `${feedbackPendingCount} candidate(s) are currently in Feedback Pending. Want me to remind the panel?`
                : totalCandidates > 0
                  ? `${totalCandidates} candidate(s) in your pipeline. Ask the copilot to shortlist or schedule interviews.`
                  : 'No candidates screened yet. Upload a job description and resumes to get started.'}
            </p>
            <button type="button" className="bt pr" onClick={() => onNavigate('assistant')}>
              Ask copilot
            </button>
          </div>

          <div className="cd">
            <h3 style={{ marginBottom: 10 }}>Top candidates</h3>
            {topCandidates.length === 0 ? (
              <p className="mu" style={{ fontSize: 13 }}>
                No screened candidates in database yet.
              </p>
            ) : (
              topCandidates.map((cand, idx) => (
                <div key={cand.id} className="rs">
                  <Avatar name={cand.name} index={idx} />
                  <div>
                    <b>{cand.name}</b>
                    <div className="mu" style={{ fontSize: 12 }}>
                      {cand.role} · {cand.stage}
                    </div>
                  </div>
                  <span className="sp" />
                  <span className="chip g">
                    <Video size={14} /> {cand.score}%
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="cd" style={{ marginTop: 16 }}>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <h3>Panelists · {panelists.length} total</h3>
          <span className="sp" />
          <button type="button" className="bt" onClick={() => setShowAddForm((v) => !v)}>
            {showAddForm ? <X size={16} /> : <Plus size={16} />}
            {showAddForm ? 'Cancel' : 'Add panelist'}
          </button>
          <button type="button" className="bt pr" onClick={() => onNavigate('schedule')}>
            <CalendarPlus size={18} /> Schedule interview
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleCreatePanelist}
            className="pn"
            style={{ marginTop: 12, flexWrap: 'wrap' }}
          >
            <input
              type="text"
              placeholder="Panelist name (e.g. Priya Sharma)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              style={{
                flex: '1 1 180px',
                padding: '9px 12px',
                borderRadius: 10,
                border: '1px solid var(--bd)',
                background: 'var(--cd)',
              }}
            />
            <input
              type="text"
              placeholder="Role (e.g. Staff Engineer)"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              style={{
                flex: '1 1 180px',
                padding: '9px 12px',
                borderRadius: 10,
                border: '1px solid var(--bd)',
                background: 'var(--cd)',
              }}
            />
            <input
              type="email"
              placeholder="Work email (optional)"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              style={{
                flex: '1 1 180px',
                padding: '9px 12px',
                borderRadius: 10,
                border: '1px solid var(--bd)',
                background: 'var(--cd)',
              }}
            />
            <button type="submit" className="bt pr" disabled={submitting}>
              {submitting ? 'Adding…' : 'Save panelist'}
            </button>
          </form>
        )}

        {panelists.length === 0 ? (
          <p className="mu" style={{ marginTop: 14, fontSize: 13 }}>
            No panelists in database yet. Click <b>Add panelist</b> above to add interviewers and view their availability.
          </p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
              gap: 12,
              marginTop: 14,
            }}
          >
            {panelists.map((p, i) => {
              const freeCount = countFreeSlots(p);
              return (
                <div key={p.id} className="pn">
                  <PanelistPic index={i} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ fontSize: 14 }}>{p.name}</b>
                    <div className="mu" style={{ fontSize: 12 }}>
                      {p.role}
                    </div>
                    <span className={`chip ${freeCount ? 'g' : 'r'}`} style={{ marginTop: 6 }}>
                      {freeCount ? `${freeCount} slots free` : 'Fully booked'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { Check, Plus, Trash2, Video, X } from 'lucide-react';
import { Candidate, Panelist } from '../../types/recruitment';
import { Avatar, PanelistPic } from '../common/HireloopUI';

interface ScheduleResult {
  calendar_created?: boolean;
  invites_sent?: boolean;
  meet_link?: string | null;
  message?: string;
}

interface ScheduleInterviewProps {
  candidates: Candidate[];
  panelists: Panelist[];
  onAddPanelist: (name: string, role: string, email?: string) => Promise<void>;
  onDeletePanelist?: (panelistId: string, name: string) => Promise<void>;
  onScheduleBulk: (
    candidateIds: string[],
    panelistIds: string[],
    slot: string,
    day: string
  ) => Promise<ScheduleResult>;
  onNotify: (msg: string) => void;
}

const TIME_SLOTS = ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];

function getNextThreeDays(): string[] {
  const days: string[] = [];
  const now = new Date();
  for (let i = 0; i < 3; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const weekday = d.toLocaleDateString('en-US', { weekday: 'short' });
    const month = d.toLocaleDateString('en-US', { month: 'short' });
    days.push(`${weekday} ${d.getDate()} ${month}`);
  }
  return days;
}

const DAYS = getNextThreeDays();

export function ScheduleInterview({
  candidates,
  panelists,
  onAddPanelist,
  onDeletePanelist,
  onScheduleBulk,
  onNotify,
}: ScheduleInterviewProps) {
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>(
    candidates.slice(0, 2).map((c) => c.id)
  );
  const [selectedPanelists, setSelectedPanelists] = useState<string[]>(
    panelists.slice(0, 2).map((p) => p.id)
  );
  const [dayIndex, setDayIndex] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState(false);
  const [scheduleResult, setScheduleResult] = useState<ScheduleResult | null>(null);
  const [bookedSlots, setBookedSlots] = useState<Record<string, boolean>>({});

  const isPastSlot = (dIdx: number, sIdx: number) => {
    if (dIdx !== 0) return false;
    const slotHour = parseInt(TIME_SLOTS[sIdx].split(':')[0], 10);
    return slotHour <= new Date().getHours();
  };

  const isFree = (panelist: Panelist, dIdx: number, sIdx: number) => {
    if (isPastSlot(dIdx, sIdx)) return false;
    const pattern = panelist.availability?.[dIdx] || '0010100';
    return pattern[sIdx] === '0';
  };

  const commonFreeSlots = TIME_SLOTS.map(
    (_, sIdx) =>
      selectedPanelists.length > 0 &&
      selectedPanelists.every((pid) => {
        const p = panelists.find((x) => x.id === pid);
        return p ? isFree(p, dayIndex, sIdx) : false;
      })
  );

  const toggleCandidate = (id: string) => {
    setSelectedCandidates((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setSelectedSlot(null);
  };

  const togglePanelist = (id: string) => {
    setSelectedPanelists((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setSelectedSlot(null);
  };

  const handlePickSlot = (panelistId: string, sIdx: number) => {
    if (!selectedPanelists.includes(panelistId)) {
      setSelectedPanelists((prev) => [...prev, panelistId]);
    }
    setSelectedSlot(sIdx);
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
    } finally {
      setSubmitting(false);
    }
  };

  const handleBook = async () => {
    if (!selectedCandidates.length || !selectedPanelists.length) {
      onNotify('Choose candidates and panelists first');
      return;
    }
    if (selectedSlot === null || !commonFreeSlots[selectedSlot]) {
      onNotify('Pick a slot where all panelists are free');
      return;
    }
    setBooking(true);
    setScheduleResult(null);
    try {
      const res = await onScheduleBulk(
        selectedCandidates,
        selectedPanelists,
        TIME_SLOTS[selectedSlot],
        DAYS[dayIndex]
      );
      setScheduleResult(res);
      setBookedSlots((prev) => {
        const next = { ...prev };
        selectedPanelists.forEach((pid) => {
          next[`${dayIndex}-${pid}-${selectedSlot}`] = true;
        });
        return next;
      });
      setSelectedCandidates([]);
      setSelectedPanelists([]);
      setSelectedSlot(null);
    } catch (err) {
      setScheduleResult({
        calendar_created: false,
        invites_sent: false,
        message: err instanceof Error ? err.message : 'Failed to schedule interview.',
      });
    } finally {
      setBooking(false);
    }
  };

  const eligibleCandidates = candidates.filter(
    (c) => c.stage === 'New' || c.stage === 'AI Shortlisted' || c.stage === 'Interview Scheduled'
  );

  return (
    <div className="pg">
      <h1>Schedule Interview</h1>
      <p className="mu">
        Pick candidates, then choose panelists from their live Google Calendar availability.
      </p>

      <div className="cd">
        <h3>1 · Candidates</h3>
        <div className="tabs" style={{ marginTop: 12 }}>
          {eligibleCandidates.map((c) => {
            const active = selectedCandidates.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                className={`chip ${active ? 'on' : ''}`}
                onClick={() => toggleCandidate(c.id)}
              >
                {active && <Check size={14} />}
                {c.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="cd" style={{ marginTop: 16 }}>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <h3>2 · Panelists &amp; availability</h3>
          <span className="sp" />
          <div className="tabs">
            {DAYS.map((d, k) => (
              <button
                key={d}
                type="button"
                className={`chip ${dayIndex === k ? 'on' : ''}`}
                onClick={() => {
                  setDayIndex(k);
                  setSelectedSlot(null);
                }}
              >
                {k === 0 ? `Today · ${d}` : k === 1 ? `Tomorrow · ${d}` : d}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="bt"
            onClick={() => setShowAddForm((v) => !v)}
          >
            {showAddForm ? <X size={16} /> : <Plus size={16} />}
            {showAddForm ? 'Cancel' : 'Add panelist'}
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

        <p className="mu" style={{ fontSize: 13, margin: '8px 0 14px' }}>
          Click a name to add a panelist. Green slots are free (IST); striped slots are busy. Click a
          green slot to propose a time.
        </p>

        <div className="sgw">
          <div className="sg">
            <span />
            {TIME_SLOTS.map((t, sIdx) => (
              <div key={t} className={`h ${commonFreeSlots[sIdx] ? 'ok' : ''}`}>
                {t}
                {commonFreeSlots[sIdx] && (
                  <>
                    <br />
                    all free
                  </>
                )}
              </div>
            ))}

            {panelists.map((p, pIdx) => {
              const isSelected = selectedPanelists.includes(p.id);
              return (
                <React.Fragment key={p.id}>
                  <div
                    className={`p ${isSelected ? 'on' : ''}`}
                    onClick={() => togglePanelist(p.id)}
                  >
                    <PanelistPic index={pIdx} size={36} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <b style={{ fontSize: 13 }}>{p.name}</b>
                      <div className="mu" style={{ fontSize: 11 }}>
                        {p.role}
                      </div>
                    </div>
                    {onDeletePanelist && (
                      <button
                        type="button"
                        title={`Delete ${p.name}`}
                        aria-label={`Delete ${p.name}`}
                        onClick={async (e) => {
                          e.stopPropagation();
                          try {
                            await onDeletePanelist(p.id, p.name);
                            setSelectedPanelists((prev) => prev.filter((id) => id !== p.id));
                          } catch (err: any) {
                            onNotify(err?.message || 'Failed to delete panelist');
                          }
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--mu)',
                          cursor: 'pointer',
                          padding: 4,
                          borderRadius: 6,
                          display: 'inline-flex',
                          alignItems: 'center',
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  {TIME_SLOTS.map((t, sIdx) => {
                    if (isPastSlot(dayIndex, sIdx)) {
                      return (
                        <div
                          key={`${p.id}-${t}`}
                          className="cl b"
                          title="Past time slot — cannot schedule"
                          onClick={() => onNotify('Cannot schedule an interview in the past')}
                          style={{
                            background: 'rgba(239, 68, 68, 0.22)',
                            borderColor: '#EF4444',
                            color: '#EF4444',
                            cursor: 'not-allowed',
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: 11,
                            fontWeight: 600,
                          }}
                        >
                          Past
                        </div>
                      );
                    }
                    if (isFree(p, dayIndex, sIdx)) {
                      const isBooked = bookedSlots[`${dayIndex}-${p.id}-${sIdx}`];
                      return (
                        <div
                          key={`${p.id}-${t}`}
                          className={`cl f ${selectedSlot === sIdx && isSelected ? 's' : ''}`}
                          onClick={() => !isBooked && handlePickSlot(p.id, sIdx)}
                          style={{
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: 11,
                            fontWeight: 600,
                            ...(isBooked
                              ? {
                                  background: 'rgba(109, 94, 248, 0.22)',
                                  borderColor: 'var(--ac)',
                                  color: 'var(--ac)',
                                  cursor: 'default',
                                }
                              : {}),
                          }}
                        >
                          {isBooked ? 'Scheduled' : selectedSlot === sIdx && isSelected ? 'Selected' : 'Free'}
                        </div>
                      );
                    }
                    return (
                      <div
                        key={`${p.id}-${t}`}
                        className="cl b"
                        style={{
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: 11,
                          fontWeight: 600,
                          color: 'var(--mu)',
                        }}
                      >
                        Busy
                      </div>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      <div
        className="cd"
        style={{
          marginTop: 16,
          background: 'linear-gradient(135deg, rgba(109,94,248,.16), rgba(34,211,238,.14))',
        }}
      >
        <h3>3 · Review</h3>
        <div className="row" style={{ flexWrap: 'wrap', margin: '12px 0' }}>
          <div className="row">
            {selectedCandidates.map((cid, idx) => {
              const cand = candidates.find((c) => c.id === cid);
              return cand ? <Avatar key={cid} name={cand.name} index={idx} size={34} /> : null;
            })}
            <span>
              {selectedCandidates.length} candidate{selectedCandidates.length === 1 ? '' : 's'}
            </span>
          </div>
          <span className="mu">with</span>
          <div className="row">
            {selectedPanelists.length ? (
              selectedPanelists.map((pid, idx) => (
                <PanelistPic key={pid} index={idx} size={34} />
              ))
            ) : (
              <span className="mu">no panelists yet</span>
            )}
          </div>
          <span className="mu">
            {selectedSlot !== null ? `at ${TIME_SLOTS[selectedSlot]} IST, ${DAYS[dayIndex]}` : ''}
          </span>
        </div>
        <button type="button" className="bt pr" onClick={handleBook} disabled={booking}>
          <Video size={18} /> {booking ? 'Creating Meet & sending invites…' : 'Create Google Meet & send invites'}
        </button>

        {scheduleResult && (
          <div
            style={{
              marginTop: 14,
              padding: '12px 16px',
              borderRadius: 12,
              border: `1px solid ${
                scheduleResult.calendar_created && scheduleResult.invites_sent
                  ? 'rgba(22, 163, 74, 0.5)'
                  : 'rgba(239, 68, 68, 0.5)'
              }`,
              background:
                scheduleResult.calendar_created && scheduleResult.invites_sent
                  ? 'rgba(22, 163, 74, 0.14)'
                  : 'rgba(239, 68, 68, 0.14)',
              color:
                scheduleResult.calendar_created && scheduleResult.invites_sent
                  ? '#16A34A'
                  : '#EF4444',
              fontSize: 13,
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div>{scheduleResult.message}</div>
              {scheduleResult.meet_link && (
                <a
                  href={scheduleResult.meet_link}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: 'inherit', textDecoration: 'underline', fontWeight: 600 }}
                >
                  Open Google Meet: {scheduleResult.meet_link}
                </a>
              )}
            </div>
            <button
              type="button"
              className="ib"
              style={{ width: 30, height: 30 }}
              onClick={() => setScheduleResult(null)}
              aria-label="Dismiss status"
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

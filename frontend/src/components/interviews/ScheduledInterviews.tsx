import React, { useEffect, useState } from 'react';
import { Calendar, Clock, ExternalLink, FileText, User, Video, X } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { Avatar, PanelistPic, ScoreRing } from '../common/HireloopUI';

interface ScheduledInterviewItem {
  id: string;
  candidate_id: string;
  candidate_name: string;
  candidate_email: string;
  candidate_role: string;
  match_score: number;
  source_filename: string;
  panelist: string;
  start_datetime: string;
  end_datetime: string;
  timezone: string;
  meet_link: string;
  status: string;
  title: string;
}

export function ScheduledInterviews({ onGoSchedule }: { onGoSchedule: () => void }) {
  const [interviews, setInterviews] = useState<ScheduledInterviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'today' | 'all'>('all');
  const [drawerMode, setDrawerMode] = useState<{
    type: 'candidate' | 'panelist' | 'resume';
    item: ScheduledInterviewItem;
  } | null>(null);

  useEffect(() => {
    setLoading(true);
    apiClient
      .getScheduledInterviews()
      .then((res) => {
        if (Array.isArray(res.interviews)) {
          setInterviews(res.interviews);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const todayStr = new Date().toLocaleDateString('en-CA');
  const now = new Date();
  const displayed =
    filter === 'today'
      ? interviews.filter((i) => (i.start_datetime || '').slice(0, 10) === todayStr)
      : interviews;

  const formatTime = (iso: string) => {
    if (!iso) return 'TBD';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="pg">
      <div className="row" style={{ flexWrap: 'wrap', marginBottom: 6 }}>
        <div>
          <h1>Scheduled Interviews</h1>
          <p className="mu" style={{ margin: '4px 0 0' }}>
            View today’s and upcoming interviews, Google Meet links, panelists, and candidate resumes.
          </p>
        </div>
        <span className="sp" />
        <div className="tabs">
          <button
            type="button"
            className={`chip ${filter === 'today' ? 'on' : ''}`}
            onClick={() => setFilter('today')}
          >
            Today ({interviews.filter((i) => (i.start_datetime || '').startsWith(todayStr)).length})
          </button>
          <button
            type="button"
            className={`chip ${filter === 'all' ? 'on' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({interviews.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="cd" style={{ marginTop: 16 }}>
          <div className="pb">
            <i />
          </div>
          <p className="mu">Loading scheduled interviews…</p>
        </div>
      ) : displayed.length === 0 ? (
        <div className="cd" style={{ marginTop: 16, textAlign: 'center', padding: 40 }}>
          <Calendar size={28} />
          <p className="mu" style={{ marginTop: 10 }}>
            {filter === 'today'
              ? 'No interviews scheduled for today.'
              : 'No interviews scheduled yet.'}
          </p>
          <button type="button" className="bt pr" onClick={onGoSchedule}>
            Schedule an interview
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14, marginTop: 16 }}>
          {displayed.map((item, idx) => {
            const score = Math.round(
              item.match_score > 0 && item.match_score <= 1
                ? item.match_score * 100
                : item.match_score || 0
            );
            const isPast = item.end_datetime
              ? new Date(item.end_datetime) < now
              : item.start_datetime
                ? new Date(item.start_datetime) < now
                : false;
            return (
              <div key={item.id} className="cd">
                <div className="row" style={{ flexWrap: 'wrap', gap: 16 }}>
                  <ScoreRing score={score} />
                  <Avatar name={item.candidate_name} index={idx} size={44} />
                  <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                    <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                      <b
                        style={{ fontSize: 16, cursor: 'pointer', textDecoration: 'underline' }}
                        onClick={() => setDrawerMode({ type: 'candidate', item })}
                      >
                        {item.candidate_name}
                      </b>
                      <span className={`chip ${isPast ? '' : 'g'}`}>
                        {isPast ? 'Completed' : 'Upcoming'}
                      </span>
                    </div>
                    <div className="mu" style={{ fontSize: 13 }}>
                      {item.candidate_role}
                      {item.candidate_email ? ` · ${item.candidate_email}` : ''}
                    </div>
                    <div className="row" style={{ marginTop: 8, flexWrap: 'wrap', gap: 8 }}>
                      <span className="chip">
                        <Clock size={13} /> {formatTime(item.start_datetime)}
                      </span>
                      {item.panelist && (
                        <button
                          type="button"
                          className="chip"
                          style={{ cursor: 'pointer' }}
                          onClick={() => setDrawerMode({ type: 'panelist', item })}
                        >
                          <User size={13} /> Panelist: {item.panelist}
                        </button>
                      )}
                      {item.source_filename && (
                        <button
                          type="button"
                          className="chip"
                          style={{ cursor: 'pointer' }}
                          onClick={() => setDrawerMode({ type: 'resume', item })}
                        >
                          <FileText size={13} /> {item.source_filename}
                        </button>
                      )}
                    </div>
                  </div>
                  {item.meet_link ? (
                    <a
                      href={item.meet_link}
                      target="_blank"
                      rel="noreferrer"
                      className="bt pr"
                      style={{ textDecoration: 'none' }}
                    >
                      <Video size={16} /> Join Google Meet <ExternalLink size={14} />
                    </a>
                  ) : (
                    <span className="chip">{item.status}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {drawerMode && (
        <>
          <div className="ov" onClick={() => setDrawerMode(null)} />
          <div className="dr on">
            <div className="row" style={{ marginBottom: 16 }}>
              {drawerMode.type === 'panelist' ? (
                <PanelistPic index={0} size={44} />
              ) : (
                <Avatar name={drawerMode.item.candidate_name} index={0} size={44} />
              )}
              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: 18 }}>
                  {drawerMode.type === 'panelist'
                    ? drawerMode.item.panelist
                    : drawerMode.type === 'resume'
                      ? drawerMode.item.source_filename
                      : drawerMode.item.candidate_name}
                </h2>
                <span className="mu" style={{ fontSize: 13 }}>
                  {drawerMode.type === 'panelist'
                    ? 'Interview Panelist'
                    : drawerMode.type === 'resume'
                      ? `Resume for ${drawerMode.item.candidate_name}`
                      : drawerMode.item.candidate_role}
                </span>
              </div>
              <button
                type="button"
                className="ib"
                onClick={() => setDrawerMode(null)}
                aria-label="Close drawer"
              >
                <X size={18} />
              </button>
            </div>

            {drawerMode.type === 'candidate' && (
              <>
                <div className="row" style={{ marginBottom: 16 }}>
                  <ScoreRing
                    score={Math.round(
                      drawerMode.item.match_score > 0 && drawerMode.item.match_score <= 1
                        ? drawerMode.item.match_score * 100
                        : drawerMode.item.match_score || 0
                    )}
                  />
                  <div>
                    <b>Match score</b>
                    <div className="mu" style={{ fontSize: 13 }}>
                      {drawerMode.item.candidate_email || 'No email recorded'}
                    </div>
                  </div>
                </div>
                <h3>Interview details</h3>
                <p className="mu" style={{ fontSize: 13 }}>
                  Time: {formatTime(drawerMode.item.start_datetime)}
                </p>
                <p className="mu" style={{ fontSize: 13 }}>
                  Panelist: {drawerMode.item.panelist || 'TBD'}
                </p>
                {drawerMode.item.meet_link && (
                  <a
                    href={drawerMode.item.meet_link}
                    target="_blank"
                    rel="noreferrer"
                    className="bt pr"
                    style={{ textDecoration: 'none', marginTop: 8 }}
                  >
                    <Video size={16} /> Join Google Meet
                  </a>
                )}
              </>
            )}

            {drawerMode.type === 'panelist' && (
              <>
                <h3>Panelist details</h3>
                <p className="mu" style={{ fontSize: 13 }}>
                  Email / ID: {drawerMode.item.panelist}
                </p>
                <p className="mu" style={{ fontSize: 13 }}>
                  Scheduled with: {drawerMode.item.candidate_name}
                </p>
                <p className="mu" style={{ fontSize: 13 }}>
                  Slot: {formatTime(drawerMode.item.start_datetime)}
                </p>
              </>
            )}

            {drawerMode.type === 'resume' && (
              <>
                <h3>Resume file</h3>
                <div className="bb" style={{ fontSize: 13 }}>
                  <b>{drawerMode.item.source_filename}</b>
                  <p className="mu" style={{ marginTop: 6 }}>
                    Candidate: {drawerMode.item.candidate_name} ({drawerMode.item.candidate_email || 'N/A'})
                  </p>
                  <p className="mu">
                    Match score:{' '}
                    {Math.round(
                      drawerMode.item.match_score > 0 && drawerMode.item.match_score <= 1
                        ? drawerMode.item.match_score * 100
                        : drawerMode.item.match_score || 0
                    )}
                    %
                  </p>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

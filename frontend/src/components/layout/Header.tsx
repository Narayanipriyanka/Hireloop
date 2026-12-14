import React, { useState } from 'react';
import { Bell, Calendar, LogOut, Mail, Moon, Search, Shield, Sun, User, X } from 'lucide-react';
import { Avatar } from '../common/HireloopUI';
import { apiClient } from '../../services/apiClient';

interface HeaderProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onNotify: (msg: string) => void;
  userEmail: string;
  onLogout: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export function Header({
  isDark,
  onToggleTheme,
  onNotify,
  userEmail,
  onLogout,
  searchQuery,
  onSearchChange,
}: HeaderProps) {
  const [showProfile, setShowProfile] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [todayInterviews, setTodayInterviews] = useState<any[]>([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const displayName = userEmail.split('@')[0] || 'Recruiter';

  const toggleNotifications = async () => {
    const next = !showNotifications;
    setShowNotifications(next);
    setShowProfile(false);
    if (!next) return;
    setLoadingNotifs(true);
    try {
      const res = await apiClient.getScheduledInterviews();
      const now = new Date();
      const todayStr = now.toISOString().slice(0, 10);
      const upcomingToday = (res.interviews || []).filter((iv: any) => {
        const dt = String(iv.start_datetime || '');
        if (!dt.startsWith(todayStr)) return false;
        const parsed = new Date(dt);
        return isNaN(parsed.getTime()) || parsed >= now;
      });
      setTodayInterviews(upcomingToday);
    } catch {
      onNotify('Failed to load upcoming interviews');
    } finally {
      setLoadingNotifs(false);
    }
  };

  return (
    <header className="top" style={{ position: 'relative' }}>
      <div className="sr">
        <Search size={18} />
        <input
          type="text"
          placeholder="Search candidates, jobs…"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
      <div className="sp" />
      <button type="button" className="ib" onClick={onToggleTheme} aria-label="Toggle theme">
        {isDark ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      <button
        type="button"
        className="ib"
        onClick={toggleNotifications}
        aria-label="Notifications"
      >
        <Bell size={18} />
      </button>
      <button
        type="button"
        className="ib"
        onClick={onLogout}
        title={`Sign out (${userEmail})`}
        aria-label="Sign out"
      >
        <LogOut size={18} />
      </button>
      <button
        type="button"
        onClick={() => {
          setShowProfile((prev) => !prev);
          setShowNotifications(false);
        }}
        aria-label="Open profile details"
        title="View profile"
        style={{
          background: 'transparent',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          borderRadius: '50%',
          display: 'inline-flex',
        }}
      >
        <Avatar name={displayName} index={0} size={42} />
      </button>

      {showNotifications && (
        <div
          className="cd"
          role="dialog"
          aria-label="Upcoming interviews today"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 52,
            width: 320,
            zIndex: 50,
            padding: 16,
            display: 'grid',
            gap: 10,
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.22)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 14 }}>
              <Calendar size={15} />
              <span>Upcoming Interviews Today</span>
            </div>
            <button
              type="button"
              className="ib"
              onClick={() => setShowNotifications(false)}
              aria-label="Close notifications"
              style={{ width: 28, height: 28 }}
            >
              <X size={14} />
            </button>
          </div>
          {loadingNotifs ? (
            <div className="mu" style={{ fontSize: 13 }}>Loading...</div>
          ) : todayInterviews.length === 0 ? (
            <div className="mu" style={{ fontSize: 13 }}>No upcoming interviews scheduled for today.</div>
          ) : (
            <div style={{ display: 'grid', gap: 8, maxHeight: 260, overflowY: 'auto' }}>
              {todayInterviews.map((iv: any, idx: number) => (
                <div
                  key={iv.proposal_id || idx}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: 'var(--bg2, rgba(128,128,128,0.08))',
                    fontSize: 13,
                    display: 'grid',
                    gap: 2,
                  }}
                >
                  <b>{iv.full_name || iv.candidate_name || iv.candidate_id}</b>
                  <span className="mu" style={{ fontSize: 12 }}>
                    {iv.start_datetime ? new Date(iv.start_datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Today'}
                    {iv.status ? ` • ${iv.status}` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showProfile && (
        <div
          className="cd"
          role="dialog"
          aria-label="Profile details"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            width: 280,
            zIndex: 50,
            padding: 18,
            display: 'grid',
            gap: 12,
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.22)',
          }}
        >
          <div className="row">
            <Avatar name={displayName} index={0} size={44} />
            <div style={{ minWidth: 0 }}>
              <b style={{ display: 'block', textTransform: 'capitalize' }}>{displayName}</b>
              <span className="mu" style={{ fontSize: 12 }}>
                Talent Acquisition Lead
              </span>
            </div>
            <div className="sp" />
            <button
              type="button"
              className="ib"
              onClick={() => setShowProfile(false)}
              aria-label="Close profile"
              style={{ width: 28, height: 28 }}
            >
              <X size={14} />
            </button>
          </div>
          <div style={{ borderTop: '1px solid var(--bd)', paddingTop: 10, display: 'grid', gap: 8, fontSize: 13 }}>
            <div className="row" style={{ gap: 8 }}>
              <Mail size={14} className="mu" />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{userEmail}</span>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <User size={14} className="mu" />
              <span>Pro workspace · Active</span>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <Shield size={14} className="mu" />
              <span>Role: Admin Recruiter</span>
            </div>
          </div>
          <button
            type="button"
            className="bt"
            onClick={() => {
              setShowProfile(false);
              onLogout();
            }}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            <LogOut size={15} /> Sign out
          </button>
        </div>
      )}
    </header>
  );
}

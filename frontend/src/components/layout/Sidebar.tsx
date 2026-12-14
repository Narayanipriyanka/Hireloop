import React from 'react';
import {
  CalendarClock,
  ClipboardList,
  FileSearch,
  GitCompare,
  Kanban,
  LayoutDashboard,
  LucideIcon,
  Settings,
  Sparkles,
  Video,
} from 'lucide-react';
import { NavTab } from '../../types/recruitment';
import { HireloopLogo } from '../common/HireloopUI';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onGoLanding: () => void;
  onOpenSettings?: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; Icon: LucideIcon }[] = [
  { id: 'overview', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'screening', label: 'Resume Screening', Icon: FileSearch },
  { id: 'jobs', label: 'Job Compare', Icon: GitCompare },
  { id: 'pipeline', label: 'Hiring Pipeline', Icon: Kanban },
  { id: 'schedule', label: 'Schedule Interview', Icon: CalendarClock },
  { id: 'interviews', label: 'Scheduled Interviews', Icon: Video },
  { id: 'feedback', label: 'Review Forms', Icon: ClipboardList },
  { id: 'assistant', label: 'AI Copilot', Icon: Sparkles },
];

export function Sidebar({ activeTab, onSelectTab, onGoLanding, onOpenSettings }: SidebarProps) {
  return (
    <aside className="side">
      <div className="lg" onClick={onGoLanding}>
        <HireloopLogo />
        Hireloop
      </div>
      {NAV_ITEMS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          className={`nv ${activeTab === id ? 'on' : ''}`}
          onClick={() => onSelectTab(id)}
        >
          <Icon size={18} />
          <span>{label}</span>
        </button>
      ))}
      <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--bd)' }}>
        <button
          type="button"
          className="nv"
          onClick={onOpenSettings}
          style={{ width: '100%' }}
        >
          <Settings size={18} />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
}

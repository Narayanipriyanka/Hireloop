import React from 'react';
import {
  ArrowRight,
  Bot,
  CalendarCheck,
  Check,
  FileSearch,
  Kanban,
  Moon,
  Play,
  Scale,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Avatar, HireloopLogo } from '../common/HireloopUI';

interface LandingPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onGetStarted: () => void;
  onExploreDemo: () => void;
  onLiveDemoPipeline: () => void;
}

const PREVIEW_CANDIDATES = [
  { name: 'Aarav Mehta', score: 94, index: 0 },
  { name: 'Priya Nair', score: 89, index: 1 },
  { name: 'Rohan Iyer', score: 83, index: 2 },
  { name: 'Sneha Reddy', score: 78, index: 3 },
  { name: 'Karthik Rao', score: 72, index: 4 },
  { name: 'Vikram Singh', score: 91, index: 5 },
];

export function LandingPage({
  isDark,
  onToggleTheme,
  onGetStarted,
  onExploreDemo,
  onLiveDemoPipeline,
}: LandingPageProps) {
  return (
    <div>
      <nav className="tn">
        <div className="lg" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <HireloopLogo />
          Hireloop
        </div>
        <div className="lk">
          <span onClick={() => document.getElementById('ft')?.scrollIntoView({ behavior: 'smooth' })}>
            Features
          </span>
          <span onClick={() => document.getElementById('st')?.scrollIntoView({ behavior: 'smooth' })}>
            Impact
          </span>
          <span onClick={onLiveDemoPipeline}>Live demo</span>
        </div>
        <div className="sp" />
        <button className="ib" onClick={onToggleTheme} aria-label="Toggle theme">
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className="bt" onClick={onGetStarted}>
          Sign in
        </button>
        <button className="bt pr" onClick={onGetStarted}>
          Get started
        </button>
      </nav>

      <div className="wrap">
        <section className="hero">
          <span className="chip anim-fade-up">
            <Sparkles size={14} /> Now with multi-agent AI copilot
          </span>
          <h1 className="anim-fade-up anim-d1">
            Hire the right people <span className="grad">10× faster</span> with AI
          </h1>
          <p className="anim-fade-up anim-d2">
            Screen resumes, shortlist with evidence, schedule Google Meet interviews and close offers, all from one
            intelligent workspace.
          </p>
          <div className="row anim-fade-up anim-d3" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="bt pr" style={{ padding: '14px 24px' }} onClick={onGetStarted}>
              Continue with Google <ArrowRight size={18} />
            </button>
            <button className="bt" style={{ padding: '14px 24px' }} onClick={onExploreDemo}>
              <Play size={18} /> Explore demo
            </button>
          </div>

          <div className="cd mock anim-fade-up anim-d4">
            <div className="dots">
              <i />
              <i />
              <i />
            </div>
            <div className="mk">
              {['New', 'AI Shortlisted', 'Interview Scheduled'].map((stage, colIdx) => (
                <div key={stage} className="c">
                  <div className="t">{stage}</div>
                  {PREVIEW_CANDIDATES.filter((_, i) => i % 3 === colIdx)
                    .slice(0, 2)
                    .map((c) => (
                      <div key={c.name} className="k">
                        <Avatar name={c.name} index={c.index} size={26} />
                        {c.name}
                        <span className="sp" />
                        <span className="chip g">{c.score}%</span>
                      </div>
                    ))}
                </div>
              ))}
            </div>
            <div className="fl" style={{ left: '-20px', top: '90px' }}>
              <span className="chip g">
                <Check size={14} />
              </span>{' '}
              Meet created
            </div>
            <div className="fl" style={{ right: '-16px', bottom: '50px', animationDelay: '1s' }}>
              <ShieldCheck size={16} /> Blind screening on
            </div>
          </div>
        </section>

        <section className="sec" id="ft">
          <h2>
            Everything your <span className="grad">talent team</span> needs
          </h2>
          <div className="bento">
            <div className="cd hv anim-fade-up anim-d1">
              <div className="ico">
                <Bot size={20} />
              </div>
              <h3>AI copilot with approvals</h3>
              <p className="mu">
                Ask in plain English or by voice. Every risky action waits for a human approve.
              </p>
            </div>
            <div className="cd hv anim-fade-up anim-d2">
              <div className="ico">
                <FileSearch size={20} />
              </div>
              <h3>Evidence-based screening</h3>
              <p className="mu">Match scores with citations from the resume.</p>
            </div>
            <div className="cd hv anim-fade-up anim-d3">
              <div className="ico">
                <CalendarCheck size={20} />
              </div>
              <h3>Auto scheduling</h3>
              <p className="mu">Conflict detection and Meet invites in Asia/Kolkata.</p>
            </div>
            <div className="cd hv anim-fade-up anim-d4">
              <div className="ico">
                <Kanban size={20} />
              </div>
              <h3>Live pipeline board</h3>
              <p className="mu">
                Candidates move stages as agents act. Gives your whole team one view.
              </p>
            </div>
            <div className="cd hv anim-fade-up anim-d5">
              <div className="ico">
                <Scale size={20} />
              </div>
              <h3>Bias-safe by design</h3>
              <p className="mu">Mask names and colleges before scoring.</p>
            </div>
          </div>
        </section>

        <div className="stats" id="st">
          {[
            ['73%', 'faster screening'],
            ['18d', 'avg time-to-hire'],
            ['4.8★', 'recruiter rating'],
            ['0', 'missed conflicts'],
          ].map(([val, label]) => (
            <div key={label} className="cd">
              <b className="grad">{val}</b>
              <span className="mu">{label}</span>
            </div>
          ))}
        </div>

        <div className="cta">
          <h2>Ready to upgrade your hiring?</h2>
          <button className="bt" onClick={onGetStarted}>
            Start free with Google
          </button>
        </div>

        <footer>© 2026 Hireloop. Built for modern HR teams.</footer>
      </div>
    </div>
  );
}

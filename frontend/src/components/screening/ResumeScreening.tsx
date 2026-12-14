import React, { useState } from 'react';
import { Check, FileSearch, FileText, FileUp, Sparkles, Star, UploadCloud, X } from 'lucide-react';
import { Candidate } from '../../types/recruitment';
import { Avatar, ScoreRing } from '../common/HireloopUI';
import { apiClient } from '../../services/apiClient';

interface ResumeScreeningProps {
  candidates: Candidate[];
  onShortlist: (candidateId: string) => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function ResumeScreening({
  candidates,
  onShortlist,
  onRefresh,
  onNotify,
}: ResumeScreeningProps) {
  const [jobTitle, setJobTitle] = useState('Senior Backend Engineer');
  const [jobDescription, setJobDescription] = useState('');
  const [jdFileName, setJdFileName] = useState<string | null>(null);
  const [resumeFiles, setResumeFiles] = useState<File[]>([]);
  const [screeningState, setScreeningState] = useState<'idle' | 'running' | 'done'>('idle');

  const handlePickJD = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setJdFileName(file.name);
      if (!jobDescription.trim()) {
        setJobDescription(`Job description from ${file.name} for ${jobTitle}`);
      }
      onNotify('JD attached ✓');
    }
  };

  const handlePickResumes = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length) {
      setResumeFiles(files);
      onNotify(`${files.length} resume(s) ready`);
    }
  };

  const handleRunScreening = async () => {
    if (resumeFiles.length === 0) {
      onNotify('Please select at least one resume file');
      return;
    }
    setScreeningState('running');
    try {
      await apiClient.screenResumes(
        jobTitle,
        jobDescription || `Screening for ${jobTitle}`,
        resumeFiles
      );
      await onRefresh();
      setScreeningState('done');
      onNotify('Resumes screened ✓');
    } catch {
      setScreeningState('idle');
      onNotify('Screening failed. Check backend connection.');
    }
  };

  const ranked = [...candidates].sort((a, b) => b.score - a.score);

  return (
    <div className="pg">
      <h1>Resume Screening</h1>
      <p className="mu">Upload resumes and rank them against a job description.</p>

      <div className="g2" style={{ gridTemplateColumns: '1fr 1.4fr', margin: 0 }}>
        <div className="cd fm2">
          <label className="mu">Job title</label>
          <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />

          <label className="mu" style={{ display: 'block', marginTop: 12 }}>
            Job description (PDF or text)
          </label>
          {jdFileName ? (
            <div className="pn" style={{ marginTop: 6 }}>
              <span className="ico" style={{ margin: 0, width: 38, height: 38 }}>
                <FileText size={18} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b style={{ fontSize: 14 }}>{jdFileName}</b>
                <div className="mu" style={{ fontSize: 12 }}>
                  Attached for screening
                </div>
              </div>
              <button
                type="button"
                className="ib"
                onClick={() => setJdFileName(null)}
                aria-label="Remove JD"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <label className="dz" style={{ margin: '6px 0 0' }}>
              <input type="file" accept=".pdf" hidden onChange={handlePickJD} />
              <FileUp size={24} />
              <div>Upload job description PDF</div>
              <small>or paste requirements below</small>
            </label>
          )}

          <textarea
            rows={3}
            placeholder="Paste key skills or job description..."
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            style={{ marginTop: 10 }}
          />

          <label className="dz">
            <input type="file" accept=".pdf,.doc,.docx" multiple hidden onChange={handlePickResumes} />
            <UploadCloud size={24} />
            <div>
              {resumeFiles.length
                ? `${resumeFiles.length} resume(s) selected`
                : 'Drop resumes (PDF or DOCX)'}
            </div>
            <small>or click to browse</small>
          </label>

          <button
            type="button"
            className="bt pr lgbtn"
            onClick={handleRunScreening}
            disabled={screeningState === 'running'}
          >
            <Sparkles size={18} />
            {screeningState === 'running' ? 'Screening…' : 'Run AI screening'}
          </button>
        </div>

        <div className="cd">
          <h3>Ranked candidates ({ranked.length})</h3>
          {screeningState === 'running' ? (
            <>
              <div className="pb">
                <i />
              </div>
              <p className="mu">Parsing resumes, masking PII, scoring with evidence…</p>
            </>
          ) : ranked.length === 0 ? (
            <p className="mu" style={{ padding: '40px 0', textAlign: 'center' }}>
              <FileSearch size={28} />
              <br />
              No screened candidates yet. Upload resumes to see ranked results.
            </p>
          ) : (
            ranked.map((c, idx) => (
              <div key={c.id} className="rs">
                <ScoreRing score={c.score} />
                <Avatar name={c.name} index={idx} />
                <div style={{ flex: 1, minWidth: 140 }}>
                  <b>{c.name}</b>
                  <div className="mu" style={{ fontSize: 12 }}>
                    {c.role}
                  </div>
                </div>
                {(c.skills || []).slice(0, 2).map((skill) => (
                  <span key={skill} className="chip">
                    {skill}
                  </span>
                ))}
                {c.stage !== 'New' ? (
                  <span className="chip g">
                    <Check size={14} /> {c.stage}
                  </span>
                ) : (
                  <button type="button" className="bt" onClick={() => onShortlist(c.id)}>
                    <Star size={16} /> Shortlist
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

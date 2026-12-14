export type NavTab =
  | 'overview'
  | 'assistant'
  | 'screening'
  | 'jobs'
  | 'pipeline'
  | 'schedule'
  | 'interviews'
  | 'feedback';

export type PipelineStage =
  | 'New'
  | 'AI Shortlisted'
  | 'Interview Scheduled'
  | 'Feedback Pending'
  | 'Offer';

export const PIPELINE_STAGES: PipelineStage[] = [
  'New',
  'AI Shortlisted',
  'Interview Scheduled',
  'Feedback Pending',
  'Offer',
];

export interface Candidate {
  id: string;
  candidate_id?: string;
  name: string;
  role: string;
  score: number;
  stage: PipelineStage;
  summary?: string;
  skills?: string[];
  evidence?: string;
  gaps?: string[];
  questions?: string[];
}

export interface Panelist {
  id: string;
  name: string;
  role: string;
  email?: string;
  availability?: string[]; // 3 days x 7 slots ('0' = free, '1' = busy)
}

export interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  approvalCard?: {
    title: string;
    description: string;
    actionLabel: string;
    approved?: boolean;
  };
}

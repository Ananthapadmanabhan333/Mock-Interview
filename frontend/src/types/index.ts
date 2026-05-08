/**
 * LoopPrep AI - TypeScript Type Definitions
 */
import { AuthUser, AuthTokens } from "@/store/auth-store";
export type { AuthUser, AuthTokens };

// ─── Companies ────────────────────────────────────────────────────────────────

export interface InterviewStage {
  id: string;
  name: string;
  round_type: string;
  order: number;
  duration_minutes: number;
  description?: string;
  tips?: string;
  evaluation_criteria: string[];
  is_eliminatory: boolean;
}

export interface InterviewPipeline {
  id: string;
  name: string;
  description?: string;
  stages: InterviewStage[];
}

export interface Role {
  id: string;
  title: string;
  slug: string;
  level?: string;
  description?: string;
  required_skills: string[];
  preferred_skills: string[];
  avg_package_lpa?: number;
  pipelines: InterviewPipeline[];
  interview_pipelines?: InterviewPipeline[];
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  logo_url?: string;
  description?: string;
  industry?: string;
  tier: string;
  headquarters?: string;
  website?: string;
  difficulty_rating: number;
  roles: Role[];
}

export interface CompanyListItem {
  id: string;
  name: string;
  slug: string;
  logo_url?: string;
  industry?: string;
  tier: string;
  difficulty_rating: number;
  role_count: number;
}

// ─── Sessions ─────────────────────────────────────────────────────────────────

export interface InterviewSession {
  id: string;
  company_id: string;
  role_id: string;
  round_type: string;
  difficulty: string;
  status: "pending" | "in_progress" | "completed" | "abandoned";
  started_at?: string;
  completed_at?: string;
  duration_seconds?: number;
  created_at: string;
  conversation_history?: ConversationMessage[];
}

// ─── Feedback ─────────────────────────────────────────────────────────────────

export interface ImprovementItem {
  area: string;
  action: string;
  resources: string[];
}

export interface FeedbackReport {
  id: string;
  session_id: string;
  overall_score?: number;
  technical_score?: number;
  communication_score?: number;
  confidence_score?: number;
  problem_solving_score?: number;
  behavioral_score?: number;
  strengths: string[];
  weaknesses: string[];
  improvement_roadmap: ImprovementItem[];
  detailed_feedback?: string;
  ai_verdict?: "hire" | "borderline" | "no_hire";
  recommended_resources: string[];
  created_at: string;
}

// ─── Progress ─────────────────────────────────────────────────────────────────

export interface UserProgress {
  total_sessions: number;
  completed_sessions: number;
  avg_overall_score: number;
  avg_technical_score: number;
  avg_communication_score: number;
  interview_streak: number;
  weak_topics: string[];
  strong_topics: string[];
  company_readiness: Record<string, number>;
  badges: string[];
  total_xp: number;
  level: number;
  last_session_date?: string;
}

// ─── WebSocket ────────────────────────────────────────────────────────────────

export type WSMessageType =
  | "message"
  | "audio"
  | "code_submit"
  | "tts_request"
  | "end"
  | "ai_message"
  | "token"
  | "ai_message_complete"
  | "transcript"
  | "code_result"
  | "tts_audio"
  | "generating_feedback"
  | "feedback"
  | "error";

export interface WSMessage {
  type: WSMessageType;
  content?: string | Record<string, unknown>;
  code?: string;
  language?: string;
  problem?: string;
  mime?: string;
}

export interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
}

// ─── Questions ────────────────────────────────────────────────────────────────

export interface Question {
  id: string;
  text: string;
  round_type: string;
  difficulty: string;
  tags: string[];
  sample_answer?: string;
  times_used: number;
  avg_score?: number;
}

// ─── Code Evaluation ──────────────────────────────────────────────────────────

export interface CodeEvaluationResult {
  correctness_score: number;
  efficiency_score: number;
  code_quality_score: number;
  overall_score: number;
  time_complexity: string;
  space_complexity: string;
  bugs_found: string[];
  improvements: string[];
  ai_feedback: string;
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface DashboardStats {
  session_stats: Record<string, number>;
  score_trend: Array<{
    date: string;
    overall: number;
    technical: number;
    communication: number;
  }>;
  round_breakdown: Record<string, number>;
  recent_sessions: Array<{
    id: string;
    company_name: string;
    role_title: string;
    round_type: string;
    status: string;
    difficulty: string;
    created_at: string;
    duration_seconds?: number;
  }>;
  progress: {
    total_sessions: number;
    completed_sessions: number;
    avg_score: number;
    avg_technical: number;
    avg_communication: number;
    streak: number;
    level: number;
    total_xp: number;
    weak_topics: string[];
    strong_topics: string[];
    badges: string[];
    company_readiness: Record<string, number>;
  };
}

"use client";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { analyticsApi } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";
import { useRouter, useParams } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";
import {
  Trophy, ArrowLeft, CheckCircle, AlertCircle,
  TrendingUp, Brain, Clock
} from "lucide-react";

function ScoreBar({ label, score, color }: { label: string; score: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-sm text-gray-300">{label}</span>
        <span className="text-sm font-bold" style={{ color }}>{Math.round(score)}/100</span>
      </div>
      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 1, delay: 0.3 }}
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export default function FeedbackDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const sessionId = params.id as string;

  useEffect(() => {
    if (!isAuthenticated) router.push("/auth/login");
  }, [isAuthenticated, router]);

  const { data: feedback, isLoading, error } = useQuery({
    queryKey: ["feedback", sessionId],
    queryFn: () => analyticsApi.getSessionFeedback(sessionId).then((r) => r.data),
    enabled: isAuthenticated && !!sessionId,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !feedback) {
    return (
      <div className="min-h-screen bg-[#050508] flex items-center justify-center">
        <div className="text-center">
          <Brain className="w-12 h-12 text-gray-500 mx-auto mb-4" />
          <p className="text-gray-400 mb-4">No feedback found for this session.</p>
          <Link href="/sessions" className="text-purple-400 hover:underline">← Back to sessions</Link>
        </div>
      </div>
    );
  }

  const verdict = feedback.ai_verdict;
  const verdictConfig = {
    hire: { label: "✅ Hire Recommendation", color: "text-green-400", bg: "bg-green-400/10 border-green-400/30" },
    borderline: { label: "⚡ Borderline", color: "text-yellow-400", bg: "bg-yellow-400/10 border-yellow-400/30" },
    no_hire: { label: "❌ No Hire", color: "text-red-400", bg: "bg-red-400/10 border-red-400/30" },
  };
  const vc = verdictConfig[verdict as keyof typeof verdictConfig] || verdictConfig.borderline;

  return (
    <div className="min-h-screen bg-[#050508] p-8">
      <div className="max-w-3xl mx-auto">
        <Link href="/sessions" className="flex items-center gap-2 text-gray-400 hover:text-white text-sm mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Sessions
        </Link>

        {/* Verdict Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-8 text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center mx-auto mb-4">
            <Trophy className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold mb-3">Interview Feedback Report</h1>
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border ${vc.bg}`}>
            <span className={`font-semibold ${vc.color}`}>{vc.label}</span>
          </div>
          <div className="mt-4 text-4xl font-black gradient-text">
            {Math.round(feedback.overall_score || 0)}<span className="text-2xl text-gray-400">/100</span>
          </div>
          <div className="text-gray-400 text-sm mt-1">Overall Score</div>
        </motion.div>

        {/* Score Breakdown */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-2xl p-6 mb-6">
          <h2 className="font-semibold mb-5 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-purple-400" />
            Score Breakdown
          </h2>
          <div className="space-y-4">
            {feedback.technical_score != null && <ScoreBar label="Technical" score={feedback.technical_score} color="#8b5cf6" />}
            {feedback.communication_score != null && <ScoreBar label="Communication" score={feedback.communication_score} color="#06b6d4" />}
            {feedback.confidence_score != null && <ScoreBar label="Confidence" score={feedback.confidence_score} color="#10b981" />}
            {feedback.problem_solving_score != null && <ScoreBar label="Problem Solving" score={feedback.problem_solving_score} color="#f59e0b" />}
            {feedback.behavioral_score != null && <ScoreBar label="Behavioral" score={feedback.behavioral_score} color="#ec4899" />}
          </div>
        </motion.div>

        {/* Detailed Feedback */}
        {feedback.detailed_feedback && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass rounded-2xl p-6 mb-6">
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <Brain className="w-4 h-4 text-cyan-400" />
              AI Assessment
            </h2>
            <p className="text-gray-300 text-sm leading-relaxed">{feedback.detailed_feedback}</p>
          </motion.div>
        )}

        {/* Strengths & Weaknesses */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {feedback.strengths?.length > 0 && (
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="glass rounded-2xl p-5">
              <h3 className="font-semibold text-green-400 mb-3 flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                Strengths
              </h3>
              <ul className="space-y-2">
                {feedback.strengths.map((s: string, i: number) => (
                  <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                    <span className="text-green-400 mt-0.5 flex-shrink-0">✓</span>{s}
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
          {feedback.weaknesses?.length > 0 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="glass rounded-2xl p-5">
              <h3 className="font-semibold text-orange-400 mb-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Areas to Improve
              </h3>
              <ul className="space-y-2">
                {feedback.weaknesses.map((w: string, i: number) => (
                  <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                    <span className="text-orange-400 mt-0.5 flex-shrink-0">→</span>{w}
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </div>

        {/* Roadmap */}
        {feedback.improvement_roadmap?.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass rounded-2xl p-6 mb-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-400" />
              Improvement Roadmap
            </h3>
            <div className="space-y-3">
              {feedback.improvement_roadmap.map((item: { area: string; action: string; resources?: string[] }, i: number) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-white/5 rounded-xl">
                  <div className="w-6 h-6 rounded-full bg-purple-600 text-white text-xs flex items-center justify-center font-bold flex-shrink-0">{i + 1}</div>
                  <div>
                    <div className="font-medium text-sm">{item.area}</div>
                    <div className="text-xs text-gray-400 mt-1">{item.action}</div>
                    {item.resources?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {item.resources.map((r: string, j: number) => (
                          <span key={j} className="text-xs px-2 py-0.5 rounded bg-purple-600/20 text-purple-300">{r}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <Link href="/companies" className="flex-1 py-3 rounded-xl glass text-center font-semibold text-sm hover:bg-white/10 transition-colors">
            Practice Again
          </Link>
          <Link href="/dashboard" className="flex-1 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 text-center font-semibold text-sm">
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

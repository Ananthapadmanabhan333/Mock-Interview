"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { sessionsApi, analyticsApi } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  Clock, CheckCircle, XCircle, Play, Filter,
  BarChart3, ChevronRight, Brain
} from "lucide-react";

const STATUS_CONFIG = {
  completed: { label: "Completed", color: "text-green-400 bg-green-400/10", icon: CheckCircle },
  in_progress: { label: "In Progress", color: "text-blue-400 bg-blue-400/10", icon: Play },
  pending: { label: "Pending", color: "text-yellow-400 bg-yellow-400/10", icon: Clock },
  abandoned: { label: "Abandoned", color: "text-gray-400 bg-gray-400/10", icon: XCircle },
};

const ROUND_LABELS: Record<string, string> = {
  dsa_coding: "DSA / Coding",
  high_level_design: "System Design",
  low_level_design: "LLD",
  behavioral: "Behavioral",
  leadership_principles: "Leadership Principles",
  project_deep_dive: "Project Deep Dive",
  hr: "HR Round",
  online_assessment: "Online Assessment",
  resume_screening: "Resume Screening",
  case_study: "Case Study",
  group_discussion: "Group Discussion",
  bar_raiser: "Bar Raiser",
  hiring_committee: "Hiring Committee",
};

export default function SessionsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) router.push("/auth/login");
  }, [isAuthenticated, router]);

  const { data: sessions, isLoading } = useQuery({
    queryKey: ["sessions-all"],
    queryFn: () => sessionsApi.list().then((r) => r.data),
    enabled: isAuthenticated,
  });

  const sessionList = Array.isArray(sessions) ? sessions : [];

  return (
    <div className="min-h-screen bg-[#050508] p-8">
      <div className="max-w-4xl mx-auto">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
            <Link href="/dashboard" className="hover:text-white">Dashboard</Link>
            <span>/</span>
            <span className="text-white">My Sessions</span>
          </div>
          <h1 className="text-3xl font-bold mb-2">My <span className="gradient-text">Interview Sessions</span></h1>
          <p className="text-gray-400">Track all your practice sessions and access feedback reports</p>
        </motion.div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => <div key={i} className="shimmer rounded-2xl h-20" />)}
          </div>
        ) : sessionList.length === 0 ? (
          <div className="glass rounded-2xl p-12 text-center">
            <Brain className="w-12 h-12 mx-auto mb-4 text-purple-400 opacity-50" />
            <h3 className="font-semibold text-lg mb-2">No sessions yet</h3>
            <p className="text-gray-400 text-sm mb-6">Start your first interview practice session</p>
            <Link href="/companies" className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 text-white font-semibold text-sm">
              Browse Companies
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {sessionList.map((session: {
              id: string;
              round_type: string;
              status: string;
              difficulty: string;
              created_at: string;
              duration_seconds?: number;
            }, index: number) => {
              const statusCfg = STATUS_CONFIG[session.status as keyof typeof STATUS_CONFIG];
              const StatusIcon = statusCfg?.icon || Clock;
              return (
                <motion.div
                  key={session.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Link href={session.status === "completed" ? `/feedback/${session.id}` : `/interview/${session.id}`}>
                    <div className="glass rounded-2xl p-4 flex items-center gap-4 card-hover">
                      <div className="w-10 h-10 rounded-xl bg-purple-600/20 flex items-center justify-center">
                        <Brain className="w-5 h-5 text-purple-400" />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">{ROUND_LABELS[session.round_type] || session.round_type}</div>
                        <div className="text-xs text-gray-400 mt-0.5 capitalize">
                          {session.difficulty} difficulty • {new Date(session.created_at).toLocaleDateString()}
                          {session.duration_seconds && ` • ${Math.round(session.duration_seconds / 60)}min`}
                        </div>
                      </div>
                      <span className={`text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 ${statusCfg?.color}`}>
                        <StatusIcon className="w-3 h-3" />
                        {statusCfg?.label}
                      </span>
                      <ChevronRight className="w-4 h-4 text-gray-500" />
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

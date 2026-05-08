"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/store/auth-store";
import { analyticsApi, sessionsApi } from "@/lib/api";
import {
  Brain, BarChart3, Target, Trophy, Flame, TrendingUp,
  Play, Clock, CheckCircle, AlertCircle, ChevronRight,
  Code2, Mic, BookOpen, Star
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const QUICK_ACTIONS = [
  { label: "Start DSA Interview", icon: Code2, href: "/companies", gradient: "from-purple-500 to-violet-600" },
  { label: "Behavioral Round", icon: Mic, href: "/companies", gradient: "from-cyan-500 to-blue-600" },
  { label: "System Design", icon: Brain, href: "/companies", gradient: "from-emerald-500 to-teal-600" },
  { label: "Company Explorer", icon: Target, href: "/companies", gradient: "from-pink-500 to-rose-600" },
];

function StatCard({ label, value, icon: Icon, change, color }: { label: string; value: string | number; icon: React.ElementType; change?: string; color: string }) {
  return (
    <div className="glass rounded-2xl p-5 card-hover">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        {change && <span className="text-xs text-green-400 bg-green-400/10 px-2 py-1 rounded-full">{change}</span>}
      </div>
      <div className="text-2xl font-bold mb-1">{value}</div>
      <div className="text-sm text-gray-400">{label}</div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) router.push("/auth/login");
  }, [isAuthenticated, router]);

  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: () => analyticsApi.getDashboardStats().then((r) => r.data),
    enabled: isAuthenticated,
  });

  const { data: sessions } = useQuery({
    queryKey: ["sessions"],
    queryFn: () => sessionsApi.list({ limit: 5 } as Parameters<typeof sessionsApi.list>[0]).then((r) => r.data),
    enabled: isAuthenticated,
  });

  const progress = stats?.progress;
  const scoreTrend = stats?.score_trend || [];

  return (
    <div className="min-h-screen bg-[#050508]">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 bottom-0 w-64 glass border-r border-white/5 flex flex-col z-40">
        <div className="p-6 border-b border-white/5">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold gradient-text">LoopPrep AI</span>
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {[
            { label: "Dashboard", icon: BarChart3, href: "/dashboard", active: true },
            { label: "Companies", icon: Target, href: "/companies" },
            { label: "My Sessions", icon: Clock, href: "/sessions" },
            { label: "Analytics", icon: TrendingUp, href: "/analytics" },
            { label: "Resources", icon: BookOpen, href: "/resources" },
          ].map(({ label, icon: Icon, href, active }) => (
            <Link
              key={label}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${
                active
                  ? "bg-purple-600/20 text-purple-300 border border-purple-500/30"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-white/5">
          <div className="glass rounded-xl p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-white text-xs font-bold">
              {user?.full_name?.[0] || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{user?.full_name}</div>
              <div className="text-xs text-gray-400 truncate">{user?.email}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-2xl font-bold mb-1">
            Good evening, <span className="gradient-text">{user?.full_name?.split(" ")[0]}</span> 👋
          </h1>
          <p className="text-gray-400 text-sm">Ready to ace your next interview? Let&apos;s practice.</p>
        </motion.div>

        {/* XP / Level Bar */}
        {progress && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="glass rounded-2xl p-5 mb-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-600 flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="font-semibold">Level {progress.level}</div>
                  <div className="text-xs text-gray-400">{progress.total_xp} XP total</div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-orange-400">
                <Flame className="w-5 h-5" />
                <span className="font-bold">{progress.interview_streak} day streak</span>
              </div>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(progress.total_xp % 1000) / 10}%` }}
                transition={{ duration: 1, delay: 0.5 }}
                className="h-full bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full"
              />
            </div>
            <div className="text-xs text-gray-400 mt-1">{1000 - (progress.total_xp % 1000)} XP to next level</div>
          </motion.div>
        )}

        {/* Stats Grid */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="grid grid-cols-4 gap-4 mb-6">
          <StatCard label="Total Sessions" value={progress?.total_sessions || 0} icon={Clock} color="from-purple-500 to-violet-600" />
          <StatCard label="Completed" value={progress?.completed_sessions || 0} icon={CheckCircle} change="+3 this week" color="from-green-500 to-emerald-600" />
          <StatCard label="Avg Score" value={`${Math.round(progress?.avg_overall_score || 0)}%`} icon={Star} change="+8%" color="from-cyan-500 to-blue-600" />
          <StatCard label="Streak" value={`${progress?.interview_streak || 0} days`} icon={Flame} color="from-orange-500 to-red-600" />
        </motion.div>

        {/* Score Trend Chart + Quick Actions */}
        <div className="grid grid-cols-3 gap-6 mb-6">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="col-span-2 glass rounded-2xl p-6">
            <h2 className="font-semibold mb-4">Score Trend</h2>
            {scoreTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={scoreTrend}>
                  <XAxis dataKey="date" tick={{ fill: "#6b7280", fontSize: 11 }} tickFormatter={(v) => new Date(v).toLocaleDateString("en", { month: "short", day: "numeric" })} />
                  <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} domain={[0, 100]} />
                  <Tooltip contentStyle={{ background: "#0d0d1a", border: "1px solid rgba(139,92,246,0.3)", borderRadius: 12 }} />
                  <Line type="monotone" dataKey="overall" stroke="#8b5cf6" strokeWidth={2} dot={false} name="Overall" />
                  <Line type="monotone" dataKey="technical" stroke="#06b6d4" strokeWidth={2} dot={false} name="Technical" />
                  <Line type="monotone" dataKey="communication" stroke="#10b981" strokeWidth={2} dot={false} name="Communication" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-gray-500 text-sm">
                Complete your first interview to see trends
              </div>
            )}
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="glass rounded-2xl p-6">
            <h2 className="font-semibold mb-4">Quick Start</h2>
            <div className="space-y-3">
              {QUICK_ACTIONS.map(({ label, icon: Icon, href, gradient }) => (
                <Link
                  key={label}
                  href={href}
                  className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors group"
                >
                  <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${gradient} flex items-center justify-center flex-shrink-0`}>
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-sm text-gray-300 group-hover:text-white transition-colors">{label}</span>
                  <ChevronRight className="w-4 h-4 text-gray-500 ml-auto group-hover:text-white transition-colors" />
                </Link>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Weak Topics + Recent Sessions */}
        <div className="grid grid-cols-2 gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass rounded-2xl p-6">
            <h2 className="font-semibold mb-4 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-orange-400" />
              Areas to Improve
            </h2>
            {(progress?.weak_topics || []).length > 0 ? (
              <div className="space-y-3">
                {progress!.weak_topics.slice(0, 5).map((topic) => (
                  <div key={topic} className="flex items-center justify-between">
                    <span className="text-sm text-gray-300">{topic}</span>
                    <Link href="/companies" className="text-xs text-purple-400 hover:text-purple-300">Practice →</Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-gray-500">Complete sessions to see weak areas</div>
            )}
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="glass rounded-2xl p-6">
            <h2 className="font-semibold mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-400" />
              Recent Sessions
            </h2>
            <div className="space-y-3">
              {Array.isArray(sessions) && sessions.length > 0 ? (
                sessions.slice(0, 4).map((session: { id: string; round_type: string; status: string; created_at: string }) => (
                  <Link key={session.id} href={`/sessions/${session.id}`} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-purple-600/20 flex items-center justify-center">
                      <Play className="w-4 h-4 text-purple-400" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium capitalize">{session.round_type.replace(/_/g, " ")}</div>
                      <div className="text-xs text-gray-500">{new Date(session.created_at).toLocaleDateString()}</div>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${session.status === "completed" ? "bg-green-500/20 text-green-400" : session.status === "in_progress" ? "bg-blue-500/20 text-blue-400" : "bg-gray-500/20 text-gray-400"}`}>
                      {session.status}
                    </span>
                  </Link>
                ))
              ) : (
                <div className="text-sm text-gray-500">No sessions yet. <Link href="/companies" className="text-purple-400">Start one!</Link></div>
              )}
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}

"use client";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { companiesApi, sessionsApi } from "@/lib/api";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft, Star, Clock, CheckCircle, AlertCircle,
  Play, ChevronRight, Code2, Users, Brain, Mic, FileText
} from "lucide-react";
import type { Company, Role, InterviewStage } from "@/types";
import { useAuthStore } from "@/store/auth-store";
import toast from "react-hot-toast";

const ROUND_ICONS: Record<string, React.ElementType> = {
  resume_screening: FileText,
  online_assessment: Code2,
  dsa_coding: Code2,
  low_level_design: Brain,
  high_level_design: Brain,
  behavioral: Users,
  project_deep_dive: FileText,
  leadership_principles: Star,
  hr: Users,
  case_study: FileText,
  group_discussion: Users,
  bar_raiser: AlertCircle,
  hiring_committee: Users,
};

const ROUND_LABELS: Record<string, string> = {
  resume_screening: "Resume Screening",
  online_assessment: "Online Assessment",
  dsa_coding: "DSA / Coding",
  low_level_design: "Low Level Design",
  high_level_design: "System Design",
  behavioral: "Behavioral",
  project_deep_dive: "Project Deep Dive",
  leadership_principles: "Leadership Principles",
  hr: "HR Round",
  case_study: "Case Study",
  group_discussion: "Group Discussion",
  bar_raiser: "Bar Raiser",
  hiring_committee: "Hiring Committee",
};

export default function CompanyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated, accessToken } = useAuthStore();
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [selectedStage, setSelectedStage] = useState<InterviewStage | null>(null);
  const [difficulty, setDifficulty] = useState("medium");
  const [starting, setStarting] = useState(false);

  const { data: company, isLoading } = useQuery<Company>({
    queryKey: ["company", params.slug],
    queryFn: () => companiesApi.getBySlug(params.slug as string).then((r) => r.data),
  });

  const handleStartInterview = async () => {
    if (!isAuthenticated) { router.push("/auth/login"); return; }
    if (!selectedRole || !selectedStage) { toast.error("Please select a role and stage"); return; }
    setStarting(true);
    try {
      const res = await sessionsApi.create({
        company_id: company!.id,
        role_id: selectedRole.id,
        round_type: selectedStage.round_type,
        difficulty,
      });
      router.push(`/interview/${res.data.id}`);
    } catch {
      toast.error("Failed to start session");
    } finally {
      setStarting(false);
    }
  };

  if (isLoading) return (
    <div className="min-h-screen bg-[#050508] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!company) return (
    <div className="min-h-screen bg-[#050508] flex items-center justify-center text-gray-400">Company not found</div>
  );

  const currentPipeline = selectedRole?.pipelines?.[0];

  return (
    <div className="min-h-screen bg-[#050508] p-8">
      <div className="max-w-5xl mx-auto">
        <Link href="/companies" className="flex items-center gap-2 text-gray-400 hover:text-white text-sm mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Companies
        </Link>

        {/* Company Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6 mb-6">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-white font-bold text-2xl">
              {company.name[0]}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold">{company.name}</h1>
                <span className="px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-medium capitalize">
                  {company.tier}
                </span>
              </div>
              <p className="text-gray-400 text-sm mb-3">{company.industry} • {company.headquarters}</p>
              <p className="text-gray-300 text-sm">{company.description}</p>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-1 justify-end mb-1">
                <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                <span className="font-bold">{company.difficulty_rating}</span>
              </div>
              <span className="text-xs text-gray-400">Difficulty</span>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-3 gap-6">
          {/* Role Selection */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="glass rounded-2xl p-5">
            <h2 className="font-semibold mb-4">Select Role</h2>
            <div className="space-y-2">
              {company.roles.map((role) => (
                <button
                  key={role.id}
                  onClick={() => { setSelectedRole(role); setSelectedStage(null); }}
                  className={`w-full text-left p-3 rounded-xl transition-all ${
                    selectedRole?.id === role.id
                      ? "bg-purple-600/30 border border-purple-500/50 text-white"
                      : "bg-white/5 hover:bg-white/10 text-gray-300"
                  }`}
                >
                  <div className="font-medium text-sm">{role.title}</div>
                  {role.level && <div className="text-xs text-gray-400 mt-0.5">{role.level}</div>}
                  {role.avg_package_lpa && (
                    <div className="text-xs text-green-400 mt-1">₹{role.avg_package_lpa}L avg</div>
                  )}
                </button>
              ))}
            </div>
          </motion.div>

          {/* Interview Pipeline */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="col-span-2 glass rounded-2xl p-5">
            <h2 className="font-semibold mb-4">
              {selectedRole ? `${company.name} ${selectedRole.title} Pipeline` : "Select a role to see the pipeline"}
            </h2>
            {currentPipeline ? (
              <div className="space-y-3">
                {currentPipeline.stages.map((stage, index) => {
                  const Icon = ROUND_ICONS[stage.round_type] || Code2;
                  return (
                    <motion.button
                      key={stage.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => setSelectedStage(stage)}
                      className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all ${
                        selectedStage?.id === stage.id
                          ? "bg-purple-600/30 border border-purple-500/50"
                          : "bg-white/5 hover:bg-white/10"
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                        selectedStage?.id === stage.id ? "bg-purple-600 text-white" : "bg-white/10 text-gray-400"
                      }`}>
                        {stage.order}
                      </div>
                      <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                        <Icon className="w-4 h-4 text-purple-400" />
                      </div>
                      <div className="flex-1 text-left">
                        <div className="font-medium text-sm">{stage.name}</div>
                        <div className="text-xs text-gray-400">{ROUND_LABELS[stage.round_type]}</div>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-400">
                        {stage.duration_minutes > 0 && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {stage.duration_minutes}m
                          </span>
                        )}
                        {stage.is_eliminatory && (
                          <span className="text-red-400">Eliminatory</span>
                        )}
                      </div>
                      {selectedStage?.id === stage.id && <CheckCircle className="w-4 h-4 text-purple-400 ml-2" />}
                    </motion.button>
                  );
                })}
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-gray-500 text-sm">
                Select a role to view the interview pipeline
              </div>
            )}
          </motion.div>
        </div>

        {/* Start Interview Panel */}
        {selectedRole && selectedStage && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6 mt-6 border border-purple-500/30">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg mb-1">Ready to Practice?</h3>
                <p className="text-gray-400 text-sm">
                  {company.name} — {selectedRole.title} — {selectedStage.name}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div>
                  <label className="text-xs text-gray-400 block mb-1">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                    <option value="expert">Expert</option>
                  </select>
                </div>
                <button
                  onClick={handleStartInterview}
                  disabled={starting}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 text-white font-semibold hover:opacity-90 transition-all glow-purple disabled:opacity-50"
                >
                  {starting ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                  {starting ? "Starting..." : "Start Interview"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

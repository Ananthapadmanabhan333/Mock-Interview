"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { sessionsApi, createInterviewWebSocket } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";
import {
  Send, Mic, MicOff, StopCircle, Brain, User,
  Code2, Play, Trophy, ChevronRight
} from "lucide-react";
import Link from "next/link";
import Editor from "@monaco-editor/react";
import type { WSMessage, ConversationMessage, FeedbackReport } from "@/types";
import toast from "react-hot-toast";

function ScoreRing({ score, label, color }: { score: number; label: string; color: string }) {
  const r = 28;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - score / 100);
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="72" height="72" className="-rotate-90">
        <circle cx="36" cy="36" r={r} fill="none" stroke="#ffffff10" strokeWidth="4" />
        <circle
          cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="4"
          strokeDasharray={circumference} strokeDashoffset={dashOffset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 1.5s ease" }}
        />
      </svg>
      <div className="text-center -mt-14">
        <div className="text-lg font-bold">{score}</div>
      </div>
      <div className="text-xs text-gray-400 text-center mt-6">{label}</div>
    </div>
  );
}

function FeedbackPanel({ feedback }: { feedback: FeedbackReport }) {
  const verdict = feedback.ai_verdict;
  const verdictColors = { hire: "text-green-400", borderline: "text-yellow-400", no_hire: "text-red-400" };

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6">
      <div className="glass rounded-2xl p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center mx-auto mb-4">
          <Trophy className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Interview Complete!</h2>
        <div className={`text-lg font-semibold ${verdictColors[verdict || "borderline"]}`}>
          AI Verdict: {verdict === "hire" ? "✅ Hire" : verdict === "no_hire" ? "❌ No Hire" : "⚡ Borderline"}
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <h3 className="font-semibold mb-6">Performance Scores</h3>
        <div className="grid grid-cols-3 gap-6">
          {feedback.overall_score != null && <ScoreRing score={Math.round(feedback.overall_score)} label="Overall" color="#8b5cf6" />}
          {feedback.technical_score != null && <ScoreRing score={Math.round(feedback.technical_score)} label="Technical" color="#06b6d4" />}
          {feedback.communication_score != null && <ScoreRing score={Math.round(feedback.communication_score)} label="Communication" color="#10b981" />}
          {feedback.confidence_score != null && <ScoreRing score={Math.round(feedback.confidence_score)} label="Confidence" color="#f59e0b" />}
          {feedback.problem_solving_score != null && <ScoreRing score={Math.round(feedback.problem_solving_score)} label="Problem Solving" color="#ec4899" />}
          {feedback.behavioral_score != null && <ScoreRing score={Math.round(feedback.behavioral_score)} label="Behavioral" color="#6366f1" />}
        </div>
      </div>

      {feedback.detailed_feedback && (
        <div className="glass rounded-2xl p-6">
          <h3 className="font-semibold mb-3">AI Assessment</h3>
          <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-line">{feedback.detailed_feedback}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {feedback.strengths.length > 0 && (
          <div className="glass rounded-2xl p-5">
            <h3 className="font-semibold text-green-400 mb-3">💪 Strengths</h3>
            <ul className="space-y-2">
              {feedback.strengths.map((s, i) => <li key={i} className="text-sm text-gray-300 flex items-start gap-2"><span className="text-green-400 mt-0.5">✓</span>{s}</li>)}
            </ul>
          </div>
        )}
        {feedback.weaknesses.length > 0 && (
          <div className="glass rounded-2xl p-5">
            <h3 className="font-semibold text-orange-400 mb-3">🎯 Areas to Improve</h3>
            <ul className="space-y-2">
              {feedback.weaknesses.map((w, i) => <li key={i} className="text-sm text-gray-300 flex items-start gap-2"><span className="text-orange-400 mt-0.5">→</span>{w}</li>)}
            </ul>
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <Link href="/companies" className="flex-1 py-3 rounded-xl glass text-center font-semibold text-sm hover:bg-white/10 transition-colors">
          Practice Again
        </Link>
        <Link href="/dashboard" className="flex-1 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 text-center font-semibold text-sm hover:opacity-90 transition-opacity">
          View Dashboard
        </Link>
      </div>
    </motion.div>
  );
}

export default function InterviewRoom() {
  const params = useParams();
  const router = useRouter();
  const { accessToken, isAuthenticated } = useAuthStore();
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [input, setInput] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [feedback, setFeedback] = useState<FeedbackReport | null>(null);
  const [isGeneratingFeedback, setIsGeneratingFeedback] = useState(false);
  const [isMicOn, setIsMicOn] = useState(false);
  const [codeContent, setCodeContent] = useState("");
  const [language, setLanguage] = useState("python");

  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sessionId = params.id as string;

  const { data: session } = useQuery({
    queryKey: ["session", sessionId],
    queryFn: () => sessionsApi.get(sessionId).then((r) => r.data),
    enabled: isAuthenticated,
  });

  const isCodingRound = ["dsa_coding", "online_assessment", "low_level_design"].includes(session?.round_type || "");

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, streamingText]);

  const connectWebSocket = useCallback(() => {
    if (!accessToken || !sessionId) return;
    const ws = createInterviewWebSocket(sessionId, accessToken);
    wsRef.current = ws;

    ws.onopen = () => setIsConnected(true);
    ws.onclose = () => setIsConnected(false);
    ws.onerror = () => toast.error("Connection error");

    ws.onmessage = (event) => {
      const msg: WSMessage = JSON.parse(event.data);
      switch (msg.type) {
        case "ai_message":
          setStreamingText("");
          setIsTyping(false);
          setMessages((prev) => [...prev, { role: "assistant", content: msg.content as string }]);
          break;
        case "token":
          setIsTyping(true);
          setStreamingText((prev) => prev + (msg.content as string));
          break;
        case "ai_message_complete":
          setStreamingText("");
          setIsTyping(false);
          setMessages((prev) => [...prev, { role: "assistant", content: msg.content as string }]);
          break;
        case "generating_feedback":
          setIsGeneratingFeedback(true);
          break;
        case "feedback":
          setIsGeneratingFeedback(false);
          setFeedback(msg.content as unknown as FeedbackReport);
          break;
        case "code_result":
          setIsTyping(false);
          const res = msg.content as any;
          toast.success(`Code Evaluated! Score: ${res.overall_score}/100`);
          break;
        case "error":
          toast.error(msg.content as string);
          setIsTyping(false);
          break;
      }
    };
  }, [accessToken, sessionId]);

  useEffect(() => {
    if (isAuthenticated) connectWebSocket();
    return () => wsRef.current?.close();
  }, [isAuthenticated, connectWebSocket]);

  const sendMessage = () => {
    if (!input.trim() || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    const userMsg = input.trim();
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    wsRef.current.send(JSON.stringify({ type: "message", content: userMsg }));
    setInput("");
    setIsTyping(true);
  };

  const endInterview = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "end" }));
    }
  };

  const submitCode = () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    if (!codeContent.trim()) {
      toast.error("Code cannot be empty");
      return;
    }
    toast.loading("Evaluating code...", { id: "code-eval" });
    setIsTyping(true);
    wsRef.current.send(JSON.stringify({
      type: "code_submit",
      code: codeContent,
      language: language,
      problem: "Evaluate this solution based on our recent conversation."
    }));
    setTimeout(() => toast.dismiss("code-eval"), 3000);
  };

  if (feedback) {
    return (
      <div className="min-h-screen bg-[#050508] p-8">
        <div className="max-w-3xl mx-auto">
          <FeedbackPanel feedback={feedback} />
        </div>
      </div>
    );
  }

  const ChatContent = (
    <div className="flex-1 overflow-y-auto p-6 space-y-4">
      {isGeneratingFeedback ? (
        <div className="flex flex-col items-center justify-center h-full gap-4">
          <div className="w-12 h-12 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-400">Generating your feedback report...</p>
        </div>
      ) : (
        <>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
            >
              <div className={`w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center ${
                msg.role === "assistant"
                  ? "bg-gradient-to-br from-purple-500 to-cyan-500"
                  : "bg-white/10"
              }`}>
                {msg.role === "assistant" ? <Brain className="w-4 h-4 text-white" /> : <User className="w-4 h-4 text-gray-300" />}
              </div>
              <div className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "assistant"
                  ? "glass text-gray-100"
                  : "bg-purple-600/20 border border-purple-500/30 text-white"
              }`}>
                {msg.content}
              </div>
            </motion.div>
          ))}

          {/* Streaming text */}
          {streamingText && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
              <div className="w-8 h-8 rounded-xl flex-shrink-0 bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center ai-pulse">
                <Brain className="w-4 h-4 text-white" />
              </div>
              <div className="max-w-2xl glass rounded-2xl px-4 py-3 text-sm leading-relaxed text-gray-100">
                {streamingText}
                <span className="inline-block w-0.5 h-4 bg-purple-400 ml-0.5 cursor-blink" />
              </div>
            </motion.div>
          )}

          {isTyping && !streamingText && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center ai-pulse">
                <Brain className="w-4 h-4 text-white" />
              </div>
              <div className="glass rounded-2xl px-4 py-3">
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="w-2 h-2 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: `${i * 0.2}s` }} />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </>
      )}
    </div>
  );

  return (
    <div className="h-screen bg-[#050508] flex flex-col">
      {/* Header */}
      <header className="glass border-b border-white/5 px-6 py-4 flex items-center justify-between flex-shrink-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-semibold text-sm">LoopPrep AI Interview</div>
            <div className="text-xs text-gray-400 capitalize">{session?.round_type?.replace(/_/g, " ")} • {session?.difficulty}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-full ${isConnected ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>
            <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-400 animate-pulse" : "bg-red-400"}`} />
            {isConnected ? "Connected" : "Disconnected"}
          </div>
          <button
            onClick={endInterview}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600/20 text-red-400 border border-red-600/30 text-sm hover:bg-red-600/30 transition-colors"
          >
            <StopCircle className="w-4 h-4" />
            End & Get Feedback
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {isCodingRound ? (
          <>
            {/* Split View for Coding Rounds */}
            <div className="w-1/3 flex flex-col border-r border-white/5">
              {ChatContent}
              <div className="glass border-t border-white/5 p-4 flex-shrink-0">
                <div className="flex flex-col gap-2">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
                    }}
                    placeholder="Talk to interviewer..."
                    rows={2}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-none text-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={sendMessage}
                      disabled={!input.trim() || !isConnected}
                      className="w-full py-2 rounded-xl bg-gradient-to-br from-purple-600 to-cyan-600 flex justify-center items-center gap-2 text-sm font-semibold hover:opacity-90 disabled:opacity-30 transition-all"
                    >
                      <Send className="w-4 h-4" /> Send
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="w-2/3 flex flex-col bg-[#1e1e1e]">
              <div className="h-12 border-b border-white/10 flex items-center justify-between px-4 bg-[#252526]">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <Code2 className="w-4 h-4" />
                    Code Editor
                  </div>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="bg-[#1e1e1e] border border-white/10 rounded px-2 py-1 text-xs text-white outline-none"
                  >
                    <option value="python">Python</option>
                    <option value="javascript">JavaScript</option>
                    <option value="typescript">TypeScript</option>
                    <option value="java">Java</option>
                    <option value="cpp">C++</option>
                  </select>
                </div>
                <button
                  onClick={submitCode}
                  className="flex items-center gap-2 bg-green-600/20 text-green-400 border border-green-500/30 px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-green-600/30 transition-colors"
                >
                  <Play className="w-3 h-3" /> Run & Evaluate
                </button>
              </div>
              <div className="flex-1">
                <Editor
                  height="100%"
                  theme="vs-dark"
                  language={language}
                  value={codeContent}
                  onChange={(val) => setCodeContent(val || "")}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    fontFamily: "JetBrains Mono, monospace",
                    padding: { top: 16 },
                  }}
                />
              </div>
            </div>
          </>
        ) : (
          /* Normal Chat View */
          <div className="flex-1 flex flex-col">
            {ChatContent}
            <div className="glass border-t border-white/5 p-4 flex-shrink-0">
              <div className="flex items-end gap-3 max-w-4xl mx-auto">
                <button
                  onClick={() => setIsMicOn(!isMicOn)}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                    isMicOn ? "bg-red-600/30 text-red-400 border border-red-500/30" : "glass text-gray-400 hover:text-white"
                  }`}
                >
                  {isMicOn ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
                  }}
                  placeholder="Type your response... (Enter to send, Shift+Enter for new line)"
                  rows={2}
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-none text-sm"
                />
                <button
                  onClick={sendMessage}
                  disabled={!input.trim() || !isConnected}
                  className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center hover:opacity-90 disabled:opacity-30 transition-all"
                >
                  <Send className="w-4 h-4 text-white" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

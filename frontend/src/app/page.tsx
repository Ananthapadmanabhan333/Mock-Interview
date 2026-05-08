"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useState, useEffect } from "react";
import {
  Brain, Zap, Target, BarChart3, Code2, Mic,
  Users, Trophy, ChevronRight, Play, Star,
  ArrowRight, Check, Sparkles, Shield, Globe
} from "lucide-react";

const COMPANIES = [
  { name: "Google", tier: "FAANG", color: "#4285F4", difficulty: "4.8/5" },
  { name: "Amazon", tier: "FAANG", color: "#FF9900", difficulty: "4.5/5" },
  { name: "Meta", tier: "FAANG", color: "#0866FF", difficulty: "4.6/5" },
  { name: "Microsoft", tier: "FAANG", color: "#00A4EF", difficulty: "4.3/5" },
  { name: "Netflix", tier: "FAANG", color: "#E50914", difficulty: "4.7/5" },
  { name: "NVIDIA", tier: "Tier 1", color: "#76B900", difficulty: "4.5/5" },
  { name: "Uber", tier: "Tier 1", color: "#000000", difficulty: "4.2/5" },
  { name: "Goldman Sachs", tier: "Finance", color: "#6666FF", difficulty: "4.4/5" },
  { name: "Deloitte", tier: "Consulting", color: "#86BC25", difficulty: "3.8/5" },
  { name: "EY", tier: "Consulting", color: "#FFE600", difficulty: "3.5/5" },
  { name: "TCS", tier: "Service", color: "#0099CC", difficulty: "2.5/5" },
  { name: "Infosys", tier: "Service", color: "#007CC3", difficulty: "2.3/5" },
  { name: "Wipro", tier: "Service", color: "#341F6E", difficulty: "2.2/5" },
];

const FEATURES = [
  {
    icon: Brain,
    title: "AI Interviewer",
    description: "GPT-4 powered AI that simulates real recruiters with adaptive questioning and conversational memory.",
    gradient: "from-purple-500 to-violet-600",
  },
  {
    icon: Target,
    title: "Company-Specific Pipelines",
    description: "Exact interview stages for 13+ companies — Google, Amazon, Meta and more with round-specific prep.",
    gradient: "from-cyan-500 to-blue-600",
  },
  {
    icon: Code2,
    title: "Live Coding Environment",
    description: "Monaco editor with multi-language support, AI code evaluation, and complexity analysis.",
    gradient: "from-emerald-500 to-teal-600",
  },
  {
    icon: Mic,
    title: "Voice Interviews",
    description: "Whisper-powered speech-to-text lets you practice verbal communication in real-time.",
    gradient: "from-pink-500 to-rose-600",
  },
  {
    icon: BarChart3,
    title: "AI Feedback Engine",
    description: "Detailed reports with scores for technical, communication, confidence, and behavioral dimensions.",
    gradient: "from-orange-500 to-amber-600",
  },
  {
    icon: Trophy,
    title: "Progress Tracking",
    description: "XP system, streaks, badges, and company readiness scores to gamify your preparation.",
    gradient: "from-yellow-500 to-orange-600",
  },
];

const TESTIMONIALS = [
  {
    name: "Arjun Sharma",
    role: "SDE at Google",
    text: "LoopPrep AI's mock interviews were eerily similar to my actual Google onsite. The adaptive questioning really prepared me.",
    rating: 5,
    avatar: "AS",
  },
  {
    name: "Priya Menon",
    role: "SDE-2 at Amazon",
    text: "The Leadership Principles practice was game-changing. The AI understood exactly what Amazon looks for.",
    rating: 5,
    avatar: "PM",
  },
  {
    name: "Rohan Verma",
    role: "Software Engineer at Meta",
    text: "The feedback reports are incredibly detailed. I improved my system design score by 40% in 2 weeks.",
    rating: 5,
    avatar: "RV",
  },
];

const PRICING = [
  {
    name: "Free",
    price: "₹0",
    period: "forever",
    features: ["5 AI interview sessions/month", "3 companies", "Basic feedback", "DSA practice", "Community access"],
    cta: "Get Started",
    popular: false,
  },
  {
    name: "Pro",
    price: "₹999",
    period: "per month",
    features: [
      "Unlimited AI interviews",
      "All 13+ companies",
      "Detailed feedback reports",
      "Voice interview mode",
      "Live coding environment",
      "Progress analytics",
      "Priority support",
    ],
    cta: "Start Free Trial",
    popular: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "for teams",
    features: [
      "Everything in Pro",
      "Team leaderboards",
      "Custom company pipelines",
      "Admin dashboard",
      "API access",
      "Dedicated support",
      "White-label option",
    ],
    cta: "Contact Sales",
    popular: false,
  },
];

const STATS = [
  { value: "50K+", label: "Interviews Conducted" },
  { value: "13+", label: "Companies Supported" },
  { value: "87%", label: "Offer Rate" },
  { value: "4.9★", label: "User Rating" },
];

export default function LandingPage() {
  const [activeFeature, setActiveFeature] = useState(0);
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % FEATURES.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#050508] overflow-hidden">
      {/* Navigation */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
        style={{
          background: scrollY > 50 ? "rgba(5, 5, 8, 0.9)" : "transparent",
          backdropFilter: scrollY > 50 ? "blur(20px)" : "none",
          borderBottom: scrollY > 50 ? "1px solid rgba(139, 92, 246, 0.1)" : "none",
        }}
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold gradient-text">LoopPrep AI</span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="hidden md:flex items-center gap-8"
          >
            {["Features", "Companies", "Pricing", "About"].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                {item}
              </a>
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3"
          >
            <Link
              href="/auth/login"
              className="text-sm text-gray-400 hover:text-white transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/auth/register"
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-cyan-600 text-white text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Get Started Free
            </Link>
          </motion.div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center pt-20">
        {/* Background effects */}
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-purple-600/20 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-20 right-1/4 w-[400px] h-[400px] bg-cyan-600/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-8"
          >
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="text-sm text-purple-300">AI-Powered Interview Preparation Platform</span>
            <span className="px-2 py-0.5 rounded-full bg-purple-600/30 text-purple-300 text-xs">New</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-5xl md:text-7xl font-bold leading-tight mb-6"
          >
            Ace Every Interview
            <br />
            <span className="gradient-text">With AI by Your Side</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-xl text-gray-400 max-w-3xl mx-auto mb-10"
          >
            Practice realistic interviews for Google, Amazon, Meta, and 10+ more companies.
            Get AI-generated feedback, track your progress, and land your dream job.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
          >
            <Link
              href="/auth/register"
              className="group flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 text-white font-semibold text-lg hover:opacity-90 transition-all glow-purple"
            >
              Start Practicing Free
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <button className="flex items-center gap-2 px-8 py-4 rounded-xl glass text-white font-semibold text-lg hover:bg-white/5 transition-colors">
              <Play className="w-5 h-5 text-purple-400" />
              Watch Demo
            </button>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto"
          >
            {STATS.map((stat) => (
              <div key={stat.label} className="glass rounded-2xl p-4">
                <div className="text-2xl font-bold gradient-text">{stat.value}</div>
                <div className="text-sm text-gray-400">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Floating company badges */}
        <div className="absolute bottom-20 left-8 hidden lg:block">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1 }}
            className="glass rounded-2xl p-4 float"
          >
            <div className="text-xs text-gray-400 mb-1">Latest Session</div>
            <div className="text-sm font-semibold">Google DSA Round</div>
            <div className="text-xs text-green-400 mt-1">Score: 87/100 ✓</div>
          </motion.div>
        </div>
        <div className="absolute bottom-32 right-8 hidden lg:block">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1.2 }}
            className="glass rounded-2xl p-4 float"
            style={{ animationDelay: "1s" }}
          >
            <div className="text-xs text-gray-400 mb-1">AI Feedback</div>
            <div className="text-sm font-semibold">Communication: 92%</div>
            <div className="text-xs text-purple-400 mt-1">↑ +15% from last session</div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-32 relative">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-6">
              <Zap className="w-4 h-4 text-cyan-400" />
              <span className="text-sm text-cyan-300">Platform Features</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Everything You Need to <span className="gradient-text">Get Hired</span>
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              A complete ecosystem for interview preparation, from coding rounds to behavioral interviews.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className={`glass rounded-2xl p-6 card-hover cursor-pointer ${
                  activeFeature === index ? "border-purple-500/50 glow-purple" : ""
                }`}
                onClick={() => setActiveFeature(index)}
              >
                <div
                  className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4`}
                >
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Companies Section */}
      <section id="companies" className="py-32 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-purple-950/10 to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-6">
              <Globe className="w-4 h-4 text-purple-400" />
              <span className="text-sm text-purple-300">13+ Companies Supported</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Practice for Your <span className="gradient-text">Dream Company</span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {COMPANIES.map((company, index) => (
              <motion.div
                key={company.name}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
                className="glass rounded-2xl p-4 card-hover text-center"
              >
                <div
                  className="w-10 h-10 rounded-xl mx-auto mb-3 flex items-center justify-center text-white font-bold text-sm"
                  style={{ backgroundColor: company.color + "33", border: `1px solid ${company.color}44` }}
                >
                  {company.name[0]}
                </div>
                <div className="font-semibold text-sm">{company.name}</div>
                <div className="text-xs text-gray-500 mt-1">{company.tier}</div>
                <div className="text-xs text-purple-400 mt-1">⚡ {company.difficulty}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Interview Flow Section */}
      <section className="py-32 relative">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              How <span className="gradient-text">LoopPrep AI</span> Works
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: "01", title: "Select Company & Role", desc: "Choose from 13+ companies and specific roles like Google SWE L3 or Amazon SDE-1." },
              { step: "02", title: "Review Pipeline", desc: "See the exact interview stages that company uses for your chosen role." },
              { step: "03", title: "Start AI Interview", desc: "The AI interviewer greets you, reads your context, and begins the round." },
              { step: "04", title: "Get Detailed Feedback", desc: "Receive a comprehensive report with scores, strengths, and improvement roadmap." },
            ].map((item, index) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.15 }}
                className="relative"
              >
                <div className="glass rounded-2xl p-6 h-full">
                  <div className="text-4xl font-black gradient-text mb-4">{item.step}</div>
                  <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                  <p className="text-gray-400 text-sm">{item.desc}</p>
                </div>
                {index < 3 && (
                  <div className="hidden md:block absolute top-1/2 -right-3 z-10">
                    <ChevronRight className="w-6 h-6 text-purple-500" />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-32">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold mb-4">
              Loved by <span className="gradient-text">Candidates Worldwide</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, index) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass rounded-2xl p-6"
              >
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(t.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-gray-300 text-sm leading-relaxed mb-6">&quot;{t.text}&quot;</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-white font-bold text-sm">
                    {t.avatar}
                  </div>
                  <div>
                    <div className="font-semibold text-sm">{t.name}</div>
                    <div className="text-gray-400 text-xs">{t.role}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-32">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold mb-4">
              Simple, <span className="gradient-text">Transparent Pricing</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {PRICING.map((plan, index) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className={`glass rounded-2xl p-6 relative ${
                  plan.popular ? "border-purple-500/50 glow-purple" : ""
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-purple-600 to-cyan-600 text-white text-xs font-semibold">
                    Most Popular
                  </div>
                )}
                <div className="mb-6">
                  <h3 className="text-lg font-semibold mb-1">{plan.name}</h3>
                  <div className="flex items-end gap-1">
                    <span className="text-3xl font-black gradient-text">{plan.price}</span>
                    <span className="text-gray-400 text-sm mb-1">/{plan.period}</span>
                  </div>
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-gray-300">
                      <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/auth/register"
                  className={`block text-center py-3 rounded-xl font-semibold text-sm transition-all ${
                    plan.popular
                      ? "bg-gradient-to-r from-purple-600 to-cyan-600 text-white hover:opacity-90"
                      : "glass text-white hover:bg-white/5"
                  }`}
                >
                  {plan.cta}
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-purple-950/20 to-transparent pointer-events-none" />
        <div className="max-w-3xl mx-auto px-6 text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center mx-auto mb-8">
              <Brain className="w-9 h-9 text-white" />
            </div>
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Ready to Land Your <span className="gradient-text">Dream Job?</span>
            </h2>
            <p className="text-xl text-gray-400 mb-10">
              Join 50,000+ candidates who have accelerated their careers with LoopPrep AI.
            </p>
            <Link
              href="/auth/register"
              className="inline-flex items-center gap-3 px-10 py-4 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-600 text-white font-semibold text-lg hover:opacity-90 transition-all glow-purple"
            >
              Start for Free Today
              <ArrowRight className="w-5 h-5" />
            </Link>
            <p className="text-gray-500 text-sm mt-4">No credit card required • 5 free sessions monthly</p>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center">
                <Brain className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold gradient-text">LoopPrep AI</span>
            </div>
            <div className="flex items-center gap-6 text-sm text-gray-500">
              <a href="#" className="hover:text-white transition-colors">Privacy</a>
              <a href="#" className="hover:text-white transition-colors">Terms</a>
              <a href="#" className="hover:text-white transition-colors">Contact</a>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Shield className="w-4 h-4" />
              <span>© 2026 LoopPrep AI. All rights reserved.</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

"use client";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { companiesApi } from "@/lib/api";
import Link from "next/link";
import { useState } from "react";
import { Search, Filter, Globe, Star } from "lucide-react";
import type { CompanyListItem } from "@/types";

const TIERS = [
  { value: "", label: "All Companies" },
  { value: "faang", label: "FAANG" },
  { value: "tier1", label: "Tier 1" },
  { value: "finance", label: "Finance" },
  { value: "consulting", label: "Consulting" },
  { value: "service", label: "Service" },
];

const TIER_COLORS: Record<string, string> = {
  faang: "from-purple-500 to-violet-600",
  tier1: "from-cyan-500 to-blue-600",
  finance: "from-green-500 to-emerald-600",
  consulting: "from-orange-500 to-amber-600",
  service: "from-pink-500 to-rose-600",
  startup: "from-yellow-500 to-orange-600",
};

const TIER_BADGES: Record<string, string> = {
  faang: "FAANG",
  tier1: "Tier 1",
  finance: "Finance",
  consulting: "Consulting",
  service: "IT Service",
  startup: "Startup",
};

export default function CompaniesPage() {
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("");

  const { data: companies, isLoading } = useQuery<CompanyListItem[]>({
    queryKey: ["companies", tierFilter, search],
    queryFn: () =>
      companiesApi
        .list({ tier: tierFilter || undefined, search: search || undefined })
        .then((r) => r.data),
  });

  return (
    <div className="min-h-screen bg-[#050508] p-8">
      <div className="max-w-6xl mx-auto">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
            <Link href="/dashboard" className="hover:text-white">Dashboard</Link>
            <span>/</span>
            <span className="text-white">Companies</span>
          </div>
          <h1 className="text-3xl font-bold mb-2">
            Company <span className="gradient-text">Explorer</span>
          </h1>
          <p className="text-gray-400">Choose a company and start practicing with their exact interview pipeline</p>
        </motion.div>

        {/* Filters */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="flex gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search companies..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
            />
          </div>
          <div className="flex gap-2">
            {TIERS.map((tier) => (
              <button
                key={tier.value}
                onClick={() => setTierFilter(tier.value)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  tierFilter === tier.value
                    ? "bg-purple-600 text-white"
                    : "glass text-gray-400 hover:text-white"
                }`}
              >
                {tier.label}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Company Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="shimmer rounded-2xl h-48" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {(companies || []).map((company, index) => (
              <motion.div
                key={company.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
              >
                <Link href={`/companies/${company.slug}`}>
                  <div className="glass rounded-2xl p-5 card-hover h-full flex flex-col">
                    <div className="flex items-start justify-between mb-4">
                      <div
                        className={`w-12 h-12 rounded-xl bg-gradient-to-br ${
                          TIER_COLORS[company.tier] || "from-gray-500 to-gray-600"
                        } flex items-center justify-center text-white font-bold text-lg`}
                      >
                        {company.name[0]}
                      </div>
                      <span className="text-xs px-2 py-1 rounded-full bg-white/10 text-gray-400">
                        {TIER_BADGES[company.tier]}
                      </span>
                    </div>
                    <h3 className="font-bold text-lg mb-1">{company.name}</h3>
                    <p className="text-xs text-gray-400 mb-4">{company.industry}</p>
                    <div className="mt-auto flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                        <span className="text-xs text-gray-400">{company.difficulty_rating}/5</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Globe className="w-3 h-3 text-gray-400" />
                        <span className="text-xs text-gray-400">{company.role_count} roles</span>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}

        {!isLoading && (!companies || companies.length === 0) && (
          <div className="text-center py-20 text-gray-500">
            <Globe className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No companies found. Try a different filter.</p>
          </div>
        )}
      </div>
    </div>
  );
}

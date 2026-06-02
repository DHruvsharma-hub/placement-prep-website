"use client";

import { useFilterStore } from "@/store/filterStore";
import { X } from "lucide-react";

export function FilterPanel({ type }: { type: 'questions' | 'experiences' }) {
  const { 
    company, role, topic, difficulty, outcome, 
    setFilter, clearFilters 
  } = useFilterStore();

  const TOPICS = ["DSA", "OS", "DBMS", "Networking", "System Design", "Aptitude", "HR", "Other"];
  const DIFFICULTIES = ["Easy", "Medium", "Hard"];
  const OUTCOMES = ["selected", "rejected", "on_hold"];

  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm sticky top-20">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-slate-900">Filters</h3>
        <button onClick={clearFilters} className="text-xs font-medium text-[#C05800] hover:underline">
          Clear All
        </button>
      </div>

      {type === 'questions' && (
        <>
          <div className="mb-5">
            <h4 className="text-sm font-medium text-slate-700 mb-2">Topic</h4>
            <div className="space-y-2">
              {TOPICS.map(t => (
                <label key={t} className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="rounded border-slate-300 text-[#C05800] focus:ring-[#C05800]"
                    checked={topic.includes(t)}
                    onChange={(e) => {
                      if (e.target.checked) setFilter('topic', [...topic, t]);
                      else setFilter('topic', topic.filter(x => x !== t));
                    }}
                  />
                  {t}
                </label>
              ))}
            </div>
          </div>

          <div className="mb-5">
            <h4 className="text-sm font-medium text-slate-700 mb-2">Difficulty</h4>
            <div className="space-y-2">
              {DIFFICULTIES.map(d => (
                <label key={d} className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                  <input 
                    type="radio" 
                    name="difficulty"
                    className="border-slate-300 text-[#C05800] focus:ring-[#C05800]"
                    checked={difficulty === d}
                    onChange={() => setFilter('difficulty', d)}
                  />
                  {d}
                </label>
              ))}
            </div>
          </div>
        </>
      )}

      {type === 'experiences' && (
        <div className="mb-5">
          <h4 className="text-sm font-medium text-slate-700 mb-2">Outcome</h4>
          <div className="space-y-2">
            {OUTCOMES.map(o => (
              <label key={o} className="flex items-center gap-2 text-sm text-slate-600 capitalize cursor-pointer">
                <input 
                  type="radio" 
                  name="outcome"
                  className="border-slate-300 text-[#C05800] focus:ring-[#C05800]"
                  checked={outcome === o}
                  onChange={() => setFilter('outcome', o)}
                />
                {o.replace('_', ' ')}
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

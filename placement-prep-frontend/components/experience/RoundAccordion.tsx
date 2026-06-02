"use client";

import { useState } from "react";
import { ChevronDown, Clock, Lightbulb, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

export function RoundAccordion({ round, index }: { round: any, index: number }) {
  const [isOpen, setIsOpen] = useState(index === 0);

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white mb-4 shadow-sm">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 bg-slate-50/50 hover:bg-slate-50 transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FDFBD4] text-[#713600] font-bold text-sm">
            {round.roundNumber}
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 capitalize text-base">
              {round.roundType?.replace('_', ' ') || 'Interview Round'}
            </h3>
            {round.duration && (
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <Clock className="h-3 w-3" /> {round.duration}
              </p>
            )}
          </div>
        </div>
        <ChevronDown className={cn("h-5 w-5 text-slate-400 transition-transform", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div className="p-5 border-t border-slate-100 space-y-6">
          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-2">Experience</h4>
            <p className="text-sm text-slate-700 whitespace-pre-wrap">{round.description}</p>
          </div>

          {round.questionsAsked && round.questionsAsked.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-1.5">
                <MessageSquare className="h-4 w-4 text-[#C05800]" /> Questions Asked
              </h4>
              <ul className="space-y-2">
                {round.questionsAsked.map((q: string, i: number) => (
                  <li key={i} className="text-sm text-slate-700 bg-slate-50 px-3 py-2 rounded-md border border-slate-100 flex gap-2">
                    <span className="text-slate-400">{i+1}.</span> {q}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {round.tips && (
            <div className="bg-[#FDFBD4] rounded-lg p-4 border border-[#C05800]/20">
              <h4 className="text-sm font-semibold text-[#38240D] mb-1 flex items-center gap-1.5">
                <Lightbulb className="h-4 w-4 text-[#C05800]" /> Tips for this round
              </h4>
              <p className="text-sm text-[#713600]">{round.tips}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

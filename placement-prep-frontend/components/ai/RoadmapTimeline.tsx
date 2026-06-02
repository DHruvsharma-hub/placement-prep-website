import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { Clock, AlertCircle } from "lucide-react";

export function RoadmapTimeline({ roadmap }: { roadmap: any[] }) {
  if (!roadmap || !roadmap.length) return null;

  return (
    <div className="space-y-6">
      {roadmap.map((day, index) => (
        <div key={index} className="relative pl-8 md:pl-0">
          {/* Vertical line for desktop */}
          <div className="hidden md:block absolute left-[120px] top-0 bottom-[-24px] w-0.5 bg-[#FDFBD4] z-0"></div>
          
          {/* Vertical line for mobile */}
          <div className="md:hidden absolute left-3 top-0 bottom-[-24px] w-0.5 bg-[#FDFBD4] z-0"></div>
          
          <div className="md:flex items-start gap-8 relative z-10">
            {/* Day indicator */}
            <div className="hidden md:flex flex-col items-end w-[88px] flex-shrink-0 pt-3 bg-slate-50 relative">
              <span className="text-sm font-bold text-[#C05800] uppercase tracking-wider">Day {day.day}</span>
              <span className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                <Clock className="h-3 w-3" /> {day.estimatedHours}h
              </span>
            </div>
            
            {/* Mobile day indicator */}
            <div className="md:hidden absolute -left-5 top-3 bg-[#FDFBD4] rounded-full px-2 py-0.5 text-xs font-bold text-[#713600] border-2 border-white">
              D{day.day}
            </div>

            {/* Content Card */}
            <Card className="flex-1 p-5 border-l-4 border-l-[#C05800] shadow-sm hover:shadow-md transition-shadow">
              <div className="md:hidden mb-2 flex items-center justify-between">
                <span className="text-sm font-bold text-[#C05800] uppercase">Day {day.day}</span>
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {day.estimatedHours}h
                </span>
              </div>
              
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-bold text-slate-900">{day.topic}</h3>
                {day.priority === 'High' && (
                  <Badge variant="danger" className="flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> High Priority
                  </Badge>
                )}
              </div>
              
              <div className="mb-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Focus Areas</h4>
                <div className="flex flex-wrap gap-2">
                  {day.subtopics?.map((sub: string, i: number) => (
                    <Badge key={i} variant="secondary">{sub}</Badge>
                  ))}
                </div>
              </div>
              
              {day.sampleQuestions && day.sampleQuestions.length > 0 && (
                <div className="bg-slate-50 rounded-lg p-3 border">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Practice Questions</h4>
                  <ul className="space-y-2">
                    {day.sampleQuestions.map((q: any, i: number) => (
                      <li key={i} className="text-sm text-slate-700 flex gap-2">
                        <span className="text-[#C05800]/60 font-medium">{i + 1}.</span>
                        <span>{q.text || q.questionText || q}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </div>
        </div>
      ))}
    </div>
  );
}

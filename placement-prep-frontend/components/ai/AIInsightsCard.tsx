import { Card, CardContent, CardHeader, CardTitle } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { BrainCircuit } from "lucide-react";

export function AIInsightsCard({ insights }: { insights: any }) {
  if (!insights) return null;

  return (
    <Card className="border-[#C05800]/20 bg-[#FDFBD4]/30 overflow-hidden h-full">
      <CardHeader className="bg-white/50 border-b pb-4">
        <div className="flex items-center gap-2">
          <div className="bg-[#C05800] text-white p-1.5 rounded-md">
            <BrainCircuit className="h-4 w-4" />
          </div>
          <CardTitle className="text-lg text-[#38240D]">AI Preparation Insights</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-6">
        <div className="mb-6">
          <h4 className="text-sm font-semibold text-slate-700 mb-3">Topic Distribution</h4>
          <div className="space-y-3">
            {Object.entries(insights.topicDistribution || {}).map(([topic, percentage]: [string, any]) => (
              <div key={topic}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{topic}</span>
                  <span className="text-slate-500">{percentage}%</span>
                </div>
                <div className="h-2 bg-[#FDFBD4] rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[#C05800] rounded-full" 
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        
        <div>
          <h4 className="text-sm font-semibold text-slate-700 mb-3">Top Questions</h4>
          <div className="space-y-3">
            {insights.topQuestions?.map((q: any) => (
              <div key={q._id || q.text} className="bg-white p-3 rounded-lg border shadow-sm text-sm">
                <div className="flex justify-between gap-2 mb-1">
                  <Badge variant="topic" className="text-[10px] px-1.5 py-0">{q.topic}</Badge>
                  <span className="text-xs text-slate-500">{q.frequency || 1}x asked</span>
                </div>
                <p className="text-slate-800 line-clamp-2">{q.text || q.questionText}</p>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

import { Card, CardContent } from "../ui/Card";
import { CheckCircle2, XCircle } from "lucide-react";

export function SkillMatchResult({ match }: { match: any }) {
  if (!match) return null;

  return (
    <Card className="overflow-hidden h-full">
      <div className="bg-[#C05800] p-8 text-center text-white">
        <h3 className="text-lg font-medium text-orange-100 mb-2">Resume Match Score</h3>
        <div className="flex items-center justify-center">
          <div className="relative h-32 w-32 flex items-center justify-center rounded-full bg-[#713600]/30 border-4 border-[#FDFBD4]/60">
            <span className="text-4xl font-bold">{match.matchPercent || match.matchPercentage || 0}%</span>
          </div>
        </div>
      </div>
      <CardContent className="p-0 h-full">
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x border-t h-full min-h-[250px]">
          <div className="p-6 bg-green-50/30 h-full">
            <h4 className="font-semibold text-green-800 flex items-center gap-2 mb-4">
              <CheckCircle2 className="h-5 w-5 text-green-600" /> Found Skills
            </h4>
            {match.matched && match.matched.length > 0 ? (
              <ul className="space-y-2">
                {match.matched.map((skill: string, i: number) => (
                  <li key={i} className="text-sm text-green-700 font-medium flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span> {skill}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-green-600/70">No matching skills found.</p>
            )}
          </div>
          <div className="p-6 bg-red-50/30 h-full">
            <h4 className="font-semibold text-red-800 flex items-center gap-2 mb-4">
              <XCircle className="h-5 w-5 text-red-600" /> Missing Skills
            </h4>
            {match.missing && match.missing.length > 0 ? (
              <ul className="space-y-2">
                {match.missing.map((skill: string, i: number) => (
                  <li key={i} className="text-sm text-red-700 font-medium flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500"></span> {skill}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-red-600/70">No missing skills detected.</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

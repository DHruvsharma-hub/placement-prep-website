import Link from "next/link";
import { Card, CardContent, CardFooter, CardHeader } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { ThumbsUp, Building2, Calendar, FileText } from "lucide-react";

export function ExperienceCard({ experience }: { experience: any }) {
  const isSelected = experience.outcome === "selected";
  const outcomeVariant = isSelected ? "success" : experience.outcome === "rejected" ? "danger" : "warning";

  return (
    <Card className="hover:border-[#C05800]/30 transition-colors">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-semibold text-lg text-slate-900 group-hover:text-[#C05800] transition-colors">
              <Link href={`/experiences/${experience._id}`}>
                {experience.role}
              </Link>
            </h3>
            <div className="flex items-center gap-2 mt-1 text-sm text-slate-500">
              <Building2 className="h-4 w-4" />
              <span>{experience.company?.name || "Company"}</span>
              <span className="text-slate-300">•</span>
              <Calendar className="h-4 w-4" />
              <span>{experience.year}</span>
            </div>
          </div>
          <Badge variant={outcomeVariant} className="capitalize">
            {experience.outcome}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2 mb-3">
          <Badge variant="outline">{experience.roleType}</Badge>
          <Badge variant="outline">{experience.rounds?.length || 0} Rounds</Badge>
        </div>
        <p className="text-sm text-slate-600 line-clamp-2">
          {experience.overallPreparation || "No preparation tips provided."}
        </p>
      </CardContent>
      <CardFooter className="pt-0 justify-between">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <FileText className="h-4 w-4" />
          <span>{experience.author?.name || "Anonymous"}</span>
        </div>
        <div className="flex items-center gap-1 text-sm font-medium text-slate-600">
          <ThumbsUp className="h-4 w-4 text-[#C05800]" />
          {experience.upvoteCount || 0}
        </div>
      </CardFooter>
    </Card>
  );
}

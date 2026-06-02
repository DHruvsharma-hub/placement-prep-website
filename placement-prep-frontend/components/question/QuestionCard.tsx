import Link from "next/link";
import { Card, CardContent, CardFooter } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { ThumbsUp, HelpCircle } from "lucide-react";

export function QuestionCard({ question }: { question: any }) {
  const diffVariant = 
    question.difficulty === "Easy" ? "success" : 
    question.difficulty === "Hard" ? "danger" : "warning";

  return (
    <Card className="hover:border-[#C05800]/30 transition-colors flex flex-col h-full">
      <CardContent className="pt-6 flex-grow">
        <div className="flex justify-between items-start gap-4 mb-4">
          <div className="flex flex-wrap gap-2">
            <Badge variant="topic">{question.topic || "Other"}</Badge>
            <Badge variant={diffVariant}>{question.difficulty || "Medium"}</Badge>
          </div>
          <Badge variant="outline" className="flex items-center gap-1 bg-slate-50">
            <HelpCircle className="h-3 w-3" />
            Asked {question.frequency || 1}x
          </Badge>
        </div>
        <h3 className="font-medium text-slate-900 line-clamp-3">
          <Link href={`/questions/${question._id}`} className="hover:text-[#C05800] transition-colors">
            {question.text || question.questionText}
          </Link>
        </h3>
      </CardContent>
      <CardFooter className="pt-0 border-t mt-auto px-6 py-3 justify-between bg-slate-50/50 rounded-b-xl">
        <div className="text-xs text-slate-500 flex flex-wrap gap-1">
          {question.companies?.slice(0, 3).map((c: any) => (
            <span key={c._id || c} className="font-medium">{c.name || c}</span>
          ))}
          {(question.companies?.length || 0) > 3 && <span>+{question.companies.length - 3} more</span>}
        </div>
        <div className="flex items-center gap-1 text-sm font-medium text-slate-600">
          <ThumbsUp className="h-4 w-4 text-[#C05800]" />
          {question.upvoteCount || question.upvotes || 0}
        </div>
      </CardFooter>
    </Card>
  );
}

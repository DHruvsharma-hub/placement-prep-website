"use client";

import { useQuestions } from "@/lib/hooks";
import { QuestionCard } from "@/components/question/QuestionCard";
import { FilterPanel } from "@/components/ui/FilterPanel";
import { Skeleton } from "@/components/ui/Skeleton";
import { useFilterStore } from "@/store/filterStore";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/Input";
import { Search } from "lucide-react";

export default function QuestionsPage() {
  const { topic, difficulty } = useFilterStore();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  const queryParams = new URLSearchParams();
  if (topic.length > 0) queryParams.set("topic", topic.join(","));
  if (difficulty) queryParams.set("difficulty", difficulty);
  if (debouncedSearch) queryParams.set("search", debouncedSearch);

  const { questions, isLoading } = useQuestions(queryParams.toString());

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Question Bank</h1>
        <p className="text-slate-500 mt-2">Practice real interview questions asked by top companies.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        <div className="w-full md:w-64 flex-shrink-0">
          <FilterPanel type="questions" />
        </div>

        <div className="flex-1 space-y-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <Input 
              placeholder="Search questions..." 
              className="pl-10 h-12 text-base rounded-xl"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex flex-col gap-4 bg-white p-6 rounded-xl border">
                  <div className="flex gap-2">
                    <Skeleton className="h-6 w-16" />
                    <Skeleton className="h-6 w-16" />
                  </div>
                  <Skeleton className="h-16 w-full" />
                </div>
              ))}
            </div>
          ) : questions?.length > 0 ? (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {questions.map((q: any) => (
                <QuestionCard key={q._id} question={q} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-white rounded-xl border border-slate-200">
              <h3 className="text-lg font-medium text-slate-900">No questions found</h3>
              <p className="text-slate-500 mt-1">Try adjusting your filters or search query.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

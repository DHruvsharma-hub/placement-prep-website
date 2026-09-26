"use client";

import { useQuestions, useCompanies } from "@/lib/hooks";
import { QuestionCard } from "@/components/question/QuestionCard";
import { FilterPanel } from "@/components/ui/FilterPanel";
import { Skeleton } from "@/components/ui/Skeleton";
import { useFilterStore } from "@/store/filterStore";
import { useEffect, useState } from "react";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Search, Sparkles, X, Brain, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api";
import toast from "react-hot-toast";

export default function QuestionsPage() {
  const { topic, difficulty } = useFilterStore();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const { companies } = useCompanies();

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [qText, setQText] = useState("");
  const [qTopic, setQTopic] = useState("dsa");
  const [qCompanyId, setQCompanyId] = useState("");
  
  // ML States
  const [predictedDiff, setPredictedDiff] = useState("");
  const [predConfidence, setPredConfidence] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  const queryParams = new URLSearchParams();
  if (topic.length > 0) queryParams.set("topic", topic.join(","));
  if (difficulty) queryParams.set("difficulty", difficulty);
  if (debouncedSearch) queryParams.set("search", debouncedSearch);

  const { questions, isLoading, mutate } = useQuestions(queryParams.toString());

  const handleAnalyzeDifficulty = async () => {
    if (!qText.trim()) {
      toast.error("Please enter question text to analyze");
      return;
    }

    setIsAnalyzing(true);
    try {
      const res = await api.post("/ai/question-difficulty", { text: qText.trim() });
      const { difficulty: diff, confidence } = res.data.data;
      setPredictedDiff(diff);
      setPredConfidence(confidence);
      toast.success("Difficulty analysis completed!");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to analyze question difficulty");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qText.trim()) {
      toast.error("Question text is required");
      return;
    }
    if (!predictedDiff) {
      toast.error("Please analyze the difficulty using AI first");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        text: qText.trim(),
        topic: qTopic,
        difficulty: predictedDiff,
        companies: qCompanyId ? [qCompanyId] : []
      };

      await api.post("/questions", payload);
      toast.success("Question contributed successfully!");
      setQText("");
      setPredictedDiff("");
      setPredConfidence(0);
      setIsModalOpen(false);
      mutate(); // Refresh questions list
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Only Seniors and Admins can contribute questions.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Question Bank</h1>
          <p className="text-slate-500 mt-2">Practice real interview questions asked by top companies.</p>
        </div>
        <Button 
          onClick={() => setIsModalOpen(true)} 
          className="bg-[#C05800] hover:bg-[#713600] text-white rounded-xl flex items-center gap-2"
        >
          <Brain className="h-4 w-4" /> Analyze & Contribute
        </Button>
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

      {/* Contribute Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl border w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center px-6 py-4 border-b">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Brain className="h-5 w-5 text-[#C05800]" /> AI Difficulty Sandbox
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddQuestion} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Question Text</label>
                <Textarea 
                  value={qText} 
                  onChange={(e) => setQText(e.target.value)} 
                  placeholder="Paste or type the interview question here..." 
                  className="min-h-[120px]" 
                  required 
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Topic</label>
                  <Select value={qTopic} onChange={(e) => setQTopic(e.target.value)}>
                    <option value="dsa">Data Structures & Algos</option>
                    <option value="os">Operating Systems</option>
                    <option value="dbms">DBMS / SQL</option>
                    <option value="cn">Computer Networks</option>
                    <option value="oops">OOPs Concepts</option>
                    <option value="system_design">System Design</option>
                    <option value="hr">HR / Behavioral</option>
                    <option value="aptitude">Quantitative Aptitude</option>
                    <option value="other">Other</option>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Company Tag (Optional)</label>
                  <Select value={qCompanyId} onChange={(e) => setQCompanyId(e.target.value)}>
                    <option value="">Select Company</option>
                    {companies?.map((c: any) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </Select>
                </div>
              </div>

              {/* Predict Section */}
              <div className="pt-2">
                <Button 
                  type="button" 
                  onClick={handleAnalyzeDifficulty} 
                  className="w-full gap-2 border border-[#C05800]/30 text-[#C05800] bg-[#FDFBD4] hover:bg-[#faeeb1] font-semibold"
                  disabled={isAnalyzing}
                >
                  <Sparkles className="h-4 w-4" />
                  {isAnalyzing ? "AI is Analyzing..." : "Run AI Difficulty Prediction"}
                </Button>
              </div>

              {/* ML Result display */}
              {predictedDiff && (
                <div className="p-4 bg-slate-50 border rounded-xl flex items-center justify-between animate-in slide-in-from-top-2 duration-200">
                  <div>
                    <span className="text-xs text-slate-500 uppercase tracking-wider block">Predicted Difficulty</span>
                    <span className="font-extrabold capitalize text-slate-800 text-base">{predictedDiff}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-500 uppercase tracking-wider block">AI Confidence</span>
                    <span className="font-bold text-slate-800 text-sm">{predConfidence}%</span>
                  </div>
                </div>
              )}

              {/* Submit Question */}
              <div className="border-t pt-4 flex gap-3 justify-end">
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="bg-[#C05800] hover:bg-[#713600] text-white flex items-center gap-1.5"
                  disabled={isSubmitting || !predictedDiff}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isSubmitting ? "Contributing..." : "Contribute Question"}
                </Button>
              </div>
              <p className="text-[10px] text-slate-400 text-center">
                Note: Question submissions require Senior or Admin permissions. Students can use the difficulty sandbox freely.
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


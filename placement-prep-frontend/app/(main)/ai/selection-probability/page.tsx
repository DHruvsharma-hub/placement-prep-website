"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useCompanies } from "@/lib/hooks";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";
import { TrendingUp, Sparkles, AlertCircle, RefreshCw, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";

const FACTOR_NAME_MAP: Record<string, string> = {
  resume_match_score: "Resume Skill Match Score",
  prep_weeks: "Preparation Time (Weeks)",
  num_topics_covered: "Topics Studied",
  difficulty_rating: "Company Difficulty Level",
  role_type: "Job Role Class",
  company_industry: "Company Industry Type"
};

export default function SelectionProbabilityPage() {
  const { companies, isLoading: companiesLoading } = useCompanies();
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  // Form State
  const [companyId, setCompanyId] = useState("");
  const [role, setRole] = useState("SDE");
  const [prepWeeks, setPrepWeeks] = useState(4);
  const [numTopicsCovered, setNumTopicsCovered] = useState(3);
  const [resumeMatchScore, setResumeMatchScore] = useState(70);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) {
      toast.error("Please select a company");
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        companyId,
        role,
        prepWeeks,
        numTopicsCovered,
        resumeMatchScore
      };
      
      const res = await api.post("/ai/selection-probability", payload);
      setResult(res.data.data);
      toast.success("Selection probability computed!");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to calculate probability");
    } finally {
      setIsLoading(false);
    }
  };

  const getGaugeColor = (prob: number) => {
    if (prob >= 75) return "text-emerald-600 bg-emerald-50 border-emerald-200";
    if (prob >= 50) return "text-amber-600 bg-amber-50 border-amber-200";
    return "text-red-600 bg-red-50 border-red-200";
  };

  const getProgressBarColor = (prob: number) => {
    if (prob >= 75) return "bg-emerald-500";
    if (prob >= 50) return "bg-amber-500";
    return "bg-red-500";
  };

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8 max-w-5xl">
      <div className="mb-8 flex items-center gap-3">
        <div className="bg-[#FDFBD4] p-2 rounded-lg text-[#C05800]">
          <TrendingUp className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Placement Odds Calculator</h1>
          <p className="text-slate-500 mt-1">Estimate your probability of selection using machine learning model analysis.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column: Form */}
        <div className="lg:col-span-5">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm sticky top-20">
            <h2 className="text-lg font-semibold mb-4">Your Profile Details</h2>
            
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Target Company</label>
                <Select value={companyId} onChange={(e) => setCompanyId(e.target.value)} required disabled={companiesLoading}>
                  <option value="">Select a company</option>
                  {companies?.map((c: any) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Target Role</label>
                <Input value={role} onChange={(e) => setRole(e.target.value)} required placeholder="e.g. SDE, Data Analyst" />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm font-medium text-slate-700">Preparation Time: <span className="font-semibold text-[#C05800]">{prepWeeks} Weeks</span></label>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="24" 
                  value={prepWeeks} 
                  onChange={(e) => setPrepWeeks(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-[#C05800]"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm font-medium text-slate-700">Study Coverage: <span className="font-semibold text-[#C05800]">{numTopicsCovered} / 8 Subjects</span></label>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="8" 
                  value={numTopicsCovered} 
                  onChange={(e) => setNumTopicsCovered(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-[#C05800]"
                />
                <span className="text-[10px] text-slate-400 block mt-1">(DSA, OS, DBMS, CN, OOPS, System Design, HR, Aptitude)</span>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm font-medium text-slate-700">Resume Match Score: <span className="font-semibold text-[#C05800]">{resumeMatchScore}%</span></label>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={resumeMatchScore} 
                  onChange={(e) => setResumeMatchScore(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-[#C05800]"
                />
                <span className="text-[10px] text-slate-400 block mt-1">Hint: Calculate this score using the Resume Skill Matcher first.</span>
              </div>

              <Button type="submit" className="w-full gap-2 mt-4 bg-[#C05800] hover:bg-[#713600] text-white" disabled={isLoading}>
                {isLoading ? "Running Simulation..." : (
                  <>
                    <TrendingUp className="h-4 w-4" />
                    Calculate Odds
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>

        {/* Right column: Results */}
        <div className="lg:col-span-7">
          {result ? (
            <div className="space-y-6">
              {/* Gauge Probability */}
              <Card className="border border-slate-200 shadow-sm bg-white overflow-hidden">
                <CardContent className="p-6 text-center">
                  <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-3">Predicted Selection Probability</h3>
                  
                  <div className="flex flex-col items-center justify-center py-4">
                    <div className={`text-5xl font-extrabold px-8 py-6 rounded-2xl border ${getGaugeColor(result.probability)} shadow-inner mb-4 transition-all duration-300`}>
                      {result.probability}%
                    </div>
                    
                    <p className="text-sm text-slate-600 max-w-md mt-2">
                      {result.probability >= 75 ? (
                        <span className="flex items-center justify-center gap-1.5 text-emerald-600 font-semibold">
                          <CheckCircle2 className="h-4 w-4" /> Highly Competitive Profile! Keep practicing mock interviews.
                        </span>
                      ) : result.probability >= 50 ? (
                        <span className="flex items-center justify-center gap-1.5 text-amber-600 font-semibold">
                          <AlertCircle className="h-4 w-4" /> Moderate odds. Increase preparation time and resume keyword alignment.
                        </span>
                      ) : (
                        <span className="flex items-center justify-center gap-1.5 text-red-600 font-semibold">
                          <AlertCircle className="h-4 w-4" /> High Risk Profile. Focus heavily on expanding subject coverage and matching skill tags.
                        </span>
                      )}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Contributing Factors */}
              <Card className="border border-slate-200 shadow-sm bg-white">
                <CardContent className="p-6">
                  <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-[#C05800]" /> Model Contributing Factors
                  </h3>
                  
                  <p className="text-xs text-slate-500 mb-4">
                    These values indicate which inputs influenced the model's decision outcome the most:
                  </p>

                  <div className="space-y-4">
                    {(result.contributingFactors || result.contributing_factors)?.map((factorObj: any) => {
                      const label = FACTOR_NAME_MAP[factorObj.factor] || factorObj.factor;
                      return (
                        <div key={factorObj.factor} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-700">
                            <span>{label}</span>
                            <span>{factorObj.importance}% Weight</span>
                          </div>
                          <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                            <div 
                              className={`h-full ${getProgressBarColor(result.probability)} rounded-full`}
                              style={{ width: `${factorObj.importance}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  <div className="text-[10px] text-slate-400 mt-5 border-t pt-3 flex justify-between">
                    <span>Inference Model: {result.modelUsed || result.model_used}</span>
                    <span>Service: Flask Microservice sidecar</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl text-slate-500 p-8 text-center">
              <TrendingUp className="h-12 w-12 text-slate-300 mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-1">Awaiting Calculation</h3>
              <p className="max-w-sm">Select your targeted placement company and adjust the parameters to run the selection probability simulation.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

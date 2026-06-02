"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { api } from "@/lib/api";
import { useCompanies } from "@/lib/hooks";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Input";
import { SkillMatchResult } from "@/components/ai/SkillMatchResult";
import { FileSearch, UploadCloud, FileType } from "lucide-react";
import toast from "react-hot-toast";

export default function ResumeMatcherPage() {
  const { companies, isLoading: companiesLoading } = useCompanies();
  const [isLoading, setIsLoading] = useState(false);
  const [matchData, setMatchData] = useState<any>(null);
  const [fileName, setFileName] = useState("");

  const { register, handleSubmit } = useForm({
    defaultValues: {
      companyId: "",
      role: "",
    }
  });

  const onSubmit = async (data: any, e: any) => {
    e.preventDefault();
    const fileInput = e.target.elements.resume;
    const file = fileInput.files[0];
    
    if (!file) {
      toast.error("Please select a resume PDF");
      return;
    }

    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append("resume", file);
      formData.append("companyId", data.companyId);
      formData.append("role", data.role);
      formData.append("skills", "Python, SQL, React, Node.js"); // Mock if backend expects skills in string format

      const res = await api.post("/ai/resume-match", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      
      setMatchData(res.data.data);
      toast.success("Resume analyzed successfully!");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to analyze resume");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8 max-w-5xl">
      <div className="mb-8 flex items-center gap-3">
        <div className="bg-[#FDFBD4] p-2 rounded-lg text-[#C05800]">
          <FileSearch className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Resume Skill Matcher</h1>
          <p className="text-slate-500 mt-1">Upload your resume and check how well it matches the target role.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Target Details</h2>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Company</label>
                <Select {...register("companyId")} required disabled={companiesLoading}>
                  <option value="">Select a company</option>
                  {companies?.map((c: any) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Target Role</label>
                <Input {...register("role")} required placeholder="e.g. SDE, Data Scientist" />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Upload Resume (PDF)</label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-300 border-dashed rounded-lg hover:border-[#C05800]/50 transition-colors bg-slate-50 relative group">
                  <div className="space-y-1 text-center">
                    <UploadCloud className="mx-auto h-12 w-12 text-slate-400 group-hover:text-[#C05800]" />
                    <div className="flex text-sm text-slate-600 justify-center">
                      <label className="relative cursor-pointer rounded-md font-medium text-[#C05800] hover:text-[#713600] focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-[#C05800]">
                        <span>Upload a file</span>
                        <input 
                          id="resume" 
                          name="resume" 
                          type="file" 
                          className="sr-only" 
                          accept=".pdf"
                          onChange={(e) => setFileName(e.target.files?.[0]?.name || "")}
                        />
                      </label>
                    </div>
                    <p className="text-xs text-slate-500">PDF up to 5MB</p>
                    {fileName && (
                      <div className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-[#713600] bg-[#FDFBD4] p-2 rounded">
                        <FileType className="h-4 w-4" /> {fileName}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <Button type="submit" className="w-full gap-2 mt-4" disabled={isLoading}>
                {isLoading ? "Analyzing..." : "Analyze Resume"}
              </Button>
            </form>
          </div>
        </div>

        <div>
          {matchData ? (
            <SkillMatchResult match={matchData} />
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl text-slate-500 p-8 text-center">
              <FileSearch className="h-12 w-12 text-slate-300 mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-1">Awaiting Upload</h3>
              <p className="max-w-sm">Provide your target company, role, and resume to see how well your skills match their expectations.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

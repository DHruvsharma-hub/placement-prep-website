"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { api } from "@/lib/api";
import { useCompanies } from "@/lib/hooks";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Input";
import { RoadmapTimeline } from "@/components/ai/RoadmapTimeline";
import { Compass, Sparkles } from "lucide-react";
import toast from "react-hot-toast";

const roadmapSchema = z.object({
  companyId: z.string().min(1, "Please select a company"),
  role: z.string().min(2, "Role is required"),
  prepWeeks: z.number().min(1).max(12),
  skills: z.string().optional(),
});

type RoadmapForm = z.infer<typeof roadmapSchema>;

export default function RoadmapGeneratorPage() {
  const { companies, isLoading: companiesLoading } = useCompanies();
  const [isLoading, setIsLoading] = useState(false);
  const [roadmapData, setRoadmapData] = useState<any>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RoadmapForm>({
    resolver: zodResolver(roadmapSchema),
    defaultValues: {
      prepWeeks: 4,
    }
  });

  const onSubmit = async (data: RoadmapForm) => {
    setIsLoading(true);
    try {
      const payload = {
        ...data,
        skills: data.skills ? data.skills.split(",").map(s => s.trim()) : [],
      };
      const res = await api.post("/ai/roadmap", payload);
      
      const backendRoadmap = res.data.data.roadmap;
      
      if (backendRoadmap.mlPrediction?.roadmap) {
        setRoadmapData(backendRoadmap.mlPrediction.roadmap);
      } else {
        const timeline = backendRoadmap.topicsToFocus?.map((t: any, i: number) => ({
          day: i + 1,
          topic: t.topic,
          priority: i < 2 ? 'High' : 'Normal',
          estimatedHours: 3,
          subtopics: ["Basics", "Advanced patterns"],
          sampleQuestions: backendRoadmap.mustDoQuestions?.filter((q:any) => q.topic === t.topic).slice(0, 2)
        })) || [];
        setRoadmapData({ timeline, summary: backendRoadmap.prepTips?.[0] || "Focus on core topics consistently." });
      }
      
      toast.success("Roadmap generated successfully!");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to generate roadmap");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8 max-w-5xl">
      <div className="mb-8 flex items-center gap-3">
        <div className="bg-[#FDFBD4] p-2 rounded-lg text-[#C05800]">
          <Compass className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">AI Preparation Roadmap</h1>
          <p className="text-slate-500 mt-1">Get a personalized day-by-day plan based on actual interview trends.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm sticky top-20">
            <h2 className="text-lg font-semibold mb-4">Target Details</h2>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Company</label>
                <Select {...register("companyId")} disabled={companiesLoading}>
                  <option value="">Select a company</option>
                  {companies?.map((c: any) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </Select>
                {errors.companyId && <p className="mt-1 text-sm text-red-600">{errors.companyId.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Target Role</label>
                <Input {...register("role")} placeholder="e.g. SDE, Data Scientist" />
                {errors.role && <p className="mt-1 text-sm text-red-600">{errors.role.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Preparation Time (Weeks)</label>
                <Input {...register("prepWeeks", { valueAsNumber: true })} type="number" min="1" max="12" />
                {errors.prepWeeks && <p className="mt-1 text-sm text-red-600">{errors.prepWeeks.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Current Skills (Optional)</label>
                <Textarea {...register("skills")} placeholder="React, Node.js, Python..." className="min-h-[80px]" />
                <p className="text-xs text-slate-500 mt-1">Comma-separated</p>
              </div>

              <Button type="submit" className="w-full gap-2" disabled={isLoading}>
                {isLoading ? "Analyzing Data..." : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Plan
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2">
          {roadmapData ? (
            <div className="space-y-6">
              {roadmapData.summary && (
                <div className="bg-[#FDFBD4] border border-[#C05800]/20 rounded-xl p-5 text-[#38240D]">
                  <h3 className="font-semibold flex items-center gap-2 mb-2">
                    <Sparkles className="h-4 w-4" /> Strategy Overview
                  </h3>
                  <p className="text-sm leading-relaxed">{roadmapData.summary}</p>
                </div>
              )}
              
              <h2 className="text-xl font-bold text-slate-900 mb-4">Your Custom Timeline</h2>
              <RoadmapTimeline roadmap={roadmapData.timeline} />
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl text-slate-500 p-8 text-center">
              <Compass className="h-12 w-12 text-slate-300 mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-1">Ready to create your plan?</h3>
              <p className="max-w-sm">Fill out your target company and role to generate an AI-powered roadmap based on what actual seniors were asked.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

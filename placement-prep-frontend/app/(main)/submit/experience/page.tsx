"use client";

import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { api } from "@/lib/api";
import { useCompanies } from "@/lib/hooks";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Input";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Send } from "lucide-react";

export default function SubmitExperiencePage() {
  const router = useRouter();
  const { companies, isLoading: companiesLoading } = useCompanies();
  const [isLoading, setIsLoading] = useState(false);

  const { register, control, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      companyId: "",
      role: "",
      roleType: "fulltime",
      year: new Date().getFullYear().toString(),
      outcome: "selected",
      ctc: "",
      stipend: "",
      tips: "",
      rounds: [
        { roundType: "online_assessment", description: "", questions: [""] }
      ]
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "rounds"
  });

  const onSubmit = async (data: any) => {
    setIsLoading(true);
    try {
      // Filter out empty questions and map fields to match backend schema
      const cleanedData = {
        role: data.role,
        roleType: data.roleType,
        year: parseInt(data.year, 10),
        outcome: data.outcome,
        ctc: data.ctc,
        stipend: data.stipend,
        overallPreparation: data.tips,
        company: data.companyId,
        rounds: data.rounds.map((round: any, index: number) => {
          // The Textarea binds to questions[0] as a multiline string, so we split it here
          const questionsString = round.questions?.[0] || "";
          const parsedQuestions = questionsString
            .split("\n")
            .filter((q: string) => q.trim() !== "");

          return {
            roundNumber: index + 1,
            roundType: round.roundType,
            description: round.description,
            questionsAsked: parsedQuestions
          };
        })
      };

      const res = await api.post("/experiences", cleanedData);
      toast.success("Experience submitted successfully! Thank you for sharing.");
      router.push(`/experiences/${res.data.data.experience._id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to submit experience");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Share Your Interview Experience</h1>
        <p className="text-slate-500 mt-2">Help your juniors by documenting the rounds, questions, and tips.</p>
      </div>

      <div className="bg-white rounded-2xl border shadow-sm p-6 md:p-8">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Company</label>
              <Select {...register("companyId")} required disabled={companiesLoading}>
                <option value="">Select Company</option>
                {companies?.map((c: any) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Role / Profile</label>
              <Input {...register("role")} required placeholder="e.g. SDE, Data Analyst" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Role Type</label>
              <Select {...register("roleType")} required>
                <option value="fulltime">Full-Time</option>
                <option value="intern">Internship</option>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Interview Year</label>
              <Select {...register("year")} required>
                {Array.from({ length: 6 }, (_, i) => {
                  const y = new Date().getFullYear() - i;
                  return (
                    <option key={y} value={y}>{y}</option>
                  );
                })}
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Outcome</label>
              <Select {...register("outcome")} required>
                <option value="selected">Selected / Offered</option>
                <option value="rejected">Rejected</option>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">CTC (LPA)</label>
                <Input {...register("ctc")} placeholder="e.g. 15" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Stipend (Monthly)</label>
                <Input {...register("stipend")} placeholder="e.g. 50k" />
              </div>
            </div>
          </div>

          <hr />

          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-900">Interview Rounds</h2>
              <Button type="button" variant="outline" size="sm" onClick={() => append({ roundType: "technical", description: "", questions: [""] })} className="gap-2">
                <Plus className="h-4 w-4" /> Add Round
              </Button>
            </div>

            <div className="space-y-6">
              {fields.map((field, index) => (
                <div key={field.id} className="p-5 border rounded-xl bg-slate-50 relative">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="font-semibold text-slate-800">Round {index + 1}</h3>
                    {index > 0 && (
                      <button type="button" onClick={() => remove(index)} className="text-red-500 hover:bg-red-50 p-1 rounded-md transition-colors">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Round Type</label>
                      <Select {...register(`rounds.${index}.roundType`)} required>
                        <option value="online_assessment">Online Assessment</option>
                        <option value="technical">Technical Round</option>
                        <option value="hr">HR Round</option>
                        <option value="managerial">Managerial Round</option>
                        <option value="group_discussion">Group Discussion</option>
                      </Select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Description & Experience</label>
                      <Textarea {...register(`rounds.${index}.description`)} required rows={3} placeholder="How was the interviewer? What was the focus?" />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Questions Asked (One per line)</label>
                      <Textarea 
                        placeholder="1. Write a program to reverse a linked list...&#10;2. Difference between TCP and UDP..." 
                        rows={4}
                        {...register(`rounds.${index}.questions.0`)} 
                      />
                      <p className="text-xs text-slate-500 mt-1">Press enter to separate multiple questions. These will be added to the common Question Bank!</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <hr />

          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-4">General Tips & Advice</h2>
            <Textarea {...register("tips")} rows={4} placeholder="Any advice for your juniors preparing for this company?" />
          </div>

          <div className="flex justify-end pt-4">
            <Button type="submit" size="lg" disabled={isLoading || companiesLoading} className="w-full sm:w-auto gap-2">
              <Send className="h-4 w-4" />
              {isLoading ? "Submitting..." : "Submit Experience"}
            </Button>
          </div>

        </form>
      </div>
    </div>
  );
}

"use client";

import React from "react";
import { useCompany } from "@/lib/hooks";
import { ExperienceCard } from "@/components/experience/ExperienceCard";
import { QuestionCard } from "@/components/question/QuestionCard";
import { AIInsightsCard } from "@/components/ai/AIInsightsCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { Building2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { useAuthStore } from "@/store/authStore";

export default function CompanyDetailPage({ params }: { params: Promise<{ slug: string }> | { slug: string } }) {
  const resolvedParams = params instanceof Promise ? React.use(params) : params;
  const slug = resolvedParams?.slug;
  const { company, experiences, questions, isLoading: companyLoading } = useCompany(slug || "");
  const { user } = useAuthStore();

  const insights = {
    topicDistribution: { "DSA": 55, "OS": 15, "System Design": 20, "HR": 10 },
    topQuestions: questions?.slice(0, 3) || []
  };

  if (companyLoading) return (
    <div className="container mx-auto px-4 py-8">
      <Skeleton className="h-32 w-full rounded-xl mb-8" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    </div>
  );

  if (!company) return (
    <div className="container mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Company not found</h1>
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8 max-w-6xl">
      <div className="bg-white rounded-2xl border shadow-sm p-6 md:p-8 mb-8 flex flex-col md:flex-row gap-6 items-start md:items-center">
        <div className="h-24 w-24 rounded-xl bg-slate-100 border flex items-center justify-center overflow-hidden flex-shrink-0">
          {company.logo ? (
            <img src={company.logo} alt={company.name} className="h-full w-full object-cover" />
          ) : (
            <Building2 className="h-10 w-10 text-slate-400" />
          )}
        </div>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-slate-900">{company.name}</h1>
          <div className="flex flex-wrap gap-4 mt-2 text-sm text-slate-600">
            <span className="flex items-center gap-1"><Building2 className="h-4 w-4" /> {company.industry}</span>
          </div>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <Link href={`/questions?company=${company._id}`} className="flex-1 md:flex-none">
            <Button variant="outline" className="w-full">Question Bank</Button>
          </Link>
          {user && (user.role === 'senior' || user.role === 'admin') && (
            <Link href={`/submit/experience?company=${company._id}`} className="flex-1 md:flex-none">
              <Button className="w-full">Share Experience</Button>
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-10">
          <section>
            <div className="flex justify-between items-end mb-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Recent Experiences</h2>
                <p className="text-sm text-slate-500">Read what candidates went through.</p>
              </div>
              <Link href={`/experiences?company=${company._id}`}>
                <Button variant="ghost" size="sm" className="hidden sm:flex">View all {company.experienceCount}</Button>
              </Link>
            </div>
            
            <div className="space-y-4">
              {companyLoading ? (
                Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-xl" />)
              ) : experiences?.length > 0 ? (
                experiences.map((exp: any) => (
                  <ExperienceCard key={exp._id} experience={exp} />
                ))
              ) : (
                <div className="p-8 text-center border rounded-xl bg-slate-50 text-slate-500">
                  No experiences shared yet.
                </div>
              )}
            </div>
            <Link href={`/experiences?company=${company._id}`} className="sm:hidden block mt-4">
              <Button variant="outline" className="w-full">View all {company.experienceCount} experiences</Button>
            </Link>
          </section>

          <section>
            <div className="flex justify-between items-end mb-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Frequently Asked</h2>
                <p className="text-sm text-slate-500">Top questions from the question bank.</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {companyLoading ? (
                Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-xl" />)
              ) : questions?.length > 0 ? (
                questions.map((q: any) => (
                  <QuestionCard key={q._id} question={q} />
                ))
              ) : (
                <div className="col-span-2 p-8 text-center border rounded-xl bg-slate-50 text-slate-500">
                  No questions logged yet.
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="lg:col-span-1 space-y-6">
          <AIInsightsCard insights={insights} />
          
          <div className="bg-white border rounded-xl p-6 shadow-sm">
            <h3 className="font-semibold text-lg mb-4">Roles Offered</h3>
            <div className="flex flex-wrap gap-2">
              {company.rolesOffered?.length > 0 ? (
                company.rolesOffered.map((role: string, i: number) => (
                  <span key={i} className="px-3 py-1 bg-slate-100 text-slate-700 rounded-md text-sm">
                    {role}
                  </span>
                ))
              ) : (
                <span className="text-sm text-slate-500">Not specified</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { api } from "@/lib/api";
import useSWR from "swr";
import { RoundAccordion } from "@/components/experience/RoundAccordion";
import { Skeleton } from "@/components/ui/Skeleton";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { Building2, Calendar, FileText, Sparkles, ThumbsUp, MessageSquare } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";

const fetcher = (url: string) => api.get(url).then(res => res.data.data.experience);

import React from "react";

export default function ExperienceDetailPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const resolvedParams = params instanceof Promise ? React.use(params) : params;
  const id = resolvedParams?.id;
  const { data: experience, isLoading, mutate } = useSWR(id ? `/experiences/${id}` : null, fetcher);

  const { user } = useAuthStore();
  const router = useRouter();

  const handleStartChat = () => {
    if (!experience?.author?._id) return;
    router.push(`/chat?userId=${experience.author._id}`);
  };

  const handleUpvote = async () => {
    try {
      await api.put(`/experiences/${id}/upvote`);
      mutate();
    } catch (error) {
      toast.error("Please login to upvote");
    }
  };

  if (isLoading) return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Skeleton className="h-40 w-full rounded-xl mb-8" />
      <Skeleton className="h-64 w-full rounded-xl mb-4" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );

  if (!experience) return <div className="text-center py-20">Experience not found</div>;

  const isSelected = experience.outcome === "selected";
  const outcomeVariant = isSelected ? "success" : experience.outcome === "rejected" ? "danger" : "warning";

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8 max-w-4xl">
      <div className="bg-white rounded-2xl border shadow-sm p-6 md:p-8 mb-8">
        <div className="flex flex-col md:flex-row justify-between gap-6 mb-6">
          <div>
            <div className="flex gap-2 mb-3">
              <Badge variant={outcomeVariant} className="capitalize px-3 py-1 text-sm">{experience.outcome}</Badge>
              <Badge variant="outline" className="px-3 py-1 text-sm">{experience.roleType}</Badge>
            </div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">{experience.role} Interview Experience</h1>
            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <Link href={`/companies/${experience.company?.slug || experience.company?._id}`} className="flex items-center gap-1 hover:text-[#C05800] transition-colors">
                <Building2 className="h-4 w-4" />
                <span className="font-medium">{experience.company?.name}</span>
              </Link>
              <span className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                {experience.year}
              </span>
              {experience.ctc && (
                <span className="bg-green-50 text-green-700 px-2 py-0.5 rounded font-medium border border-green-200">
                  {experience.ctc}
                </span>
              )}
            </div>
          </div>
          
          <div className="flex flex-col items-start md:items-end gap-3">
            <Button variant="outline" onClick={handleUpvote} className="gap-2">
              <ThumbsUp className="h-4 w-4 text-[#C05800]" />
              Upvote ({experience.upvoteCount || 0})
            </Button>
            {user && user._id !== experience.author?._id && (
              <Button onClick={handleStartChat} className="gap-2 w-full md:w-auto bg-[#C05800] hover:bg-[#713600]">
                <MessageSquare className="h-4 w-4" />
                Message Senior
              </Button>
            )}
          </div>
        </div>

        <div className="border-t pt-6 mt-2 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar name={experience.author?.name || "Anonymous"} />
            <div>
              <p className="font-medium text-slate-900 text-sm">{experience.author?.name || "Anonymous Senior"}</p>
              <p className="text-xs text-slate-500">{experience.author?.college || "Verified Student"}</p>
            </div>
          </div>
          <div className="text-xs text-slate-400">
            {experience.views || 0} views
          </div>
        </div>
      </div>

      {experience.summary && (
        <div className="bg-[#FDFBD4] border border-[#C05800]/20 rounded-xl p-6 mb-8 text-[#38240D] relative overflow-hidden">
          <div className="absolute -right-4 -top-4 opacity-5">
            <Sparkles className="h-32 w-32" />
          </div>
          <h3 className="font-semibold flex items-center gap-2 mb-2">
            <Sparkles className="h-5 w-5 text-[#C05800]" /> AI Executive Summary
          </h3>
          <p className="text-sm leading-relaxed relative z-10">{experience.summary}</p>
        </div>
      )}

      <div className="mb-10">
        <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
          Interview Rounds
          <Badge variant="secondary" className="font-normal text-sm">{experience.rounds?.length || 0}</Badge>
        </h2>
        
        {experience.rounds?.map((round: any, index: number) => (
          <RoundAccordion key={index} round={round} index={index} />
        ))}
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-6 md:p-8 space-y-8">
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-3 flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#C05800]" /> Overall Preparation
          </h2>
          <p className="text-slate-700 text-sm whitespace-pre-wrap leading-relaxed">
            {experience.overallPreparation || "No specific details provided."}
          </p>
        </div>

        {experience.resourcesUsed && experience.resourcesUsed.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-2 uppercase tracking-wider">Resources Used</h3>
            <div className="flex flex-wrap gap-2">
              {experience.resourcesUsed.map((res: string, i: number) => (
                <Badge key={i} variant="secondary">{res}</Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

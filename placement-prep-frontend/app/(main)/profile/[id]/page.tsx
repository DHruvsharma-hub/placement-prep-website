"use client";

import { useAuthStore } from "@/store/authStore";
import { Skeleton } from "@/components/ui/Skeleton";
import { CredibilityBadge } from "@/components/ui/CredibilityBadge";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { MapPin, Briefcase, Calendar, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { ExperienceCard } from "@/components/experience/ExperienceCard";

import React from "react";

export default function ProfilePage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const resolvedParams = params instanceof Promise ? React.use(params) : params;
  const id = resolvedParams?.id;
  const { user } = useAuthStore();
  const [profile, setProfile] = useState<any>(null);
  const [experiences, setExperiences] = useState<any>([]);
  const [isLoading, setIsLoading] = useState(true);

  const isOwnProfile = user?._id === id;

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setIsLoading(true);
        if (isOwnProfile) {
          setProfile(user);
        } else {
          // If viewing another user, we would fetch from an endpoint. 
          // Assuming backend has this, or fallback.
          setProfile({ name: "User", role: "student" });
        }

        const expRes = await api.get(`/experiences?author=${id}`);
        setExperiences(expRes.data?.data?.experiences || []);
      } catch (err) {
        console.error("Failed to fetch profile", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [id, user, isOwnProfile]);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!profile) {
    return <div className="text-center py-20 text-slate-500">Profile not found</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8 max-w-4xl">
      <div className="bg-white rounded-2xl border shadow-sm p-6 md:p-8 mb-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-r from-[#C05800] to-[#713600] z-0"></div>
        
        <div className="relative z-10 pt-16 sm:pt-12 flex flex-col sm:flex-row items-center sm:items-end gap-6 text-center sm:text-left">
          <div className="h-32 w-32 rounded-full border-4 border-white bg-white shadow-md overflow-hidden flex-shrink-0 flex items-center justify-center">
            <span className="text-4xl font-bold text-[#713600]">{profile.name?.substring(0, 2).toUpperCase()}</span>
          </div>
          
          <div className="flex-1 pb-2">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold text-slate-900">{profile.name}</h1>
              <div className="flex justify-center gap-2">
                <Badge variant={profile.role === 'senior' ? 'success' : 'secondary'} className="uppercase">
                  {profile.role}
                </Badge>
                {profile.isEmailVerified && (
                  <Badge variant="success" className="bg-green-100 text-green-700 hover:bg-green-100 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Verified
                  </Badge>
                )}
              </div>
            </div>
            
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-sm text-slate-600">
              {profile.college && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" /> {profile.college}
                </span>
              )}
              {profile.graduationYear && (
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" /> Class of {profile.graduationYear}
                </span>
              )}
              {profile.placedAt && (
                <span className="flex items-center gap-1 font-medium text-[#713600]">
                  <Briefcase className="h-4 w-4" /> Placed at {profile.placedAt}
                </span>
              )}
            </div>
          </div>

          <div className="pb-2">
            <CredibilityBadge score={profile.credibilityScore || 0} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1 space-y-6">
          <div className="bg-white rounded-xl border shadow-sm p-6">
            <h3 className="font-bold text-lg mb-4 text-slate-900">About</h3>
            <p className="text-slate-600 text-sm">
              {profile.bio || "This user hasn't added a bio yet."}
            </p>
            
            <div className="mt-6 pt-6 border-t space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Contributions</span>
                <span className="font-semibold">{profile.contributionCount || 0}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Experiences</span>
                <span className="font-semibold">{experiences.length}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-2">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Interview Experiences</h2>
          
          <div className="space-y-4">
            {experiences.length > 0 ? (
              experiences.map((exp: any) => (
                <ExperienceCard key={exp._id} experience={exp} />
              ))
            ) : (
              <div className="bg-white rounded-xl border p-8 text-center text-slate-500">
                {isOwnProfile 
                  ? "You haven't shared any interview experiences yet." 
                  : "This user hasn't shared any interview experiences yet."}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

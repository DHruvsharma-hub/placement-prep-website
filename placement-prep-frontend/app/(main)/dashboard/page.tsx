"use client";

import { useAuthStore } from "@/store/authStore";
import { useExperiences, useCompanies } from "@/lib/hooks";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { CredibilityBadge } from "@/components/ui/CredibilityBadge";
import { ExperienceCard } from "@/components/experience/ExperienceCard";
import { Skeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input, Select } from "@/components/ui/Input";
import { Compass, BookOpen, Upload, ShieldCheck, Building2, Plus, ArrowRight, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import toast from "react-hot-toast";

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const [mounted, setMounted] = useState(false);
  const { experiences, isLoading: experiencesLoading } = useExperiences("limit=3");
  const { companies, isLoading: companiesLoading, mutate: mutateCompanies } = useCompanies();

  // TPO Add Company Form State
  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("product");
  const [difficulty, setDifficulty] = useState("medium");
  const [logo, setLogo] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !user) return null;

  const handleAddCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) {
      toast.error("Company name is required");
      return;
    }

    setIsSubmitting(true);
    try {
      const slug = companyName.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-");
      const payload = {
        name: companyName.trim(),
        slug,
        industry,
        difficulty,
        logo: logo.trim() || undefined,
        experienceCount: 0,
        questionCount: 0,
        rolesOffered: []
      };

      await api.post("/companies", payload);
      toast.success("Company added successfully!");
      setCompanyName("");
      setLogo("");
      mutateCompanies(); // Refresh the list of companies
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to add company");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Render TPO Dashboard
  if (user.role === 'tpo') {
    // Sort companies by creation date to show recently added first
    const recentCompanies = companies
      ? [...companies]
          .sort((a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
          .slice(0, 5)
      : [];

    return (
      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Welcome back, {user.name} 👋</h1>
          <p className="text-slate-500 mt-2">TPO Dashboard - Register and manage placement companies.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Add Company Section */}
          <div className="lg:col-span-7">
            <Card className="border-slate-200 shadow-sm bg-white">
              <CardHeader className="border-b pb-4">
                <CardTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Plus className="h-5 w-5 text-[#C05800]" /> Add New Company
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleAddCompany} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Company Name</label>
                    <Input 
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Google, Microsoft, TCS" 
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Industry Type</label>
                      <Select value={industry} onChange={(e) => setIndustry(e.target.value)}>
                        <option value="product">Product-based</option>
                        <option value="service">Service-based</option>
                        <option value="finance">Finance / Banking</option>
                        <option value="consulting">Consulting</option>
                        <option value="other">Other</option>
                      </Select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Interview Difficulty</label>
                      <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Logo URL (Optional)</label>
                    <Input 
                      value={logo}
                      onChange={(e) => setLogo(e.target.value)}
                      placeholder="https://example.com/logo.svg" 
                    />
                  </div>

                  <Button type="submit" className="w-full bg-[#C05800] hover:bg-[#713600] h-11 rounded-xl" disabled={isSubmitting}>
                    {isSubmitting ? "Adding Company..." : "Add Company"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Companies List Preview */}
          <div className="lg:col-span-5">
            <Card className="border-slate-200 shadow-sm bg-white h-full flex flex-col">
              <CardHeader className="border-b pb-4 flex flex-row items-center justify-between">
                <CardTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-[#C05800]" /> Recently Added
                </CardTitle>
                <Link href="/companies">
                  <Button variant="ghost" size="sm" className="text-[#C05800] hover:text-[#713600] flex items-center gap-1">
                    View all <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="pt-6 flex-grow flex flex-col justify-between">
                <div className="space-y-4">
                  {companiesLoading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-lg border border-slate-100">
                        <Skeleton className="h-10 w-10 rounded-lg flex-shrink-0" />
                        <div className="flex-grow">
                          <Skeleton className="h-4 w-1/2 mb-1" />
                          <Skeleton className="h-3 w-1/3" />
                        </div>
                      </div>
                    ))
                  ) : recentCompanies && recentCompanies.length > 0 ? (
                    recentCompanies.map((company: any) => (
                      <Link key={company._id} href={`/companies/${company.slug || company._id}`}>
                        <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-[#C05800]/30 hover:bg-slate-50 transition-all cursor-pointer group mb-2">
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className="h-10 w-10 rounded-lg bg-slate-100 border flex items-center justify-center overflow-hidden flex-shrink-0 group-hover:bg-[#FDFBD4] transition-colors">
                              {company.logo ? (
                                <img src={company.logo} alt={company.name} className="h-full w-full object-cover" />
                              ) : (
                                <Building2 className="h-5 w-5 text-slate-400 group-hover:text-[#C05800] transition-colors" />
                              )}
                            </div>
                            <div className="overflow-hidden">
                              <h4 className="font-semibold text-sm text-slate-800 group-hover:text-[#C05800] transition-colors truncate">{company.name}</h4>
                              <p className="text-xs text-slate-500 capitalize">{company.industry}</p>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0 pl-2">
                            <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 capitalize">
                              {company.difficulty}
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="text-center py-12 text-slate-500">
                      <Building2 className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                      <p className="text-sm">No companies registered yet.</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Render Student / Senior Dashboard (Original UI)
  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Welcome back, {user.name} 👋</h1>
        <p className="text-slate-500 mt-2">Here's what's happening in your placement community.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="bg-[#FDFBD4] border-[#C05800]/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-[#713600]">Your Credibility</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mt-2">
              <CredibilityBadge score={user.credibilityScore} />
            </div>
            {user.role === 'senior' && (
              <p className="mt-3 text-xs text-[#C05800]">
                Submit an experience to earn +10 pts!
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Link href="/ai/roadmap" className="flex items-center gap-2 text-sm text-[#C05800] hover:underline">
              <Compass className="h-4 w-4" /> Generate Prep Roadmap
            </Link>
            <Link href="/ai/resume-matcher" className="flex items-center gap-2 text-sm text-[#C05800] hover:underline">
              <Upload className="h-4 w-4" /> Match Resume with Role
            </Link>
            <Link href="/ai/selection-probability" className="flex items-center gap-2 text-sm text-[#C05800] hover:underline">
              <TrendingUp className="h-4 w-4" /> Calculate Selection Probability
            </Link>
            <Link href="/questions" className="flex items-center gap-2 text-sm text-[#C05800] hover:underline">
              <BookOpen className="h-4 w-4" /> Practice Questions
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Account Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 mt-2">
              {user.isVerified ? (
                <Badge variant="success" className="flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> Verified Student
                </Badge>
              ) : (
                <div className="text-sm text-amber-600 bg-amber-50 px-3 py-1.5 rounded-md border border-amber-200">
                  Please verify your college email to unlock all features.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mb-8 flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">Recent Experiences</h2>
        <Link href="/experiences">
          <Button variant="ghost" size="sm">View all</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {experiencesLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-4 bg-white p-6 rounded-xl border">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-20 w-full mt-2" />
            </div>
          ))
        ) : experiences && experiences.length > 0 ? (
          experiences.map((exp: any) => (
            <ExperienceCard key={exp._id} experience={exp} />
          ))
        ) : (
          <p className="text-slate-500 col-span-3 text-center py-8">No experiences found.</p>
        )}
      </div>
    </div>
  );
}

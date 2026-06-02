"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Input";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function AddCompanyPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);

  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("product");
  const [difficulty, setDifficulty] = useState("medium");
  const [logo, setLogo] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Company name is required");
      return;
    }

    setIsLoading(true);
    try {
      const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-");
      const payload = {
        name: name.trim(),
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
      router.push("/companies");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to add company");
    } finally {
      setIsLoading(false);
    }
  };

  if (!user || (user.role !== 'tpo' && user.role !== 'admin')) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center bg-slate-50">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-slate-800">Access Denied</h2>
          <p className="text-slate-500 mt-2">Only TPOs can access this page.</p>
          <Link href="/companies" className="mt-4 inline-block">
            <Button>Back to Companies</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8 max-w-2xl">
      <div className="mb-6">
        <Link href="/companies" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-[#C05800] transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Companies
        </Link>
      </div>

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Add New Company</h1>
        <p className="text-slate-500 mt-2">Create a new company profile so students and seniors can share experiences.</p>
      </div>

      <div className="bg-white rounded-2xl border shadow-sm p-6 md:p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Company Name</label>
            <Input 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Google, Microsoft, TCS" 
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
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

          <Button type="submit" className="w-full bg-[#C05800] hover:bg-[#713600] h-11 rounded-xl" disabled={isLoading}>
            {isLoading ? "Adding Company..." : "Add Company"}
          </Button>
        </form>
      </div>
    </div>
  );
}

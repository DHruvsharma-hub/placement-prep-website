"use client";

import { useCompanies } from "@/lib/hooks";
import { Card, CardContent } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { Input } from "@/components/ui/Input";
import { Search, Building2 } from "lucide-react";
import { useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/Button";

export default function CompaniesPage() {
  const { companies, isLoading } = useCompanies();
  const [search, setSearch] = useState("");
  const { user } = useAuthStore();

  const filteredCompanies = companies?.filter((c: any) => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.industry?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Companies</h1>
          <p className="text-slate-500 mt-2">Explore interview experiences and questions by company.</p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search companies..." 
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {user && (user.role === 'tpo' || user.role === 'admin') && (
            <Link href="/companies/add">
              <Button className="bg-[#C05800] hover:bg-[#713600] whitespace-nowrap">Add Company</Button>
            </Link>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="p-6">
              <Skeleton className="h-12 w-12 rounded-full mb-4" />
              <Skeleton className="h-6 w-3/4 mb-2" />
              <Skeleton className="h-4 w-1/2 mb-4" />
              <Skeleton className="h-4 w-full" />
            </Card>
          ))}
        </div>
      ) : filteredCompanies?.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredCompanies.map((company: any) => (
            <Link key={company._id} href={`/companies/${company.slug || company._id}`}>
              <Card className="h-full hover:border-[#C05800]/30 hover:shadow-md transition-all group cursor-pointer p-6 flex flex-col">
                <div className="flex items-center gap-4 mb-4">
                  <div className="h-12 w-12 rounded-xl bg-slate-100 border flex items-center justify-center overflow-hidden flex-shrink-0 group-hover:bg-[#FDFBD4] transition-colors">
                    {company.logo ? (
                      <img src={company.logo} alt={company.name} className="h-full w-full object-cover" />
                    ) : (
                      <Building2 className="h-6 w-6 text-slate-400 group-hover:text-[#C05800] transition-colors" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-slate-900 group-hover:text-[#C05800] transition-colors">{company.name}</h3>
                    <p className="text-sm text-slate-500">{company.industry}</p>
                  </div>
                </div>
                <div className="mt-auto grid grid-cols-2 gap-4 border-t pt-4">
                  <div>
                    <p className="text-xs text-slate-500 font-medium">Experiences</p>
                    <p className="text-lg font-semibold text-slate-700">{company.experienceCount || 0}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 font-medium">Questions</p>
                    <p className="text-lg font-semibold text-slate-700">{company.questionCount || 0}</p>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-xl border border-slate-200">
          <h3 className="text-lg font-medium text-slate-900">No companies found</h3>
          <p className="text-slate-500 mt-1">Try a different search term.</p>
        </div>
      )}
    </div>
  );
}

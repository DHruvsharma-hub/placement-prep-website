"use client";

import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { Button } from "../ui/Button";
import { Avatar } from "../ui/Avatar";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function Navbar() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <nav className="sticky top-0 z-40 w-full border-b bg-white/80 backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="text-xl font-bold text-[#C05800]">
          PrepNest
        </Link>

        <div className="flex items-center gap-4">
          {mounted && user ? (
            <>
              <Link href="/dashboard" className="text-sm font-medium text-slate-600 hover:text-[#C05800]">
                Dashboard
              </Link>
              <Link href="/companies" className="text-sm font-medium text-slate-600 hover:text-[#C05800]">
                Companies
              </Link>
              {user.role !== 'tpo' && (
                <>
                  <Link href="/questions" className="text-sm font-medium text-slate-600 hover:text-[#C05800]">
                    Questions
                  </Link>
                  <Link href="/chat" className="text-sm font-medium text-slate-600 hover:text-[#C05800]">
                    Messages
                  </Link>
                </>
              )}
              
              {user.role === 'senior' && (
                <Link href="/submit/experience">
                  <Button size="sm">Submit Experience</Button>
                </Link>
              )}
              {user.role === 'admin' && (
                <Link href="/admin/pending">
                  <Button size="sm" variant="outline">Admin</Button>
                </Link>
              )}
              
              <div className="flex items-center gap-3 border-l pl-4">
                <Link href={`/profile/${user._id}`}>
                  <Avatar name={user.name} />
                </Link>
                <button onClick={handleLogout} className="text-sm font-medium text-red-600 hover:underline">
                  Logout
                </button>
              </div>
            </>
          ) : mounted ? (
            <>
              <Link href="/login">
                <Button variant="ghost">Log in</Button>
              </Link>
              <Link href="/register">
                <Button>Sign up</Button>
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </nav>
  );
}

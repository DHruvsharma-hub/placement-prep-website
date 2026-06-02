"use client";

import { useAuthStore } from "@/store/authStore";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Spinner } from "@/components/ui/Spinner";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const publicPaths = ['/companies'];
    const isPublic = publicPaths.some(p => pathname.startsWith(p));
    
    if (!token || !user) {
      if (!isPublic) {
        router.push("/login");
      }
    }
  }, [user, token, router, pathname]);

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const publicPaths = ['/companies'];
  const isPublic = publicPaths.some(p => pathname.startsWith(p));

  if (!user && !isPublic) {
    return null;
  }

  return <>{children}</>;
}

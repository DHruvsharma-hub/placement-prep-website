import { cn } from "@/lib/utils"

export function Avatar({ name, url, className }: { name: string, url?: string, className?: string }) {
  const initials = name ? name.substring(0, 2).toUpperCase() : "?"
  
  if (url) {
    return (
      <img 
        src={url} 
        alt={name} 
        className={cn("h-10 w-10 rounded-full object-cover", className)}
      />
    )
  }
  
  return (
    <div className={cn("flex h-10 w-10 items-center justify-center rounded-full bg-[#FDFBD4] text-sm font-medium text-[#713600]", className)}>
      {initials}
    </div>
  )
}

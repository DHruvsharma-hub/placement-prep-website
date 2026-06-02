import * as React from "react"
import { cn } from "@/lib/utils"
import { X } from "lucide-react"

export function Modal({ 
  isOpen, 
  onClose, 
  title, 
  children,
  className 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  title?: string, 
  children: React.ReactNode,
  className?: string
}) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className={cn("w-full max-w-lg rounded-xl bg-white p-6 shadow-lg", className)}>
        <div className="mb-4 flex items-center justify-between">
          {title && <h2 className="text-lg font-semibold">{title}</h2>}
          <button onClick={onClose} className="rounded-full p-1 hover:bg-slate-100">
            <X className="h-5 w-5 text-slate-500" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

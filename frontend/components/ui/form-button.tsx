"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export interface FormButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline"
  size?: "sm" | "md" | "lg"
}

const FormButton = React.forwardRef<HTMLButtonElement, FormButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        className={cn(
          "inline-flex items-center justify-center rounded-full font-medium transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none relative overflow-hidden shadow-lg group",
          {
            "bg-yellow-500/90 hover:bg-yellow-500 text-black focus:ring-yellow-500/50 backdrop-blur-sm border border-yellow-400/30 hover:shadow-yellow-500/25 hover:shadow-xl": variant === "primary",
            "bg-black/20 hover:bg-black/30 text-white border border-white/20 focus:ring-white/50 backdrop-blur-sm hover:border-white/30 hover:shadow-white/10 hover:shadow-xl":
              variant === "secondary",
            "border border-white/20 hover:text-black text-white hover:bg-yellow-500/90 focus:ring-yellow-500/50 bg-black/10 backdrop-blur-sm hover:border-yellow-400/50 hover:shadow-yellow-500/25 hover:shadow-xl": variant === "outline",
          },
          {
            "h-8 px-3 text-xs": size === "sm",
            "h-10 px-4 text-sm": size === "md",
            "h-12 px-6 text-base": size === "lg",
          },
          className,
        )}
        ref={ref}
        {...props}
      >
        {props.children}
        {/* Shine effect overlay */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
      </button>
    )
  },
)
FormButton.displayName = "FormButton"

export { FormButton }

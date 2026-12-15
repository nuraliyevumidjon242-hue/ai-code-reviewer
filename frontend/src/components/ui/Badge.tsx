"use client"

import { HTMLAttributes, forwardRef } from "react"
import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "info"
  size?: "sm" | "md" | "lg"
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = "default", size = "md", children, ...props }, ref) => {
    const variants = {
      default: "bg-primary/10 text-primary border-primary/20",
      secondary: "bg-secondary text-secondary-foreground border-secondary",
      destructive: "bg-destructive/10 text-destructive border-destructive/20",
      outline: "text-foreground border-border",
      success: "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20",
      warning: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20",
      info: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    }
    
    const sizes = {
      sm: "px-2 py-0.5 text-xs",
      md: "px-2.5 py-0.5 text-sm",
      lg: "px-3 py-1 text-base",
    }

    return (
      <span
        ref={ref}
        className={twMerge(
          "inline-flex items-center rounded-full border font-medium",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {children}
      </span>
    )
  }
)
Badge.displayName = "Badge"
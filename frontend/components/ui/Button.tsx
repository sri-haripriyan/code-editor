import React from "react";
import { cn } from "@/lib/utils";
import { LoadingSpinner } from "./LoadingSpinner";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost" | "link";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", isLoading, children, disabled, ...props }, ref) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-950 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]";

    const variants = {
      primary:
        "bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white shadow-lg shadow-violet-500/20 focus:ring-violet-500",
      secondary: "bg-slate-800 hover:bg-slate-700 text-slate-100 focus:ring-slate-700",
      outline: "border border-slate-800 hover:bg-slate-900 text-slate-300 hover:text-white focus:ring-slate-800",
      danger: "bg-red-600 hover:bg-red-500 text-white focus:ring-red-600",
      ghost: "hover:bg-slate-900 text-slate-400 hover:text-white focus:ring-slate-800",
      link: "text-violet-400 hover:text-violet-300 underline-offset-4 hover:underline p-0 active:scale-100 focus:ring-0",
    };

    const sizes = {
      sm: "h-9 px-3 text-xs",
      md: "h-11 px-5 text-sm",
      lg: "h-13 px-8 text-base",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          baseStyles,
          variants[variant],
          variant !== "link" && sizes[size],
          className
        )}
        {...props}
      >
        {isLoading && <LoadingSpinner className="mr-2 h-4 w-4 text-current" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

import React from "react";
import { cn } from "@/lib/utils";

export interface LoadingSpinnerProps extends React.HTMLAttributes<HTMLSpanElement> {}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ className, ...props }) => {
  return (
    <span
      className={cn(
        "inline-block animate-spin rounded-full border-2 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]",
        "h-4 w-4",
        className
      )}
      role="status"
      {...props}
    >
      <span className="sr-only">Loading...</span>
    </span>
  );
};

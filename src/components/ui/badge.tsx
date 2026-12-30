import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border border-[#000000] px-2.5 py-0.5 text-[11px] font-medium tracking-wide",
  {
    variants: {
      variant: {
        default: "bg-[#FFFFFF] text-[#000000]",
        forest: "bg-[#000000] text-[#FFFFFF]",
        sand: "bg-[#000000] text-[#FFFFFF]",
        outline: "bg-[#FFFFFF] text-[#000000]",
        muted: "bg-[#FFFFFF] text-[#000000]",
        subtle: "bg-[#FFFFFF] text-[#000000]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  hover?: boolean;
  delay?: number;
  animate?: boolean;
}

export function GlassCard({
  className,
  children,
  hover = false,
  delay = 0,
  animate = true,
  ...props
}: GlassCardProps) {
  if (!animate) {
    return (
      <div
        className={cn(
          "glass-panel rounded-[24px] p-5 sm:p-6",
          hover && "glass-panel-hover",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "glass-panel rounded-[24px] p-5 sm:p-6",
        hover && "glass-panel-hover",
        className
      )}
      {...(props as React.ComponentProps<typeof motion.div>)}
    >
      {children}
    </motion.div>
  );
}

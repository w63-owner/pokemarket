"use client";

import { type ReactNode } from "react";
import { m, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  fadeInUp,
  fadeInScale,
  staggerContainerSlow,
  safeVariants,
  safeInitial,
} from "@/lib/motion";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  secondaryAction?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  className?: string;
}

function EmptyStateAction({
  action,
  variant,
}: {
  action: NonNullable<EmptyStateProps["action"]>;
  variant: "outline" | "default";
}) {
  if (action.href) {
    return (
      <Button render={<a href={action.href} />} variant={variant}>
        {action.label}
      </Button>
    );
  }

  return (
    <Button variant={variant} onClick={action.onClick}>
      {action.label}
    </Button>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  className,
}: EmptyStateProps) {
  const prefersReducedMotion = useReducedMotion();
  const container = staggerContainerSlow(0.12);

  return (
    <m.div
      variants={safeVariants(container, prefersReducedMotion)}
      initial={safeInitial(prefersReducedMotion)}
      animate="visible"
      className={cn(
        "flex flex-col items-center justify-center gap-4 py-20 text-center",
        className,
      )}
    >
      {icon && (
        <m.div
          variants={safeVariants(fadeInScale, prefersReducedMotion)}
          className="bg-muted text-muted-foreground rounded-full p-4"
        >
          {icon}
        </m.div>
      )}
      <m.div
        variants={safeVariants(fadeInUp, prefersReducedMotion)}
        className="max-w-xs space-y-1"
      >
        <p className="font-display text-foreground text-base font-semibold">
          {title}
        </p>
        {description && (
          <p className="text-muted-foreground text-sm">{description}</p>
        )}
      </m.div>
      {(action || secondaryAction) && (
        <m.div
          variants={safeVariants(fadeInUp, prefersReducedMotion)}
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {action && <EmptyStateAction action={action} variant="outline" />}
          {secondaryAction && (
            <EmptyStateAction action={secondaryAction} variant="default" />
          )}
        </m.div>
      )}
    </m.div>
  );
}

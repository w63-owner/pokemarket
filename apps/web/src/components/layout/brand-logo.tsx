import Image from "next/image";

import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
  priority?: boolean;
  size?: "sm" | "md" | "lg";
};

const sizes = {
  sm: {
    image: 30,
    text: "text-xl",
  },
  md: {
    image: 38,
    text: "text-2xl",
  },
  lg: {
    image: 56,
    text: "text-4xl",
  },
} as const;

export function BrandLogo({
  className,
  priority = false,
  size = "sm",
}: BrandLogoProps) {
  const config = sizes[size];

  return (
    <span
      className={cn(
        "font-heading inline-flex items-center gap-2 font-bold tracking-tight",
        config.text,
        className,
      )}
    >
      <Image
        src="/brand/symbol.svg"
        alt=""
        width={config.image}
        height={config.image}
        priority={priority}
        unoptimized
        className="shrink-0"
      />
      <span>
        TheDeck<span className="text-brand">Dealr</span>
      </span>
    </span>
  );
}

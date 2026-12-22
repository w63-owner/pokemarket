"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function CollectionCardImage({
  src,
  alt,
  className,
  sizes = "80px",
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={cn(
        "bg-muted relative aspect-[5/7] overflow-hidden rounded-lg",
        className,
      )}
    >
      {src && !failed ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className="object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="text-muted-foreground/50 flex h-full items-center justify-center">
          <ImageIcon className="size-5" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

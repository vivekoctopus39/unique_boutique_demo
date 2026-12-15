"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Placeholder photography can 404. Rather than show a broken tile, fall back to
 * a branded fabric-swatch gradient derived from the alt text, so the layout
 * always reads as intentional.
 */
function swatch(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 100000;
  }
  const palettes = [
    ["#f8e6ea", "#c21852"],
    ["#f1e9e6", "#593c34"],
    ["#faf7f3", "#c21852"],
    ["#f1ebe6", "#c7a269"],
    ["#e7b5bd", "#593c34"],
  ];
  return palettes[hash % palettes.length];
}

type SmartImageProps = {
  src: string;
  alt: string;
  className?: string;
  /** Passed straight through to next/image. */
  sizes?: string;
  /** The page's main above-the-fold image: loaded immediately and fetched at high priority. */
  priority?: boolean;
  /** Visible without scrolling but not the hero: loaded immediately, normal fetch priority. */
  eager?: boolean;
  /** Renders a fixed-size image instead of a `fill` image. */
  width?: number;
  height?: number;
};

export default function SmartImage({
  src,
  alt,
  className,
  sizes = "(max-width: 640px) 70vw, (max-width: 1024px) 40vw, 25vw",
  priority = false,
  eager = false,
  width,
  height,
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (failed) {
    const [from, to] = swatch(alt);
    return (
      <div
        aria-label={alt}
        role="img"
        className={cn(
          "flex h-full w-full items-center justify-center overflow-hidden",
          className,
        )}
        style={{ background: `linear-gradient(135deg, ${from} 0%, ${to} 180%)` }}
      >
        <span className="px-4 text-center font-display text-xs tracking-[0.25em] text-white/85 uppercase sm:text-sm">
          Unique Boutique
        </span>
      </div>
    );
  }

  /* `alt` stays an explicit prop below so static a11y checks can see it. */
  const common = {
    src,
    sizes,
    // Next 16 deprecated `priority`; `loading="eager"` (+ high fetch priority for the hero) replaces it.
    ...(priority
      ? { loading: "eager" as const, fetchPriority: "high" as const }
      : eager
        ? { loading: "eager" as const }
        : {}),
    onError: () => setFailed(true),
    onLoad: () => setLoaded(true),
    className: cn(
      "object-cover transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
      loaded ? "opacity-100" : "opacity-0",
      className,
    ),
  };

  if (width && height) {
    return <Image {...common} alt={alt} width={width} height={height} />;
  }

  return <Image {...common} alt={alt} fill />;
}

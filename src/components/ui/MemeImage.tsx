"use client";

import { useState, type ReactNode } from "react";

/**
 * Mostra a imagem/GIF configurada (pasta /public/memes ou URL do /admin).
 * Se o arquivo não existir ou falhar, renderiza o fallback SVG/CSS.
 */
export function MemeImage({
  src,
  alt,
  className = "",
  fallback,
  onLoad,
}: {
  src: string | undefined;
  alt: string;
  className?: string;
  fallback: ReactNode;
  onLoad?: () => void;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) return <>{fallback}</>;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- URLs arbitrárias configuradas no admin
    <img src={src} alt={alt} className={className} draggable={false} onError={() => setFailedSrc(src)} onLoad={onLoad} />
  );
}

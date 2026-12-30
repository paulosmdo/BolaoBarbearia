"use client";

/**
 * Artes de reserva (SVG/CSS) usadas quando os arquivos de /public/memes ainda não foram colocados.
 * São propositalmente caricatas: não imitam cédulas reais nem retratam pessoas reais.
 */
import { motion } from "framer-motion";

export function Nota200Fallback({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 92" className={className} role="img" aria-label="Nota de 200 da barbearia">
      <defs>
        <linearGradient id="n200" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#d9c7a3" />
          <stop offset="0.5" stopColor="#b9a27a" />
          <stop offset="1" stopColor="#8f7650" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="198" height="90" rx="6" fill="url(#n200)" stroke="#5c4a2e" strokeWidth="2" />
      <rect x="8" y="8" width="184" height="76" rx="4" fill="none" stroke="#5c4a2e" strokeOpacity="0.5" strokeDasharray="3 2" />
      {/* lobo-guará estilizado */}
      <g transform="translate(118 18)" fill="#6b4a22">
        <path d="M10 44 L18 10 L26 26 L40 26 L48 8 L54 44 Q32 60 10 44Z" />
        <path d="M18 10 L14 0 L24 16Z M48 8 L54 -2 L52 18Z" />
        <circle cx="25" cy="33" r="2.4" fill="#f5e6c4" />
        <circle cx="41" cy="33" r="2.4" fill="#f5e6c4" />
        <path d="M30 42 L36 42 L33 46Z" fill="#2b1d0c" />
      </g>
      <text x="16" y="38" fontSize="30" fontWeight="900" fill="#4a3518" fontFamily="Impact, sans-serif">200</text>
      <text x="16" y="56" fontSize="9" fontWeight="700" fill="#4a3518" fontFamily="sans-serif">REAIS DA RESENHA</text>
      <text x="16" y="78" fontSize="7" fill="#4a3518" fontFamily="sans-serif" opacity="0.8">BANCO DA BARBEARIA</text>
    </svg>
  );
}

export function DollarFallback({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 86" className={className} role="img" aria-label="Dólar da barbearia">
      <rect x="1" y="1" width="198" height="84" rx="5" fill="#cfe3c4" stroke="#2f5d36" strokeWidth="2" />
      <rect x="9" y="9" width="182" height="68" rx="3" fill="#a9cf9a" stroke="#2f5d36" strokeOpacity="0.6" />
      <circle cx="100" cy="43" r="25" fill="#8fbd7f" stroke="#2f5d36" />
      <text x="100" y="54" textAnchor="middle" fontSize="32" fontWeight="900" fill="#1f4426" fontFamily="Georgia, serif">$</text>
      <text x="20" y="32" fontSize="18" fontWeight="900" fill="#1f4426" fontFamily="Georgia, serif">100</text>
      <text x="180" y="70" textAnchor="end" fontSize="18" fontWeight="900" fill="#1f4426" fontFamily="Georgia, serif">100</text>
      <text x="100" y="80" textAnchor="middle" fontSize="6" fill="#1f4426" fontFamily="sans-serif">IN BARBER WE TRUST</text>
    </svg>
  );
}

/** Óculos pixelados "deal with it" (usado sobre a foto e no fallback). */
export function PixelShades({ className = "" }: { className?: string }) {
  const px = [
    // linha superior
    ...Array.from({ length: 22 }, (_, i) => [i, 0]),
    // lente esquerda
    ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap((x) => [[x, 1], [x, 2]]),
    ...[2, 3, 4, 5, 6, 7].map((x) => [x, 3]),
    // lente direita
    ...[12, 13, 14, 15, 16, 17, 18, 19].flatMap((x) => [[x, 1], [x, 2]]),
    ...[13, 14, 15, 16, 17, 18].map((x) => [x, 3]),
  ];
  return (
    <svg viewBox="0 0 22 4" className={className} shapeRendering="crispEdges" aria-hidden>
      {px.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#000" />
      ))}
      <rect x="3" y="1" width="1" height="1" fill="#fff" />
      <rect x="4" y="2" width="1" height="1" fill="#fff" />
      <rect x="14" y="1" width="1" height="1" fill="#fff" />
      <rect x="15" y="2" width="1" height="1" fill="#fff" />
    </svg>
  );
}

/** Magnata genérico de terno, corrente de ouro e charuto. Placeholder até colocar /memes/vorcaro.png */
export function MagnataFallback({ className = "" }: { className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <svg viewBox="0 0 160 200" className="h-full w-full drop-shadow-[0_10px_30px_rgb(232_194_90/0.45)]" role="img" aria-label="Magnata da resenha">
        <defs>
          <linearGradient id="suit" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#2a2a31" />
            <stop offset="1" stopColor="#09090b" />
          </linearGradient>
          <linearGradient id="goldc" x1="0" x2="1">
            <stop offset="0" stopColor="#a67d12" />
            <stop offset="0.5" stopColor="#fff4cf" />
            <stop offset="1" stopColor="#a67d12" />
          </linearGradient>
        </defs>
        <path d="M10 200 Q14 128 80 120 Q146 128 150 200Z" fill="url(#suit)" />
        <path d="M62 122 L80 168 L98 122 L80 130Z" fill="#f4f4f5" />
        <path d="M76 132 L84 132 L86 170 L80 178 L74 170Z" fill="#d7263d" />
        <path d="M52 126 Q80 160 108 126" fill="none" stroke="url(#goldc)" strokeWidth="4" />
        <circle cx="80" cy="152" r="7" fill="url(#goldc)" />
        <ellipse cx="80" cy="74" rx="38" ry="44" fill="#d9a877" />
        <path d="M42 66 Q44 26 80 26 Q118 26 118 66 Q112 42 80 40 Q50 42 42 66Z" fill="#1c1c21" />
        <path d="M64 100 Q80 110 96 100" fill="none" stroke="#7a4b2a" strokeWidth="3" strokeLinecap="round" />
        <rect x="94" y="98" width="26" height="6" rx="2" fill="#8b5a2b" />
        <rect x="118" y="98" width="4" height="6" fill="#ff7a1a" />
      </svg>
      <PixelShades className="absolute left-[22%] top-[29%] w-[56%]" />
    </div>
  );
}

/** Dançarina neon em silhueta (placeholder dos GIFs /memes/danca-*.gif) */
export function DancerFallback({ hue = 320, mirror = false, className = "" }: { hue?: number; mirror?: boolean; className?: string }) {
  const color = `hsl(${hue} 100% 62%)`;
  return (
    <motion.div
      className={className}
      style={{ filter: `drop-shadow(0 0 10px ${color}) drop-shadow(0 0 24px ${color})`, scaleX: mirror ? -1 : 1 }}
    >
      <svg viewBox="0 0 100 180" className="h-full w-full" aria-label="Dançarina neon" role="img">
        <g fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="50" cy="22" r="13" />
          <path d="M36 16 Q30 40 22 46" />
          <motion.g
            style={{ originX: "50px", originY: "60px" }}
            animate={{ rotate: [-14, 14, -14] }}
            transition={{ duration: 0.92, repeat: Infinity, ease: "easeInOut" }}
          >
            <path d="M50 35 Q46 60 52 80" />
            <path d="M50 44 Q30 40 22 18" />
            <path d="M50 44 Q72 54 82 34" />
          </motion.g>
          <motion.g
            animate={{ x: [-8, 8, -8] }}
            transition={{ duration: 0.46, repeat: Infinity, ease: "easeInOut" }}
          >
            <path d="M38 84 Q52 74 66 84 Q70 98 50 100 Q30 98 38 84Z" fill={color} fillOpacity="0.25" />
            <path d="M42 98 Q30 130 40 170" />
            <path d="M60 98 Q74 128 62 170" />
          </motion.g>
        </g>
      </svg>
    </motion.div>
  );
}

export function GoldScissors({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="gs" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff4cf" />
          <stop offset="0.5" stopColor="#e8c25a" />
          <stop offset="1" stopColor="#a67d12" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#gs)" strokeWidth="5" strokeLinecap="round">
        <circle cx="16" cy="48" r="9" />
        <circle cx="48" cy="48" r="9" />
        <path d="M22 41 L50 6" />
        <path d="M42 41 L14 6" />
      </g>
      <circle cx="32" cy="24" r="3" fill="#09090b" />
    </svg>
  );
}

export function GoldClipper({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 96" className={className} aria-hidden>
      <defs>
        <linearGradient id="gc" x1="0" x2="1">
          <stop offset="0" stopColor="#a67d12" />
          <stop offset="0.45" stopColor="#fff4cf" />
          <stop offset="1" stopColor="#a67d12" />
        </linearGradient>
      </defs>
      <rect x="8" y="14" width="32" height="78" rx="14" fill="url(#gc)" />
      <rect x="4" y="4" width="40" height="14" rx="3" fill="#d4d4d8" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={6 + i * 4} y="0" width="2" height="6" fill="#a1a1aa" />
      ))}
      <rect x="20" y="40" width="8" height="18" rx="4" fill="#09090b" />
    </svg>
  );
}

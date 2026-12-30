export function BarberPole({ turbo = false, className = "" }: { turbo?: boolean; className?: string }) {
  return (
    <span aria-hidden className={`inline-flex flex-col items-center ${className}`}>
      <span className="h-1.5 w-[130%] rounded-t-full bg-linear-to-b from-gold-300 to-gold-600" />
      <span
        className={`barber-stripes block w-full flex-1 rounded-sm shadow-[inset_0_0_6px_rgb(0_0_0/0.5),0_0_12px_rgb(215_38_61/0.35)] ${
          turbo ? "animate-barber-turbo" : "animate-barber"
        }`}
      />
      <span className="h-1.5 w-[130%] rounded-b-full bg-linear-to-t from-gold-300 to-gold-600" />
    </span>
  );
}

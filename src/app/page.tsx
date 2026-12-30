import { connection } from "next/server";
import { Suspense } from "react";
import { BarberPole } from "@/components/ui/BarberPole";
import { HomeClient } from "@/components/home/HomeClient";
import { getAppState } from "@/lib/repository";

async function HomeData() {
  await connection();
  const state = await getAppState();
  return <HomeClient initialState={state} />;
}

function Loading() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4">
      <BarberPole turbo className="h-20 w-5" />
      <p className="font-display text-2xl tracking-wide text-gold-300">Afiando a navalha...</p>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <HomeData />
    </Suspense>
  );
}

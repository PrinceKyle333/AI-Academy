"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AcademyScreen } from "@/components/screens/AcademyScreen";
import { LoadingScreen } from "@/components/screens/LoadingScreen";
import { useMounted } from "@/lib/useMounted";
import { useGameStore } from "@/store/gameStore";

export default function AcademyPage() {
  const mounted = useMounted();
  const hasSave = useGameStore((s) => s.hasSave);
  const router = useRouter();
  useEffect(() => {
    if (mounted && !hasSave) router.replace("/");
  }, [mounted, hasSave, router]);
  return mounted && hasSave ? <AcademyScreen /> : <LoadingScreen label="Entering Nexus Academy" />;
}

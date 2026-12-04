"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CharacterCreator } from "@/components/screens/CharacterCreator";
import { LoadingScreen } from "@/components/screens/LoadingScreen";
import { useMounted } from "@/lib/useMounted";
import { useGameStore } from "@/store/gameStore";

export default function WardrobePage() {
  const mounted = useMounted();
  const hasSave = useGameStore((s) => s.hasSave);
  const router = useRouter();
  useEffect(() => {
    if (mounted && !hasSave) router.replace("/create");
  }, [mounted, hasSave, router]);
  return mounted && hasSave ? <CharacterCreator mode="edit" /> : <LoadingScreen label="Opening wardrobe" />;
}

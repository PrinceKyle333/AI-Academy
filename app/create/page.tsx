"use client";

import { CharacterCreator } from "@/components/screens/CharacterCreator";
import { LoadingScreen } from "@/components/screens/LoadingScreen";
import { useMounted } from "@/lib/useMounted";

export default function CreatePage() {
  const mounted = useMounted();
  return mounted ? <CharacterCreator mode="new" /> : <LoadingScreen label="Opening registration" />;
}

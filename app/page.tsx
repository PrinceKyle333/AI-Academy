"use client";

import { MainMenu } from "@/components/screens/MainMenu";
import { LoadingScreen } from "@/components/screens/LoadingScreen";
import { useMounted } from "@/lib/useMounted";

export default function Home() {
  const mounted = useMounted();
  return mounted ? <MainMenu /> : <LoadingScreen label="Booting NEXUS" />;
}

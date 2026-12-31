"use client";

import dynamic from "next/dynamic";
import "./install-prompt"; // starts listening before the screen itself loads

// Everything here comes from the phone's own storage, so it only renders in
// the browser (no server HTML to mismatch).
const HomeScreen = dynamic(() => import("./home-screen").then((m) => m.HomeScreen), { ssr: false });

export function HomeClient() {
  return <HomeScreen />;
}

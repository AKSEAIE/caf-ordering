import type { ReactNode } from "react";
import { LanguageSelect } from "@/components/language-select";

// Frame for the signed-out and set-up screens: language first, then one task.
export function AccountPage({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col items-start gap-8 px-4 pt-[8vh] pb-10">
      <LanguageSelect area="staff" />
      {children}
    </main>
  );
}

import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "@/components/staff/login-form";
import { StaffLanguageSelect } from "@/components/staff/language-select";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.login"))("title") };
}

export default function StaffLoginPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-neutral-100 p-6">
      <StaffLanguageSelect />
      <LoginForm />
    </main>
  );
}

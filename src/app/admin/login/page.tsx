import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "@/components/staff/login-form";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("admin"))("loginTitle") };
}

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-neutral-100 p-6">
      <LoginForm area="admin" />
    </main>
  );
}

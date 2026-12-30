import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "@/components/staff/login-form";
import { SignedInAs } from "@/components/staff/signed-in-as";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("admin"))("loginTitle") };
}

export default function AdminLoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col items-start gap-8 px-4 pt-[12vh] pb-6">
      <SignedInAs />
      <LoginForm area="admin" />
    </main>
  );
}

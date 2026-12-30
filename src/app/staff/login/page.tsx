import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { AccountPage } from "@/components/staff/account-page";
import { LoginForm } from "@/components/staff/login-form";
import { SignedInAs } from "@/components/staff/signed-in-as";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.login"))("title") };
}

export default async function StaffLoginPage() {
  const t = await getTranslations("staff.account");
  const link = "inline-flex min-h-11 items-center underline";

  return (
    <AccountPage>
      <SignedInAs />
      <LoginForm />
      <nav className="flex w-full flex-col items-start border-t border-line pt-4">
        <Link href="/staff/forgot" className={link}>
          {t("forgot.title")}
        </Link>
        <Link href="/staff/signup" className={link}>
          {t("new.title")}
        </Link>
      </nav>
    </AccountPage>
  );
}

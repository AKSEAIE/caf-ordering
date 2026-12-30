import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AccountPage } from "@/components/staff/account-page";
import { EmailLinkForm } from "@/components/staff/email-link-form";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.account"))("forgot.title") };
}

export default function ForgotPasswordPage() {
  return (
    <AccountPage>
      <EmailLinkForm mode="forgot" />
    </AccountPage>
  );
}

import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AccountPage } from "@/components/staff/account-page";
import { EmailLinkForm } from "@/components/staff/email-link-form";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.account"))("new.title") };
}

export default function SignUpPage() {
  return (
    <AccountPage>
      <EmailLinkForm mode="new" />
    </AccountPage>
  );
}

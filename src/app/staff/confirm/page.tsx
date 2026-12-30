import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { confirmLink } from "../account-actions";
import { AccountForm } from "@/components/staff/account-form";
import { AccountPage } from "@/components/staff/account-page";

export async function generateMetadata(): Promise<Metadata> {
  // The address holds the one-time token: don't pass it on to other sites.
  return { title: (await getTranslations("staff.account"))("confirm.title"), referrer: "no-referrer" };
}

// Where the emailed link lands.
export default async function ConfirmPage({ searchParams }: PageProps<"/staff/confirm">) {
  const t = await getTranslations("staff.account");
  const { token_hash } = await searchParams;

  return (
    <AccountPage>
      <AccountForm title={t("confirm.title")} submit={t("confirm.submit")} action={confirmLink}>
        <input type="hidden" name="token_hash" value={typeof token_hash === "string" ? token_hash : ""} />
      </AccountForm>
      <Link href="/staff/login" className="inline-flex min-h-11 items-center underline">
        {t("backToSignIn")}
      </Link>
    </AccountPage>
  );
}

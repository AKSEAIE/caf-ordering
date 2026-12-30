import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { setPassword } from "../account-actions";
import { AccountForm, NewPasswordField } from "@/components/staff/account-form";
import { AccountPage } from "@/components/staff/account-page";
import { getStaffContext } from "@/lib/staff";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.account"))("newPassword.title") };
}

export default async function NewPasswordPage() {
  await getStaffContext();
  const t = await getTranslations("staff.account");

  return (
    <AccountPage>
      <AccountForm title={t("newPassword.title")} submit={t("newPassword.submit")} action={setPassword}>
        <NewPasswordField />
      </AccountForm>
    </AccountPage>
  );
}

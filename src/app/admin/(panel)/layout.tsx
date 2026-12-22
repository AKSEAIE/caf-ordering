import Link from "next/link";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { adminSignOut } from "@/app/staff/actions";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/require-admin";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const t = await getTranslations("admin");
  return (
    <div className="min-h-dvh bg-neutral-50">
      <header className="flex items-center gap-3 bg-neutral-900 px-4 py-3 text-white print:hidden">
        <Link href="/admin" className="text-lg font-bold">
          {t("title")}
        </Link>
        <form action={adminSignOut} className="ms-auto">
          <Button type="submit" variant="secondary">
            {t("signOut")}
          </Button>
        </form>
      </header>
      <div className="mx-auto flex max-w-5xl flex-col gap-6 p-4">{children}</div>
    </div>
  );
}

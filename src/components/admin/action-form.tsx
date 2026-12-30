"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef, startTransition, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import type { ActionState } from "@/app/admin/actions";

const IDLE: ActionState = { status: "idle" };

// A server-action form that keeps what was typed when saving fails (React
// would otherwise reset it), shows "Saved" or the error, and can ask first.
export function ActionForm({
  action,
  children,
  className,
  id,
  confirm,
  resetOnSave = false,
  quiet = false,
}: {
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  id?: string;
  confirm?: string;
  resetOnSave?: boolean;
  quiet?: boolean;
}) {
  const t = useTranslations("admin");
  const [state, formAction, pending] = useActionState(action, IDLE);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "saved" && resetOnSave) ref.current?.reset();
  }, [state, resetOnSave]);

  return (
    <form
      ref={ref}
      id={id}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
      {state.status === "error" && state.error && (
        <Notice tone="error">{t(`errors.${state.error}`)}</Notice>
      )}
      {state.status === "saved" && !quiet && (
        <p role="status" className="flex basis-full items-center gap-2 font-semibold text-go">
          <Icon name="check" />
          {t("saved")}
        </p>
      )}
    </form>
  );
}

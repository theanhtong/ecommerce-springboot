import type { ReactNode } from "react";
import { TemplateNotice } from "@/components/ui";

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <>
      <TemplateNotice />
      <div className="mx-auto my-10 flex w-full max-w-md flex-col gap-8 rounded-md border border-line bg-surface shadow-card px-6 py-10 md:my-16 md:px-10">
        <div className="flex flex-col gap-2">
          <h1 className="text-h1">{title}</h1>
          {subtitle && <p className="text-ink-muted">{subtitle}</p>}
        </div>
        {children}
        {footer && <div className="border-t border-line pt-6 text-body-sm text-ink-muted">{footer}</div>}
      </div>
    </>
  );
}

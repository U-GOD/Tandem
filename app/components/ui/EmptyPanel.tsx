import type { LucideIcon } from "lucide-react";

export function EmptyPanel({
  icon: Icon,
  title,
  body,
  children,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-md border border-line bg-paper-2 px-5 py-10 text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper">
        <Icon size={16} strokeWidth={1.5} className="text-olive" />
      </div>
      <h3 className="mt-4 font-display text-[22px] tracking-[-0.03em]">
        {title}
      </h3>
      <p className="mx-auto mt-1.5 max-w-[360px] text-[12px] leading-relaxed text-muted">
        {body}
      </p>
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}

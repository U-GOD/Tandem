import clsx from "clsx";

export function Wordmark({
  className,
  markOnly = false,
}: {
  className?: string;
  markOnly?: boolean;
}) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5", className)}>
      <svg
        width="24"
        height="18"
        viewBox="0 0 24 18"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="8"
          cy="9"
          r="6.25"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <circle
          cx="16"
          cy="9"
          r="6.25"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      </svg>
      {markOnly ? null : (
        <span className="text-[17px] font-semibold tracking-[-0.04em]">
          Tandem
        </span>
      )}
    </span>
  );
}

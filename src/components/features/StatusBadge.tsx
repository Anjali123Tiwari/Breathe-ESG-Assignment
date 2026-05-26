import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  colorClass: string;
  dotColor?: string;
  label: string;
  size?: "sm" | "md";
  pulse?: boolean;
}

export default function StatusBadge({
  colorClass,
  dotColor,
  label,
  size = "md",
  pulse = false,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-semibold rounded-full",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
        colorClass,
      )}
    >
      {dotColor && (
        <span
          className={cn(
            "rounded-full flex-shrink-0",
            size === "sm" ? "w-1.5 h-1.5" : "w-2 h-2",
            dotColor,
            pulse && "animate-pulse",
          )}
        />
      )}
      {label}
    </span>
  );
}

import Link from "next/link";
import { GitFork } from "lucide-react";

import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("flex items-center gap-2 rounded-chip text-ui font-semibold text-foreground", className)}
    >
      <GitFork aria-hidden className="size-3.5" />
      Synapse
    </Link>
  );
}

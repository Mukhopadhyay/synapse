import { CodeXml } from "lucide-react";

import { ContributeLink } from "@/components/shell/contribute-link";
import { Wordmark } from "@/components/shell/wordmark";
import { Button } from "@/components/ui/button";
import { repoUrl } from "@/config/site";
import { ThemeToggle } from "@/features/theme/theme-toggle";
import { cn } from "@/lib/utils";

import { LoadGraphLink } from "./load-graph-link";

const navLink = "h-11 max-sm:hidden";

/** The landing page's bar: every target is 44px tall for touch, unlike the app's controls. */
export function LandingHeader() {
  return (
    <header className="flex h-16 items-center justify-between gap-2">
      <Wordmark className="touch-hit" />
      <nav aria-label="Site" className="flex items-center gap-1.5">
        <a
          href="#who-its-for"
          className={cn("flex items-center rounded-control px-3 text-ui text-muted-foreground transition-colors duration-instant hover:text-foreground", navLink)}
        >
          Who it&apos;s for
        </a>
        <ContributeLink prefetch={false} className={navLink} />
        <Button variant="ghost" asChild className="touch-hit max-sm:w-control max-sm:px-0">
          <a href={repoUrl} target="_blank" rel="noreferrer" aria-label="GitHub">
            <CodeXml aria-hidden />
            <span className="max-sm:hidden">GitHub</span>
          </a>
        </Button>
        <ThemeToggle className="touch-hit" />
        <LoadGraphLink className="touch-hit ml-1.5" />
      </nav>
    </header>
  );
}

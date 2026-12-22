import { useLayoutEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, ChevronLeft, Menu } from "lucide-react";
import { ModeToggle } from "@/components/common/ModeToggle";
import { Button } from "@/components/ui/button";
import { InformationLinks, informationPages } from "./InformationLinks";
import { cn } from "@/lib/utils";

interface SiteLayoutProps {
  children: React.ReactNode;
  catalogueHref?: string;
  footer?: React.ReactNode;
}

export function SiteLayout({ children, catalogueHref, footer }: SiteLayoutProps) {
  const { pathname, hash } = useLocation();
  const information = informationPages.some(page => page.path === pathname.toLowerCase().replace(/\/$/, ""));
  useLayoutEffect(() => {
    if (!catalogueHref && !hash) window.scrollTo(0, 0);
  }, [pathname, hash, catalogueHref]);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground">Skip to content</a>
      <header className="sticky top-0 z-50 border-b border-border/80 bg-background/95 backdrop-blur-xl">
        <div className={cn("site-container flex h-16 items-center justify-between gap-2 sm:h-20", !catalogueHref && "sm:gap-4")}>
          <Link to="/site" aria-label="SAMS home" className={cn("flex shrink-0 items-center gap-3", catalogueHref && "min-h-11")}>
            <span className="h-9 w-20 bg-primary sm:w-28" style={{ mask: 'url("/sams_logo.png") left center / contain no-repeat', WebkitMask: 'url("/sams_logo.png") left center / contain no-repeat' }} />
          </Link>
          {!catalogueHref && (
            <nav aria-label="Main navigation" className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
              <a href="/site#features" className="hover:text-primary">Why SAMS</a>
              <a href="/site#modules" className="hover:text-primary">Platform</a>
              <a href="#support" className="hover:text-primary">Support</a>
            </nav>
          )}
          <div className={cn("flex items-center gap-2 sm:gap-3", catalogueHref && "[&_button]:size-11")}>
            <ModeToggle />
            {catalogueHref ? (
              <Button asChild variant="ghost" className="min-h-11 gap-1 px-2 sm:px-4">
                <Link to={catalogueHref}><ChevronLeft aria-hidden="true" /> Catalogue</Link>
              </Button>
            ) : (
              <>
                <Link to="/login" className="inline-flex min-h-10 items-center gap-1.5 px-1 text-sm font-semibold hover:text-primary sm:px-2">
                  Sign in <ArrowUpRight className="size-4" aria-hidden />
                </Link>
                <details className="relative md:hidden">
                  <summary aria-label="Open navigation" className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg border [&::-webkit-details-marker]:hidden"><Menu className="h-5 w-5" /></summary>
                  <nav aria-label="Mobile navigation" onClick={event => event.currentTarget.closest("details")?.removeAttribute("open")} className="absolute right-0 top-12 grid w-48 gap-1 rounded-xl border bg-popover p-2 text-sm shadow-medium">
                    <a className="rounded-lg p-3 hover:bg-accent" href="/site#features">Why SAMS</a>
                    <a className="rounded-lg p-3 hover:bg-accent" href="/site#modules">Platform</a>
                    <a className="rounded-lg p-3 hover:bg-accent" href="#support">Support</a>
                  </nav>
                </details>
              </>
            )}
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="flex-1">{children}</main>
      {footer ? (
        <footer className="border-t bg-background">{footer}</footer>
      ) : !catalogueHref && (
        <footer id="support" className="border-t bg-card py-9">
          <div className="site-container">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-semibold">Project support</h2>
                <a href="mailto:karthik@samsproject.in" className="mt-1 inline-block text-sm text-muted-foreground hover:text-primary">karthik@samsproject.in</a>
              </div>
              <a href="https://github.com/karthik558/SAMS" className="inline-flex items-center gap-1 text-sm font-medium hover:text-primary">SAMS on GitHub <ArrowUpRight aria-hidden className="size-4" /></a>
            </div>
            <div className="mt-7 flex flex-wrap items-center justify-between gap-5 border-t pt-6 text-xs text-muted-foreground">
              <p>© {new Date().getFullYear()} SAMS Project</p>
              {!information && <InformationLinks />}
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EditorPage({ title, description, onClose, children, actions }: {
  title: string;
  description: string;
  onClose: () => void;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    heading.current?.closest("main")?.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [title]);

  return (
    <section className="editor-page mx-auto max-w-6xl space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 ref={heading} tabIndex={-1} className="heading-xl outline-none">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          <Button type="button" variant="outline" size="icon" aria-label={`Close ${title}`} onClick={onClose}>
            <X aria-hidden />
          </Button>
        </div>
      </header>
      {children}
    </section>
  );
}

import { BookOpen, Cookie, FileText, Scale, ShieldCheck } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

export const informationPages = [
  { path: "/legal", title: "Legal", icon: BookOpen, summary: "Who maintains SAMS and where to ask about your records or the use of project materials." },
  { path: "/cookies", title: "Cookies", icon: Cookie, summary: "What your browser remembers when you use SAMS and how to clear it." },
  { path: "/terms", title: "Terms and conditions", icon: FileText, summary: "Your responsibilities when using a workspace, sharing records or trying the demo." },
  { path: "/competition", title: "Competition", icon: Scale, summary: "Guidance for publishing transparent, independent comparisons of SAMS." },
  { path: "/security", title: "Security", icon: ShieldCheck, summary: "How to protect your account, handle asset data and report a security issue." },
] as const;

export function InformationLinks({ sidebar = false }: { sidebar?: boolean }) {
  return (
    <nav aria-label="Site information" className={sidebar ? "flex flex-wrap gap-1 lg:flex-col" : "flex flex-wrap justify-center gap-x-4 gap-y-2"}>
      {informationPages.map(({ path, title, icon: Icon }) => (
        <NavLink key={path} to={path} className={({isActive}) => cn(
          "transition-colors hover:text-primary",
          sidebar && "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium lg:gap-3 lg:py-3",
          sidebar && isActive && "bg-primary/10 text-primary",
        )}>
          {sidebar && <Icon aria-hidden className="size-4" />}{title}
        </NavLink>
      ))}
    </nav>
  );
}

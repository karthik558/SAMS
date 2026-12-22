import { NavLink } from "react-router-dom";

export const informationPages = [
  { path: "/legal", title: "Legal" },
  { path: "/cookies", title: "Cookies" },
  { path: "/terms", title: "Terms and conditions" },
  { path: "/competition", title: "Competition" },
  { path: "/security", title: "Security" },
] as const;

export function InformationLinks() {
  return (
    <nav aria-label="Site information" className="flex flex-wrap justify-center gap-x-4 gap-y-2">
      {informationPages.map(({ path, title }) => (
        <NavLink key={path} to={path} className="hover:text-primary aria-[current=page]:font-semibold aria-[current=page]:text-foreground">
          {title}
        </NavLink>
      ))}
    </nav>
  );
}

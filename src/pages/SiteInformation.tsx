import { Helmet } from "react-helmet-async";
import { SiteLayout } from "@/components/site/SiteLayout";
import { InformationLinks, type informationPages } from "@/components/site/InformationLinks";

type Page = typeof informationPages[number];

const sections: Record<Page["path"], [string, string][]> = {
  "/legal": [
    ["About SAMS", "SAMS is the Smart Asset Management System. Karthik Lal maintains the project. Organizations can operate their own installations, each with its own administrator."],
    ["Workspace records", "For questions about access to your records, corrections or deletion, contact the organization that manages your workspace. Include the relevant asset ID and leave out sensitive details."],
    ["Project materials", "Check the license and notices that accompany the version you use before copying or distributing code, artwork or documentation. Contact the project if the permitted use is unclear."],
  ],
  "/cookies": [
    ["Cookies and browser storage", "Cookies can travel with requests to a website. Local storage stays in your browser until it is cleared. Session storage normally lasts until you close the tab."],
    ["What SAMS saves", "SAMS uses browser storage for sign-in sessions, display preferences and demo data. The sidebar can store its open or closed state in a cookie named sidebar:state for up to seven days."],
    ["Your controls", "Sign out before leaving a shared device. To remove stored information, open your browser’s site settings, select this site and clear its cookies and site data. This can reset preferences, remove local demo records and require you to sign in again."],
  ],
  "/terms": [
    ["Using your account", "Use only the accounts and workspaces you have permission to access. Keep your sign-in details private and follow your organization’s rules for handling equipment records."],
    ["Managing records", "Verify asset IDs, locations and ownership before saving changes or printing labels. Share reports and exports only with authorized recipients."],
    ["Demo access", "Use sample information in the demo. Avoid entering real staff details, private inventory records or credentials from another service. Demo data may be reset."],
  ],
  "/competition": [
    ["Fair competition", "If you compare SAMS with other products, identify the versions, configurations and tasks you tested. Explain how you measured results so readers can understand the comparison."],
    ["Independent comparisons", "Disclose sponsorships or business relationships that could influence a review. Ask for permission before using a customer’s name, private records or screenshots."],
    ["Reporting concerns", "If a comparison appears misleading or incorrectly implies an endorsement, send the project a link and a brief explanation of the concern."],
  ],
  "/security": [
    ["Protect your account", "Use a unique password, keep recovery codes private and sign out on shared devices. If you suspect someone else has access, reset your password and notify your workspace administrator."],
    ["Handle asset data carefully", "Check the destination of a QR link before signing in. Keep printed labels and exported reports within the intended team. Ask your administrator to review access when responsibilities change."],
    ["Report a security issue", "Email the project privately with the affected page, what happened and when you noticed it. Remove passwords, session tokens and personal or customer information from any screenshots."],
  ],
};

export function SiteInformation({ page }: { page: Page }) {
  return (
    <SiteLayout>
      <Helmet>
        <title>{page.title} | SAMS</title>
        <meta name="description" content={page.summary} />
        <link rel="canonical" href={`https://samsproject.in${page.path}`} />
      </Helmet>
      <div className="site-container grid gap-8 py-8 sm:py-12 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16 lg:py-16">
        <aside className="self-start text-muted-foreground lg:sticky lg:top-28">
          <p className="eyebrow mb-4 hidden pl-3 lg:block">Site information</p>
          <InformationLinks sidebar />
        </aside>
        <article className="min-w-0 max-w-3xl">
          <header className="relative isolate overflow-hidden rounded-2xl border bg-card p-6 sm:p-9">
            <page.icon aria-hidden strokeWidth={1} className="absolute -bottom-10 -right-7 -z-10 size-48 -rotate-12 text-primary/[0.09] sm:size-56" />
            <h1 className="site-heading">{page.title}</h1>
            <p className="site-copy mt-4 max-w-lg sm:pr-10">{page.summary}</p>
          </header>
          <div className="mt-3 divide-y">
            {sections[page.path].map(([heading, text], index) => (
              <section key={heading} className="grid grid-cols-[auto_1fr] gap-4 py-7 sm:gap-7">
                <span aria-hidden className="pt-1 font-mono text-sm font-medium text-primary">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h2 className="text-xl font-semibold tracking-tight">{heading}</h2>
                  <p className="site-copy mt-2">{text}</p>
                </div>
              </section>
            ))}
          </div>
        </article>
      </div>
    </SiteLayout>
  );
}

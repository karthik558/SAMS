import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BarChart3, Compass, LifeBuoy, Package, PlayCircle, Search, Ticket, type LucideIcon } from "lucide-react";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useHelpGuide } from "@/components/help/HelpGuideProvider";
import { usePermissions } from "@/hooks/use-permissions";
import { isDemoMode } from "@/lib/demo";
import type { PermissionAction } from "@/lib/permission-model";

type Topic = {
  title: string;
  description: string;
  resource?: string;
  action?: PermissionAction;
  guide?: string;
  path?: string;
};

const categories: { title: string; icon: LucideIcon; topics: Topic[] }[] = [
  {
    title: "Getting started", icon: Compass, topics: [
      { title: "Find a page or action", description: "Press ⌘K or Ctrl+K to open the command palette.", guide: "command-palette" },
      { title: "Personalize your workspace", description: "Choose a theme, accent color and navigation layout in Settings.", resource: "settings", path: "/settings" },
      { title: "Scan an asset", description: "Open Scan and point your camera at the QR label to find an asset on your phone.", resource: "scan", path: "/scan" },
    ],
  },
  {
    title: "Assets and labels", icon: Package, topics: [
      { title: "Add a new asset", description: "Enter the asset details, choose a property and department, then save.", resource: "assets", action: "create", guide: "add-asset" },
      { title: "Find an asset", description: "Search the catalogue by name or ID. Use filters to narrow the inventory.", resource: "assets", path: "/assets" },
      { title: "Preview and print QR codes", description: "Select a code to preview its label. Use Bulk Print for multiple labels.", resource: "qrcodes", path: "/qr-codes" },
    ],
  },
  {
    title: "Reviews and reports", icon: BarChart3, topics: [
      { title: "Review an approval", description: "Check requested changes before approving or rejecting them.", resource: "approvals", action: "edit", guide: "review-approval" },
      { title: "Generate a report", description: "Choose a report, filter the records and select an export format.", resource: "reports", guide: "generate-report" },
      { title: "Run an audit", description: "Verify the inventory and record discrepancies.", resource: "audit", guide: "perform-audit" },
    ],
  },
  {
    title: "Support and access", icon: LifeBuoy, topics: [
      { title: "Create a support ticket", description: "Describe the issue and follow replies in Tickets.", resource: "tickets", action: "create", guide: "raise-ticket" },
      { title: "Manage user access", description: "Review accounts, roles and department access.", resource: "users", path: "/users" },
      { title: "Check license usage", description: "Review property limits and available capacity.", resource: "license", path: "/license" },
      { title: "Check service status", description: "Open Systems to see the latest service checks.", resource: "status", path: "/status" },
      { title: "Read release notes", description: "Find product updates in the newsletter.", resource: "newsletter", path: "/newsletter" },
    ],
  },
];

export default function Help() {
  const { startGuide } = useHelpGuide();
  const { can, isLoading } = usePermissions();
  const [query, setQuery] = useState("");
  const demo = isDemoMode();
  const prefix = demo ? "/demo" : "";
  const results = categories.map(category => ({
    ...category,
    topics: category.topics.filter(topic => {
      if (demo && (topic.resource === "audit" || topic.resource === "license")) return false;
      if (topic.resource && !can(topic.resource, topic.action)) return false;
      return [category.title, topic.title, topic.description].join(" ").toLowerCase().includes(query.trim().toLowerCase());
    }),
  })).filter(category => category.topics.length);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Dashboard", to: "/" }, { label: "Help Center" }]} />
      <div className="page-intro">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="heading-xl">Help Center</h1>
            <p className="mt-2 text-muted-foreground">Start a guided walkthrough or open a page directly.</p>
          </div>
          {can("tickets") && <Button asChild><Link to={prefix + "/tickets"}><Ticket /> Open Tickets</Link></Button>}
        </div>
        <div className="relative mt-5 max-w-xl">
          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
          <Input type="search" className="bg-background pl-10" aria-label="Search help" placeholder="Search topics and guides…" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
      </div>
      {!results.length && !isLoading && (
        <Card className="space-y-3 p-6 text-center" role="status">
          <p>No matching topics. Try a shorter search.</p>
          <Button variant="outline" onClick={() => setQuery("")}>Clear search</Button>
        </Card>
      )}
      <div className="grid items-start gap-5 xl:grid-cols-2">
        {results.map(({ title, icon: Icon, topics }) => (
          <Card key={title} className="px-4 sm:px-6">
            <h2 className="flex items-center gap-2 border-b py-4 text-lg font-semibold"><Icon className="size-5 text-primary" />{title}</h2>
            <ul className="divide-y">
              {topics.map(topic => (
                <li key={topic.title} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-sm font-semibold">{topic.title}</h3>
                    <p className="mt-1 text-sm leading-5 text-muted-foreground">{topic.description}</p>
                  </div>
                  {topic.guide && <Button size="sm" variant="outline" aria-label={`Guide: ${topic.title}`} onClick={() => startGuide(topic.guide!)}><PlayCircle /> Guide</Button>}
                  {topic.path && <Button asChild size="sm" variant="ghost"><Link aria-label={`Open: ${topic.title}`} to={prefix + topic.path}>Open <ArrowUpRight /></Link></Button>}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}

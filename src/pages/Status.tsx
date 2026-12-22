import { AlertTriangle, CheckCircle2, CircleHelp, CircleX, RefreshCw } from "lucide-react";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import PageHeader from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useSystemStatus, statusLabels, type ServiceStatus } from "@/hooks/useSystemStatus";
import { cn } from "@/lib/utils";

const states = {
  operational: { icon: CheckCircle2, tone: "bg-success/10 text-success", summary: "All checks passed" },
  degraded: { icon: AlertTriangle, tone: "bg-warning/10 text-warning", summary: "Some requests failed" },
  outage: { icon: CircleX, tone: "bg-destructive/10 text-destructive", summary: "Service outage" },
  unknown: { icon: CircleHelp, tone: "bg-muted text-muted-foreground", summary: "Some checks are unavailable" },
  checking: { icon: RefreshCw, tone: "bg-accent text-accent-foreground", summary: "Checking services" },
} satisfies Record<ServiceStatus, { icon: typeof RefreshCw; tone: string; summary: string }>;

export default function Status() {
  const { services, checking, checkServices, overallStatus, lastChecked } = useSystemStatus();
  const healthy = services.filter(service => service.status === "operational").length;
  const measured = services.flatMap(service => service.latency === null ? [] : [service.latency]);
  const overall = states[overallStatus];

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Dashboard", to: "/" }, { label: "System Status" }]} />
      <PageHeader
        className="page-intro"
        title="System Status"
        description="Connectivity checks for your current session refresh every minute."
        actions={
          <Button onClick={checkServices} disabled={checking}>
            <RefreshCw aria-hidden className={cn(checking && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div role="status" className="flex items-center gap-3 p-4 sm:px-6">
          <span className={cn("rounded-full p-2", overall.tone)}>
            <overall.icon aria-hidden className={cn("h-5 w-5", overallStatus === "checking" && "animate-spin")} />
          </span>
          <h2 className="text-lg font-semibold">{overall.summary}</h2>
        </div>
        <dl className="status-metrics grid gap-4 border-t bg-muted/40 p-4 tabular-nums sm:px-6">
          {[
            ["Checks passed", lastChecked ? `${healthy} of ${services.length}` : "—"],
            ["Slowest successful request", measured.length ? `${Math.max(...measured)} ms` : "—"],
            ["Last checked", lastChecked?.toLocaleTimeString() ?? "—"],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 sm:block">
              <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
              <dd className="font-semibold sm:mt-1 sm:text-xl">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card>
        <h2 className="border-b px-4 py-4 font-semibold sm:px-6">Service checks</h2>
        <ul className="divide-y">
          {services.map(service => {
            const state = states[service.status];
            return (
              <li key={service.id} className="status-row grid items-center gap-3 p-4 sm:px-6 sm:py-5">
                <div className="flex items-start gap-3">
                  <span className="rounded-lg bg-muted p-2.5 text-muted-foreground">
                    <service.icon aria-hidden className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold tracking-normal">{service.name}</h3>
                    <p className="mt-0.5 text-sm text-muted-foreground">{service.description}</p>
                    {service.status !== "operational" && service.status !== "checking" && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {lastChecked ? service.detail : "No result received. Refresh to try again."}
                      </p>
                    )}
                  </div>
                </div>
                <div className="status-result flex items-center justify-between gap-3 pl-[3.25rem]">
                  <span className="text-sm tabular-nums text-muted-foreground">
                    <span className="sr-only">Response time </span>
                    {service.latency === null ? "—" : `${service.latency} ms`}
                  </span>
                  <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", state.tone)}>
                    <state.icon aria-hidden className={cn("h-3.5 w-3.5", service.status === "checking" && "animate-spin")} />
                    {statusLabels[service.status]}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
      <p className="text-xs leading-5 text-muted-foreground">
        These checks cover this session only. They don’t measure historical uptime, provider incidents, deployment health or storage administration.
      </p>
    </div>
  );
}

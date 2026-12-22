import { ArrowRight, ArrowUpRight, Package, QrCode, ClipboardCheck, Building2, Ticket, BarChart3, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { SiteLayout } from "@/components/site/SiteLayout";

const BaseUrl = "https://samsproject.in";
const HeroDescription =
  "SAMS centralizes the entire asset lifecycle with QR-enabled tracking, collaborative workflows, and audit-ready reporting in a responsive, open-source platform.";

const structuredData = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "SAMS — Smart Asset Management System",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  url: BaseUrl,
  description: HeroDescription,
  image: `${BaseUrl}/sams_logo.png`,
  offers: {
    "@type": "Offer",
    price: "0.00",
    priceCurrency: "USD",
    availability: "https://schema.org/InStock",
  },
  author: {
    "@type": "Person",
    name: "Karthik Lal",
    email: "mailto:karthik@samsproject.in",
  },
  publisher: {
    "@type": "Organization",
    name: "SAMS Project",
    url: BaseUrl,
  },
};

export default function Website() {
  return (
    <SiteLayout>
      <Helmet>
        <title>SAMS — Smart Asset Management System</title>
        <meta name="description" content={HeroDescription} />
        <meta
          name="keywords"
          content="asset management software, qr code asset tracking, supabase asset system, equipment tracking, facilities management, audit-ready reporting, open source asset platform"
        />
        <meta name="author" content="Karthik Lal" />
        <link rel="canonical" href={BaseUrl} />
        <meta property="og:title" content="SAMS — Smart Asset Management System" />
        <meta property="og:description" content={HeroDescription} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={BaseUrl} />
        <meta property="og:image" content={`${BaseUrl}/sams_logo.png`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="SAMS — Smart Asset Management System" />
        <meta name="twitter:description" content={HeroDescription} />
        <meta name="twitter:image" content={`${BaseUrl}/sams_logo.png`} />
        <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      </Helmet>

      <section id="overview" className="site-container py-16 sm:py-24 lg:py-28">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Asset management for your team
          </h1>
          <p className="site-copy mx-auto mt-5 max-w-xl text-balance sm:text-lg">
            Track equipment across locations, scan QR labels and manage maintenance requests in one place.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild><Link to="/demo/login">Try the demo <ArrowRight /></Link></Button>
            <Button asChild variant="outline"><Link to="/login">Sign in</Link></Button>
          </div>
        </div>
      </section>

      <section id="features" className="scroll-mt-20 border-y bg-card py-12 sm:py-16">
        <div className="site-container">
          <h2 className="mb-8 text-2xl font-semibold tracking-tight sm:text-3xl">Why SAMS</h2>
          <div className="grid gap-8 md:grid-cols-3 md:gap-10">
            {[
              { n: "01", title: "A shared inventory", text: "Keep asset details, properties, and ownership together. Spend less time piecing information across spreadsheets." },
              { n: "02", title: "On-site scanning", text: "Generate QR labels and scan assets on location. Bring the right record to your team when they need it." },
              { n: "03", title: "Maintenance history", text: "Connect maintenance tickets, approvals, and audits. Keep every request visible from the first report to resolution." },
            ].map(({ n, title, text }) => <div key={n} className="border-t pt-5"><p className="mb-3 font-mono text-xs text-muted-foreground">{n}</p><h3 className="text-xl font-semibold tracking-tight">{title}</h3><p className="site-copy mt-3 text-sm">{text}</p></div>)}
          </div>
        </div>
      </section>

      <section id="modules" className="site-container scroll-mt-20 py-16 sm:py-24">
        <p className="eyebrow mb-3">One connected platform</p>
        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><h2 className="site-heading">A place for every<br />part of the process.</h2><a href="#demo" className="inline-flex items-center gap-2 text-sm font-medium text-primary">See it in action <ArrowUpRight className="h-4 w-4" /></a></div>
        <div className="grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Package, title: "Asset registry", text: "Organize asset records, manage bulk imports, and keep lifecycle details in view." },
            { icon: Building2, title: "Properties & locations", text: "Structure your inventory around the places and departments that use it." },
            { icon: QrCode, title: "QR labels & scanning", text: "Create, download, and print labels that connect directly to asset records." },
            { icon: ClipboardCheck, title: "Audits & approvals", text: "Coordinate verification and review asset changes with role-based workflows." },
            { icon: Ticket, title: "Maintenance & tickets", text: "Capture issues, assign work, and follow requests through to completion." },
            { icon: BarChart3, title: "Reports & insights", text: "Understand asset distribution and export the information your team needs." },
          ].map(({ icon: Icon, title, text }) => <div key={title} className="bg-card p-7 sm:p-8"><Icon className="mb-6 h-6 w-6 text-primary" strokeWidth={1.5} /><h3 className="text-base font-semibold">{title}</h3><p className="mt-3 text-sm leading-6 text-muted-foreground">{text}</p></div>)}
        </div>
      </section>

      <section id="demo" className="site-container scroll-mt-20 pb-16 sm:pb-24">
        <div className="grid gap-10 rounded-3xl border border-primary/20 bg-primary/[0.06] p-7 sm:p-12 lg:grid-cols-[1.2fr,1fr] lg:gap-20">
          <div><p className="eyebrow mb-4">Take a look around</p><h2 className="site-heading">Meet your next<br />everyday workspace.</h2><p className="site-copy mt-5 max-w-md">Explore SAMS with sample data in a separate demo environment. Your first look is just a sign-in away.</p><div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><Check className="h-4 w-4 text-primary" /> Prefilled credentials. No setup needed.</div></div>
          <div className="self-center rounded-2xl border bg-card p-6 shadow-soft"><h3 className="font-semibold">Your demo access</h3><dl className="my-5 divide-y rounded-lg border bg-background px-4 text-sm"><div className="flex flex-wrap justify-between gap-2 py-3"><dt className="text-muted-foreground">Email</dt><dd className="font-mono">demo@demo.com</dd></div><div className="flex flex-wrap justify-between gap-2 py-3"><dt className="text-muted-foreground">Password</dt><dd className="font-mono">demo@123</dd></div></dl><Button asChild className="w-full" size="lg"><Link to="/demo/login">Enter the demo <ArrowRight /></Link></Button></div>
        </div>
      </section>

      <section id="support" className="scroll-mt-20 border-t bg-card py-12 sm:py-16"><div className="site-container grid gap-8 md:grid-cols-2"><div><p className="eyebrow mb-3">Built in the open</p><h2 className="text-2xl font-semibold tracking-tight">Your operations. Your way.</h2><p className="site-copy mt-4 max-w-lg text-sm">SAMS is an open-source project. Explore the code, share feedback, or help shape what comes next on <a href="https://github.com/karthik558/SAMS" className="text-primary underline underline-offset-4">GitHub</a>.</p></div><div className="md:border-l md:pl-10"><h3 className="font-semibold">A little help getting started?</h3><p className="site-copy mt-3 text-sm">Get in touch for a walkthrough or implementation planning.</p><a href="mailto:karthik@samsproject.in" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary">karthik@samsproject.in <ArrowUpRight className="h-4 w-4" /></a></div></div></section>
    </SiteLayout>
  );
}

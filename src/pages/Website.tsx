import { ArrowRight, Package, ScanLine, ClipboardCheck, Building2, Ticket, BarChart3 } from "lucide-react";
import { Workstation } from "@/components/site/Workstation";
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

      <section id="overview" className="site-container grid items-center gap-8 py-10 sm:py-14 md:grid-cols-2 lg:gap-10">
        <div className="max-w-xl">
          <p className="eyebrow flex items-center gap-3"><span className="h-px w-8 bg-primary" /> Asset management</p>
          <h1 className="mt-5 text-balance text-4xl font-semibold leading-[1.08] tracking-[-0.04em] sm:text-5xl lg:text-6xl xl:text-[4.25rem]">
            Know where every asset belongs.
          </h1>
          <p className="site-copy mt-5 max-w-md sm:text-lg sm:leading-8">
            Track equipment across locations, scan QR labels and follow repairs from the first ticket to the final check.
          </p>
          <Button asChild className="mt-7"><Link id="demo" to="/demo/login">Explore the demo <ArrowRight /></Link></Button>
        </div>
        <div className="mx-auto w-full max-w-lg lg:max-w-none"><Workstation /></div>
      </section>

      <section id="features" className="scroll-mt-20 border-y bg-card">
        <div className="site-container grid divide-y py-6 md:grid-cols-3 md:divide-x md:divide-y-0 md:py-12">
          {[
            { icon: Package, title: "Register equipment", text: "Add one item or import a spreadsheet with serial numbers, locations and owners." },
            { icon: ScanLine, title: "Scan on site", text: "Print a QR label. Scan it with a phone to check the record or open a service ticket." },
            { icon: ClipboardCheck, title: "Verify inventory", text: "Compare records with what’s on site and flag differences for review." },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="py-6 md:px-7 md:py-0 md:first:pl-0 md:last:pr-0 lg:px-10">
              <Icon className="mb-4 size-7 text-primary" strokeWidth={1.6} />
              <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="modules" className="site-container grid scroll-mt-20 gap-8 py-14 md:grid-cols-[2fr_3fr] md:gap-16 md:py-20">
        <div>
          <p className="eyebrow mb-4">Platform</p>
          <h2 className="site-heading">One record across teams</h2>
          <p className="site-copy mt-4 max-w-sm">Facilities, support and finance can work from the same asset history.</p>
        </div>
        <dl className="divide-y border-y">
          {[
            { icon: Building2, title: "Properties and departments", text: "Assign equipment to a location and control who can update it." },
            { icon: Ticket, title: "Maintenance and approvals", text: "Track repairs and review changes before they reach the catalogue." },
            { icon: BarChart3, title: "Reports and exports", text: "Filter by property, status or date to prepare an inventory report." },
          ].map(({icon: Icon, title, text}) => (
            <div key={title} className="relative py-5 pl-10">
              <Icon className="absolute left-0 top-6 size-5 text-muted-foreground" />
              <dt className="font-semibold">{title}</dt>
              <dd className="mt-1 text-sm leading-6 text-muted-foreground">{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </SiteLayout>
  );
}

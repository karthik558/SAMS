import { ArrowLeft } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Workstation } from "@/components/site/Workstation";
import { Button } from "@/components/ui/button";
import { isDemoMode } from "@/lib/demo";

export default function NotFound({ code = 404 }: { code?: 400 | 404 }) {
  const demo = isDemoMode();
  const title = code === 400 ? "Invalid request" : "Page not found";
  const content = (
    <section className="site-container grid items-center gap-8 py-12 sm:py-16 md:grid-cols-2 lg:gap-14 lg:py-24">
      <Helmet>
        <title>{title} | SAMS</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div>
        <p className="eyebrow flex items-center gap-3"><span className="h-px w-8 bg-primary" /> Error {code}</p>
        <h1 className="site-heading mt-4">{title}</h1>
        <p className="site-copy mt-4 max-w-sm">
          {code === 400
            ? "SAMS couldn’t read this request. Check the address or open the original link again."
            : "This page may have moved. Check the address or return to SAMS to find what you need."}
        </p>
        <Button asChild className="mt-7">
          <Link to={demo ? "/demo" : "/site"}><ArrowLeft /> {demo ? "Back to dashboard" : "Back to home"}</Link>
        </Button>
      </div>
      <div className="mx-auto w-full max-w-md"><Workstation error={code} /></div>
    </section>
  );
  return demo ? content : <SiteLayout>{content}</SiteLayout>;
}

import { ArrowLeft } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { isDemoMode } from "@/lib/demo";

export default function NotFound() {
  const demo = isDemoMode();
  const content = (
    <section className="mx-auto max-w-xl px-5 py-20 text-center sm:py-28">
      <Helmet>
        <title>Page not found | SAMS</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <p className="text-lg font-semibold text-primary">404</p>
      <h1 className="site-heading mt-3">Page not found</h1>
      <p className="site-copy mt-4">The link may be outdated or the address may be incorrect.</p>
      <Button asChild className="mt-7">
        <Link to={demo ? "/demo" : "/site"}><ArrowLeft /> {demo ? "Back to dashboard" : "Back to home"}</Link>
      </Button>
    </section>
  );
  return demo ? content : <SiteLayout>{content}</SiteLayout>;
}

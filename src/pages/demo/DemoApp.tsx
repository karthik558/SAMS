import { Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import Index from "@/pages/Index";
import Assets from "@/pages/Assets";
import Properties from "@/pages/Properties";
import QRCodes from "@/pages/QRCodes";
import Approvals from "@/pages/Approvals";
import Tickets from "@/pages/Tickets";
import Reports from "@/pages/Reports";
import Users from "@/pages/Users";
import Help from "@/pages/Help";
import Status from "@/pages/Status";
import Settings from "@/pages/Settings";
import NotFound from "@/pages/NotFound";
import Newsletter from "@/pages/Newsletter";
import Scan from "@/pages/Scan";
import { demoAuthKeys } from "@/lib/demo";

function DemoRequireAuth({ children }: { children: React.ReactNode }) {
  let authed = false;
  try { authed = Boolean(sessionStorage.getItem(demoAuthKeys().current)); } catch {}
  if (!authed) return <Navigate to="/demo/login" replace />;
  return <>{children}</>;
}

export default function DemoAppRouter() {
  return (
    <DemoRequireAuth>
      <Layout>
        <Routes>
          <Route index element={<Index />} />
          <Route path="assets" element={<Assets />} />
          <Route path="scan" element={<Scan />} />
          <Route path="properties" element={<Properties />} />
          <Route path="qr-codes" element={<QRCodes />} />
          <Route path="reports" element={<Reports />} />
          {/* Explicitly block Audit and License pages in demo */}
          <Route path="audit" element={<Navigate to="/demo" replace />} />
          <Route path="license" element={<Navigate to="/demo" replace />} />
          <Route path="approvals" element={<Approvals />} />
          <Route path="tickets" element={<Tickets />} />
          <Route path="newsletter" element={<Newsletter />} />
          <Route path="users" element={<Users />} />
          <Route path="help" element={<Help />} />
          <Route path="status" element={<Status />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </DemoRequireAuth>
  );
}

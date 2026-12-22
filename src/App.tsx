import { clearCache } from "@/lib/data-cache";
import { Fragment, useEffect, useState } from "react";
import { getAuthenticatedUser } from "@/services/auth";
import { hasSupabaseEnv, supabase } from "@/lib/supabaseClient";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import Index from "./pages/Index";
import Assets from "./pages/Assets";
import Properties from "./pages/Properties";
import QRCodes from "./pages/QRCodes";
import Approvals from "./pages/Approvals";
import Tickets from "./pages/Tickets";
import Reports from "./pages/Reports";
import Audit from "./pages/Audit";
import Users from "./pages/Users";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import DemoLogin from "./pages/demo/DemoLogin";
import DemoAppRouter from "./pages/demo/DemoApp";
import AssetDetails from "./pages/AssetDetails";
import Scan from "./pages/Scan";
import { SiteInformation } from "./pages/SiteInformation";
import { informationPages } from "./components/site/InformationLinks";
import Website from "./pages/Website";
import Newsletter from "./pages/Newsletter";
import Status from "@/pages/Status";
import LicensePage from "./pages/License";
import Help from "./pages/Help";
// SingleDeviceGuard removed per user request
import { isDemoMode } from "@/lib/demo";
import RequireView from "@/components/session/RequireView";
import { ConfirmProvider } from "@/components/common/ConfirmDialog";
import { ConnectionStatus } from "@/components/common/ConnectionStatus";
import { ThemeInitializer } from "@/components/common/ThemeInitializer";
import StartupReady from "@/components/common/StartupReady";

function RequireAuth({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const demo = isDemoMode();
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [principal, setPrincipal] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      if (demo) {
        setAuthed(Boolean(sessionStorage.getItem("demo_current_user_id")));
        return;
      }
      try {
        const user = await getAuthenticatedUser();
        if (cancelled) return;
        if (localStorage.getItem("current_user_id") !== (user?.id || null)) { clearCache(); queryClient.clear(); }
        setPrincipal(user?.id || null);
        if (user) {
          localStorage.setItem("current_user_id", user.id);
          localStorage.setItem("auth_user", JSON.stringify(user));
        } else {
          localStorage.removeItem("current_user_id");
          localStorage.removeItem("auth_user");
        }
        setAuthed(Boolean(user));
      } catch { if (!cancelled) setAuthed(false); }
    };
    void refresh();
    const subscription = !demo && hasSupabaseEnv
      ? supabase.auth.onAuthStateChange(() => { void Promise.resolve().then(refresh); }).data.subscription
      : null;
    return () => { cancelled = true; subscription?.unsubscribe(); };
  }, [demo, location.pathname]);
  if (authed === null) return null;

  if (!authed) {
    if (location.pathname === "/") {
      return <Navigate to="/site" replace />;
    }
    return <Navigate to={isDemoMode() ? "/demo/login" : "/login"} state={{ from: location.pathname + location.search }} replace />;
  }
  return <Fragment key={principal}>{children}</Fragment>;
}

function RoleGate({ roles, children }: { roles: string[]; children: React.ReactNode }) {
  let role = "";
  try {
    const raw = localStorage.getItem("auth_user");
    role = raw ? (JSON.parse(raw).role || "") : "";
  } catch {}
  const r = (role || "").toLowerCase();
  if (!roles.map(s => s.toLowerCase()).includes(r)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function isAuthenticated() {
  try {
    return isDemoMode()
      ? Boolean(sessionStorage.getItem("demo_current_user_id"))
      : Boolean(localStorage.getItem("current_user_id"));
  } catch {
    return false;
  }
}

function AppShell() {
  return (
    <RequireAuth>
      <Layout>
        <Outlet />
      </Layout>
    </RequireAuth>
  );
}

const queryClient = new QueryClient();

function StandalonePage() {
  return (
    <>
      <StartupReady />
      <Outlet />
    </>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
  {/* SingleDeviceGuard removed */}
      <BrowserRouter>
        <ThemeInitializer />
        <ConfirmProvider>
        <Routes>
          <Route element={<StandalonePage />}>
            <Route path="/site" element={<Website />} />
            {informationPages.map(page => (
              <Route key={page.path} path={page.path} element={<SiteInformation page={page} />} />
            ))}
            <Route path="/400" element={<NotFound code={400} />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route element={<><ConnectionStatus /><Outlet /></>}>
            <Route element={<StandalonePage />}>
              <Route path="/login" element={<Login />} />
              <Route path="/demo/login" element={<DemoLogin />} />
            </Route>
            {/* Demo isolated routes */}
            <Route path="/demo/*" element={<DemoAppRouter />} />
            <Route path="/assets/:id" element={<RequireAuth><RequireView page="assets" standalone><AssetDetails /></RequireView></RequireAuth>} />
            <Route path="/demo/assets/:id" element={<RequireAuth><RequireView page="assets" standalone><AssetDetails /></RequireView></RequireAuth>} />
            <Route element={<AppShell />}>
              <Route path="/" element={<RequireView page="dashboard"><Index /></RequireView>} />
              <Route path="/assets" element={<RequireView page="assets"><Assets /></RequireView>} />
              <Route path="/properties" element={<RequireView page="properties"><Properties /></RequireView>} />
              <Route path="/qr-codes" element={<RequireView page="qrcodes"><QRCodes /></RequireView>} />
              <Route path="/scan" element={<RequireView page="scan"><Scan /></RequireView>} />
              <Route path="/approvals" element={<RequireView page="approvals"><Approvals /></RequireView>} />
              <Route path="/tickets" element={<RequireView page="tickets"><Tickets /></RequireView>} />
              <Route path="/newsletter" element={<RequireView page="newsletter"><Newsletter /></RequireView>} />
              <Route path="/help" element={<RequireView page="help"><Help /></RequireView>} />
              <Route path="/reports" element={<RequireView page="reports"><Reports /></RequireView>} />
              <Route path="/audit" element={<RequireView page="audit"><Audit /></RequireView>} />
              <Route path="/users" element={<RequireView page="users"><Users /></RequireView>} />
              <Route path="/settings" element={<RequireView page="settings"><Settings /></RequireView>} />
              <Route path="/status" element={<RequireView page="status"><Status /></RequireView>} />
              <Route path="/license" element={<RoleGate roles={['admin']}><LicensePage /></RoleGate>} />
            </Route>
          </Route>
        </Routes>
        </ConfirmProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

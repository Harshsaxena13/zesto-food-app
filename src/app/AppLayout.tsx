import { Suspense } from "react";
import { Outlet, ScrollRestoration, useLocation } from "react-router";
import FooterBody from "../components/FooterBody";
import AssistantLauncher from "../features/assistant/AssistantLauncher";
import HeaderBody from "../components/HeaderBody";
import InstallPrompt from "../pwa/InstallPrompt";
import { useOnline } from "../pwa/online";
import pwa from "../pwa/Pwa.module.css";
import PageSkeleton from "./PageSkeleton";

export default function AppLayout() {
  const { pathname } = useLocation();
  const online = useOnline();

  return (
    <div>
      <HeaderBody />
      {!online && (
        <p className={pwa.banner} role="status">
          You're offline. Showing what's saved on this device.
        </p>
      )}
      <main>
        {/* Keyed by path so the skeleton shows while each lazy page loads,
            instead of the previous page lingering during the transition. */}
        <Suspense key={pathname} fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
      <FooterBody />
      {/* Outside the routes: the conversation stays open across pages. */}
      <AssistantLauncher />
      {pathname === "/" && !__DESKTOP__ && <InstallPrompt />}
      <ScrollRestoration />
    </div>
  );
}

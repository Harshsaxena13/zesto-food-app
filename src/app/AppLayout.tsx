import { Suspense, type ReactNode } from "react";
import { Outlet, ScrollRestoration, useLocation } from "react-router";
import FooterBody from "../components/FooterBody";
import HeaderBody from "../components/HeaderBody";
import PageSkeleton from "./PageSkeleton";
import styles from "./AppLayout.module.css";

interface AppLayoutProps {
  /** Floating assistant button, pinned bottom-right on every page. */
  assistant?: ReactNode;
}

export default function AppLayout({ assistant }: AppLayoutProps) {
  const { pathname } = useLocation();

  return (
    <div>
      <HeaderBody />
      <main>
        {/* Keyed by path so the skeleton shows while each lazy page loads,
            instead of the previous page lingering during the transition. */}
        <Suspense key={pathname} fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
      <FooterBody />
      {assistant && <div className={styles.assistant}>{assistant}</div>}
      <ScrollRestoration />
    </div>
  );
}

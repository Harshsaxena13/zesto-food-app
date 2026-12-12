import { Navigate, Outlet, useLocation } from "react-router";
import PageSkeleton from "../../app/PageSkeleton";
import ErrorState from "../../components/ui/ErrorState";
import OfflinePage from "../../pwa/OfflinePage";
import { useOnline } from "../../pwa/online";
import { type AuthRedirectState, useAuth } from "./authContext";
import styles from "./RequireAuth.module.css";

/** Route guard: renders the child route for a signed-in user, else sends them to log in and back. */
export default function RequireAuth() {
  const { status, error, retry } = useAuth();
  const { pathname, search, hash } = useLocation();
  const online = useOnline();
  // Everything behind sign-in (checkout, orders, account) needs the network.
  if (!online) return <OfflinePage />;

  switch (status) {
    case "loading":
      return <PageSkeleton />;
    case "error":
      return (
        <div className={styles.page}>
          <ErrorState title="We couldn't check that you're signed in" error={error} onRetry={retry} />
        </div>
      );
    case "signedOut":
      return <Navigate to="/login" replace state={{ from: pathname + search + hash } satisfies AuthRedirectState} />;
    case "signedIn":
      return <Outlet />;
  }
}

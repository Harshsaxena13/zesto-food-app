import { useRouteError } from "react-router";
import SimplePage from "../components/SimplePage";
import Button from "../components/ui/Button";
import OfflinePage from "./OfflinePage";
import { useOnline } from "./online";

/** A page that failed to load or render. Offline, that's nearly always the network, so say so. */
export default function RouteError() {
  const error = useRouteError();
  const online = useOnline();
  if (!online) return <OfflinePage />;
  console.error(error);
  return (
    <SimplePage eyebrow="Something went wrong" title="This page didn't load" description="It may be a hiccup on our side. Reloading usually fixes it.">
      <Button onClick={() => window.location.reload()}>Reload</Button>
    </SimplePage>
  );
}

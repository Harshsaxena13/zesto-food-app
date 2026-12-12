import { useEffect, useRef } from "react";
import { useAuth } from "../auth/authContext";
import { startCartSync } from "./serverSync";
import { useCartStore } from "./cartStore";

/** Syncs the cart with the server while someone is signed in. Renders nothing. */
export default function CartSync() {
  const { status } = useAuth();
  const previous = useRef(status);

  useEffect(() => {
    const was = previous.current;
    previous.current = status;
    // The cart now lives with the account, so don't leave it for the next person on this device.
    if (was === "signedIn" && status === "signedOut") useCartStore.getState().clear();
  }, [status]);

  useEffect(() => (status === "signedIn" ? startCartSync() : undefined), [status]);

  return null;
}

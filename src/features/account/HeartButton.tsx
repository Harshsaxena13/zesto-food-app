import type { FavoriteKind } from "@zesto/shared";
import { useLocation, useNavigate } from "react-router";
import { toast } from "../../components/toast/toastStore";
import { cx } from "../../lib/cx";
import { type AuthRedirectState, useAuth } from "../auth/authContext";
import { useFavoriteIds, useToggleFavorite } from "./api";
import styles from "./HeartButton.module.css";

interface HeartButtonProps {
  kind: FavoriteKind;
  id: string;
  /** What's being saved, for the button's label. */
  name: string;
  className?: string;
}

/**
 * Saves a restaurant or dish to favourites. A toggle button: its label stays the same and
 * aria-pressed says whether it's saved. Signed out, it asks you to sign in and brings you back.
 */
export default function HeartButton({ kind, id, name, className }: HeartButtonProps) {
  const { status } = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const ids = useFavoriteIds();
  const toggle = useToggleFavorite();
  const saved = ids.data?.[kind].includes(id) ?? false;

  const onClick = () => {
    if (status !== "signedIn") {
      toast.success("Sign in to save your favourites.");
      navigate("/login", { state: { from: pathname + search } satisfies AuthRedirectState });
      return;
    }
    toggle.mutate({ kind, id, save: !saved });
  };

  return (
    <button
      type="button"
      className={cx(styles.heart, saved && styles.saved, className)}
      aria-pressed={saved}
      aria-label={`Save ${name} to favourites`}
      onClick={onClick}
    >
      <span aria-hidden="true">{saved ? "❤️" : "🤍"}</span>
    </button>
  );
}

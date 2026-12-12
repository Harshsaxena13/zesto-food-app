import { useState } from "react";
import { useNavigate } from "react-router";
import PageSkeleton from "../../app/PageSkeleton";
import { errorMessage } from "../../api/client";
import { toast } from "../../components/toast/toastStore";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import { firstName } from "../../lib/format";
import { useProfile } from "../account/api";
import { useAuth } from "../auth/authContext";
import AddressBook from "./AddressBook";
import DietPrefsForm from "./DietPrefsForm";
import PersonalInfo from "./PersonalInfo";
import styles from "./Profile.module.css";

const memberSince = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" });

export default function ProfilePage() {
  const profile = useProfile();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  if (profile.isPending) return <PageSkeleton />;
  if (profile.isError) {
    return (
      <div className={styles.page}>
        <ErrorState title="Couldn't load your profile" error={profile.error} onRetry={() => profile.refetch()} retrying={profile.isFetching} />
      </div>
    );
  }

  const me = profile.data;
  const signOut = async () => {
    setSigningOut(true);
    try {
      await logout();
      // Synchronously, so home is on screen before the guard on this page sees the signed-out user
      // and sends them to the login form instead.
      navigate("/", { replace: true, flushSync: true });
      toast.success("You've signed out.");
    } catch (err) {
      toast.error(errorMessage(err, "We couldn't sign you out. Please try again."));
      setSigningOut(false);
    }
  };

  return (
    <div className={styles.page}>
      <title>Your profile · Zesto</title>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Your account</p>
        <h1 className={styles.title}>Hi, {firstName(me.name)}</h1>
        <p className={styles.lead}>
          {me.email} · Member since {memberSince.format(new Date(me.createdAt))}
        </p>
      </header>

      {/* Keyed so the forms start from the saved values after each save. */}
      <PersonalInfo key={`${me.name}|${me.phone ?? ""}`} profile={me} />
      <AddressBook />
      <DietPrefsForm key={JSON.stringify(me.dietPrefs)} prefs={me.dietPrefs} />

      <Button variant="ghost" className={styles.signOut} onClick={signOut} disabled={signingOut}>
        {signingOut ? "Signing out…" : "Sign out"}
      </Button>
    </div>
  );
}

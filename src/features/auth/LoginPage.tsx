import { zodResolver } from "@hookform/resolvers/zod";
import { LoginSchema } from "@zesto/shared";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation } from "react-router";
import { errorMessage } from "../../api/client";
import { toast } from "../../components/toast/toastStore";
import Button from "../../components/ui/Button";
import TextField from "../../components/ui/TextField";
import { firstName } from "../../lib/format";
import { redirectTarget, useAuth } from "./authContext";
import styles from "./AuthForm.module.css";

export default function LoginPage() {
  const { status, login } = useAuth();
  const location = useLocation();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(LoginSchema),
    defaultValues: { email: "", password: "" },
  });

  // Also how a successful sign-in leaves this page: the user appears and this sends them on.
  if (status === "signedIn") return <Navigate to={redirectTarget(location.state)} replace />;

  const onSubmit = handleSubmit(async (values) => {
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${firstName(user.name)}!`);
    } catch (err) {
      toast.error(errorMessage(err, "We couldn't sign you in. Please try again."));
    }
  });

  return (
    <section className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>Welcome back</h1>
        <p className={styles.subtitle}>Sign in to see your orders, saved addresses and favourites.</p>

        <form className={styles.form} onSubmit={onSubmit} noValidate>
          <TextField
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />
          <TextField
            label="Password"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register("password")}
          />
          <Button type="submit" size="lg" className={styles.submit} disabled={isSubmitting}>
            {isSubmitting ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <p className={styles.switch}>
          New to Zesto?{" "}
          <Link to="/signup" state={location.state} replace>
            Create an account
          </Link>
        </p>
      </div>
    </section>
  );
}

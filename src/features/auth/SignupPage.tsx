import { zodResolver } from "@hookform/resolvers/zod";
import { SignupSchema } from "@zesto/shared";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation } from "react-router";
import { ApiError, errorMessage } from "../../api/client";
import { toast } from "../../components/toast/toastStore";
import Button from "../../components/ui/Button";
import TextField from "../../components/ui/TextField";
import { firstName } from "../../lib/format";
import { redirectTarget, useAuth } from "./authContext";
import styles from "./AuthForm.module.css";

export default function SignupPage() {
  const { status, signup } = useAuth();
  const location = useLocation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(SignupSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  if (status === "signedIn") return <Navigate to={redirectTarget(location.state)} replace />;

  const onSubmit = handleSubmit(async (values) => {
    try {
      const user = await signup(values);
      toast.success(`Welcome to Zesto, ${firstName(user.name)}!`);
    } catch (err) {
      if (err instanceof ApiError && err.code === "CONFLICT") {
        setError("email", { message: err.message }, { shouldFocus: true });
      }
      toast.error(errorMessage(err, "We couldn't create your account. Please try again."));
    }
  });

  return (
    <section className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>Create your account</h1>
        <p className={styles.subtitle}>Join Zesto to order faster and unlock member-only deals.</p>

        <form className={styles.form} onSubmit={onSubmit} noValidate>
          <TextField label="Name" autoComplete="name" error={errors.name?.message} {...register("name")} />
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
            autoComplete="new-password"
            hint="At least 8 characters"
            error={errors.password?.message}
            {...register("password")}
          />
          <Button type="submit" size="lg" className={styles.submit} disabled={isSubmitting}>
            {isSubmitting ? "Creating account…" : "Create account"}
          </Button>
        </form>

        <p className={styles.switch}>
          Already have an account?{" "}
          <Link to="/login" state={location.state} replace>
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}

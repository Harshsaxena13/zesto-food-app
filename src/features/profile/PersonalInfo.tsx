import { zodResolver } from "@hookform/resolvers/zod";
import { NameSchema, PhoneSchema, type Profile } from "@zesto/shared";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { errorMessage } from "../../api/client";
import { toast } from "../../components/toast/toastStore";
import Button from "../../components/ui/Button";
import TextField from "../../components/ui/TextField";
import { useUpdateProfile } from "../account/api";
import styles from "./Profile.module.css";

const DetailsSchema = z.object({ name: NameSchema, phone: z.union([z.literal(""), PhoneSchema]) });

/** Name and phone. The email is how you sign in, so it's shown but not editable here. */
export default function PersonalInfo({ profile }: { profile: Profile }) {
  const update = useUpdateProfile();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(DetailsSchema),
    defaultValues: { name: profile.name, phone: profile.phone ?? "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await update.mutateAsync(values);
      reset({ name: saved.name, phone: saved.phone ?? "" });
      toast.success("Your details are saved.");
    } catch (err) {
      toast.error(errorMessage(err, "We couldn't save your details. Please try again."));
    }
  });

  return (
    <section className={styles.card} aria-labelledby="profile-details">
      <h2 id="profile-details" className={styles.cardTitle}>
        Your details
      </h2>
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <div className={styles.grid}>
          <TextField label="Name" autoComplete="name" error={errors.name?.message} {...register("name")} />
          <TextField
            label="Mobile number (optional)"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            error={errors.phone?.message}
            {...register("phone")}
          />
          <TextField label="Email" value={profile.email} readOnly hint="You sign in with this, so it can't be changed here." className={styles.wide} />
        </div>
        <div className={styles.actions}>
          <Button type="submit" disabled={isSubmitting || !isDirty}>
            {isSubmitting ? "Saving…" : "Save details"}
          </Button>
        </div>
      </form>
    </section>
  );
}

import { AllergenSchema, CALORIE_GOAL_MAX, CALORIE_GOAL_MIN, type DietPrefs, DietPrefsSchema } from "@zesto/shared";
import { type FormEvent, useId, useState } from "react";
import { errorMessage } from "../../api/client";
import { toast } from "../../components/toast/toastStore";
import Button from "../../components/ui/Button";
import { cx } from "../../lib/cx";
import { ALLERGEN_LABEL } from "../../lib/diet";
import { useUpdateProfile } from "../account/api";
import styles from "./Profile.module.css";

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Vegetarian, allergens and a daily calorie goal. Menus use the first two. */
export default function DietPrefsForm({ prefs }: { prefs: DietPrefs }) {
  const update = useUpdateProfile();
  const [veg, setVeg] = useState(prefs.veg);
  const [allergens, setAllergens] = useState(prefs.allergens);
  const [goal, setGoal] = useState(prefs.calorieGoal === null ? "" : String(prefs.calorieGoal));
  const [goalError, setGoalError] = useState<string>();
  const goalId = useId();

  const toggleAllergen = (allergen: DietPrefs["allergens"][number]) =>
    setAllergens((list) => (list.includes(allergen) ? list.filter((a) => a !== allergen) : [...list, allergen]));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = DietPrefsSchema.safeParse({ veg, allergens, calorieGoal: goal.trim() === "" ? null : Number(goal) });
    if (!parsed.success) {
      setGoalError(parsed.error.issues.find((i) => i.path[0] === "calorieGoal")?.message ?? "Check this value");
      return;
    }
    setGoalError(undefined);
    try {
      await update.mutateAsync({ dietPrefs: parsed.data });
      toast.success("Your diet preferences are saved.");
    } catch (err) {
      toast.error(errorMessage(err, "We couldn't save your preferences. Please try again."));
    }
  };

  return (
    <section className={styles.card} aria-labelledby="profile-diet">
      <h2 id="profile-diet" className={styles.cardTitle}>
        Diet preferences
      </h2>
      <form className={styles.form} onSubmit={submit} noValidate>
        <label className={styles.check}>
          <input type="checkbox" checked={veg} onChange={(e) => setVeg(e.target.checked)} />
          <span>
            <strong>I'm vegetarian</strong>
            <span className={styles.hint}>Menus open with "Veg only" switched on.</span>
          </span>
        </label>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Allergies</legend>
          <p className={styles.hint}>Dishes that contain these are marked on menus.</p>
          <div className={styles.chips}>
            {AllergenSchema.options.map((allergen) => (
              <label key={allergen} className={cx(styles.chip, allergens.includes(allergen) && styles.chipOn)}>
                <input type="checkbox" checked={allergens.includes(allergen)} onChange={() => toggleAllergen(allergen)} />
                {capitalise(ALLERGEN_LABEL[allergen])}
              </label>
            ))}
          </div>
        </fieldset>

        <div className={styles.goal}>
          <label htmlFor={goalId} className={styles.legend}>
            Daily calorie goal (optional)
          </label>
          <div className={styles.goalRow}>
            <input
              id={goalId}
              className={cx(styles.input, goalError && styles.inputInvalid)}
              inputMode="numeric"
              value={goal}
              onChange={(e) => setGoal(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="e.g. 2000"
              aria-invalid={goalError ? true : undefined}
              aria-describedby={`${goalId}-note`}
            />
            <span>kcal</span>
          </div>
          <p id={`${goalId}-note`} className={goalError ? styles.error : styles.hint}>
            {goalError ?? `Between ${CALORIE_GOAL_MIN.toLocaleString("en-IN")} and ${CALORIE_GOAL_MAX.toLocaleString("en-IN")}. Leave empty for none.`}
          </p>
        </div>

        <div className={styles.actions}>
          <Button type="submit" disabled={update.isPending}>
            {update.isPending ? "Saving…" : "Save preferences"}
          </Button>
        </div>
      </form>
    </section>
  );
}

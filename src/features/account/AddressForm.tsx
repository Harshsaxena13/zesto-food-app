import { zodResolver } from "@hookform/resolvers/zod";
import { type Address, AddressInputSchema, DELIVERY_RADIUS_KM, type LatLng } from "@zesto/shared";
import { Suspense, lazy } from "react";
import { useForm, useWatch } from "react-hook-form";
import { errorMessage } from "../../api/client";
import { toast } from "../../components/toast/toastStore";
import Button from "../../components/ui/Button";
import Skeleton from "../../components/ui/Skeleton";
import TextField from "../../components/ui/TextField";
import { cx } from "../../lib/cx";
import { useSaveAddress } from "./api";
import styles from "./AddressForm.module.css";

// Leaflet is only downloaded when someone adds an address.
const MapPinPicker = lazy(() => import("./MapPinPicker"));

const LABELS = ["Home", "Work", "Other"];
/** Connaught Place: where the map starts when there's nothing better to centre on. */
const CENTRAL_DELHI = { lat: 28.6315, lng: 77.2167 };

interface AddressFormProps {
  /** At checkout: drawn on the map with its delivery radius. */
  restaurant?: { name: string; location: LatLng };
  /** Edit this address instead of adding one. */
  initial?: Address;
  onSaved: (address: Address) => void;
  onCancel?: () => void;
}

/** Address details plus a map pin, which sets the delivery fee and is checked against the delivery radius. */
export default function AddressForm({ restaurant, initial, onSaved, onCancel }: AddressFormProps) {
  const save = useSaveAddress();
  const labels = initial && !LABELS.includes(initial.label) ? [...LABELS, initial.label] : LABELS;
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(AddressInputSchema),
    defaultValues: {
      label: initial?.label ?? "Home",
      line1: initial?.line1 ?? "",
      line2: initial?.line2 ?? "",
      landmark: initial?.landmark ?? "",
      city: initial?.city ?? "New Delhi",
      postalCode: initial?.postalCode ?? "",
      phone: initial?.phone ?? "",
      location: initial?.location ?? restaurant?.location ?? CENTRAL_DELHI,
    },
  });
  const location = useWatch({ control, name: "location" });
  const label = useWatch({ control, name: "label" });

  const onSubmit = handleSubmit(async (values) => {
    try {
      onSaved(await save.mutateAsync({ id: initial?.id, input: values }));
      toast.success(initial ? "Address updated." : "Address saved.");
    } catch (err) {
      toast.error(errorMessage(err, "We couldn't save this address. Please try again."));
    }
  });

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate aria-label={initial ? `Edit ${initial.label} address` : "New delivery address"}>
      <Suspense fallback={<Skeleton height={290} radius={14} />}>
        <MapPinPicker
          value={location}
          onChange={(point) => setValue("location", point, { shouldDirty: true })}
          restaurant={restaurant}
          radiusKm={DELIVERY_RADIUS_KM}
        />
      </Suspense>

      <fieldset className={styles.labels}>
        <legend className={styles.legend}>Save as</legend>
        {labels.map((value) => (
          <label key={value} className={cx(styles.chip, label === value && styles.chipOn)}>
            <input type="radio" value={value} {...register("label")} className={styles.radio} />
            {value}
          </label>
        ))}
      </fieldset>

      <div className={styles.grid}>
        <TextField label="Flat / house no., building" autoComplete="address-line1" error={errors.line1?.message} {...register("line1")} className={styles.wide} />
        <TextField label="Area / street (optional)" autoComplete="address-line2" error={errors.line2?.message} {...register("line2")} />
        <TextField label="Landmark (optional)" error={errors.landmark?.message} {...register("landmark")} />
        <TextField label="City" autoComplete="address-level2" error={errors.city?.message} {...register("city")} />
        <TextField label="PIN code" inputMode="numeric" autoComplete="postal-code" maxLength={6} error={errors.postalCode?.message} {...register("postalCode")} />
        <TextField label="Phone for the rider" type="tel" inputMode="tel" autoComplete="tel" error={errors.phone?.message} {...register("phone")} className={styles.wide} />
      </div>

      <div className={styles.actions}>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : initial ? "Save changes" : "Save address"}
        </Button>
      </div>
    </form>
  );
}

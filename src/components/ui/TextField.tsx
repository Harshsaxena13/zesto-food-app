import { type ComponentPropsWithRef, useId } from "react";
import { cx } from "../../lib/cx";
import styles from "./TextField.module.css";

interface TextFieldProps extends ComponentPropsWithRef<"input"> {
  label: string;
  /** Shown under the input, which is then marked invalid. */
  error?: string;
  /** Guidance shown under the input while there's no error. */
  hint?: string;
}

/** Labelled input with an inline error. Spread react-hook-form's register() into it. */
export default function TextField({ label, error, hint, id, className, ...input }: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const note = error ?? hint;
  const noteId = `${inputId}-note`;

  return (
    <div className={cx(styles.field, className)}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <input
        id={inputId}
        className={cx(styles.input, error && styles.invalid)}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        {...input}
      />
      {note && (
        <p id={noteId} className={error ? styles.error : styles.hint}>
          {note}
        </p>
      )}
    </div>
  );
}

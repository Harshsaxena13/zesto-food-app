import type { ReactNode } from "react";
import { Link } from "react-router";
import { Eyebrow } from "./ui/SectionHeader";
import styles from "./SimplePage.module.css";

interface SimplePageProps {
  eyebrow?: string;
  title: string;
  description: string;
  children?: ReactNode;
}

/** Plain page body: eyebrow, heading, intro and a link home. */
export default function SimplePage({
  eyebrow = "Coming soon",
  title,
  description,
  children,
}: SimplePageProps) {
  return (
    <section className={styles.page}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.description}>{description}</p>
      {children}
      <Link to="/" className={styles.home}>
        ← Back to home
      </Link>
    </section>
  );
}

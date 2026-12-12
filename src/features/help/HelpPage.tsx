import Button from "../../components/ui/Button";
import { openAssistant } from "../assistant/assistantUi";
import { FAQ_GROUPS, SUPPORT_EMAIL } from "./faqs";
import styles from "./HelpPage.module.css";

/** Entry point for the Zesto AI assistant: opens the same panel as the floating button. */
function ZestoAiCard() {
  return (
    <section className={styles.ai} aria-labelledby="help-ai">
      <span className={styles.aiIcon} aria-hidden="true">
        ✨
      </span>
      <div className={styles.aiText}>
        <h2 id="help-ai" className={styles.aiTitle}>
          Chat with Zesto AI
        </h2>
        <p>Ask about dishes, nutrition, healthy combos or your orders.</p>
      </div>
      <Button onClick={openAssistant}>Chat with Zesto AI</Button>
    </section>
  );
}

export default function HelpPage() {
  return (
    <div className={styles.page}>
      <title>Help · Zesto</title>
      <h1 className={styles.title}>Help & support</h1>
      <ZestoAiCard />

      {FAQ_GROUPS.map((group, i) => (
        <section key={group.title} className={styles.group} aria-labelledby={`faq-group-${i}`}>
          <h2 id={`faq-group-${i}`} className={styles.groupTitle}>
            {group.title}
          </h2>
          <div className={styles.faqs}>
            {group.items.map(({ q, a }) => (
              // Native disclosure: keyboard and screen-reader friendly. Sharing a name opens one at a time.
              <details key={q} name="faq" className={styles.faq}>
                <summary className={styles.question}>{q}</summary>
                <p className={styles.answer}>{a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}

      <p className={styles.contact}>
        Still stuck? Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> and include your order reference if it's about an order.
      </p>
    </div>
  );
}

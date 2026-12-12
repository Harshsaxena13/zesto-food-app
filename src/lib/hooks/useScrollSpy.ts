import { useEffect, useState } from "react";

/**
 * Scroll-spy: the id of the section being read, i.e. the last of `ids` whose top has scrolled up to
 * `offset()` px from the top of the viewport (the bottom of whatever is stuck there). Before the first
 * section gets there, the first one. Keep `ids` and `offset` stable (useMemo / useCallback).
 */
export function useScrollSpy(ids: readonly string[], offset: () => number): string | undefined {
  const [active, setActive] = useState<string>();

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = offset() + 1;
      let current = ids[0];
      for (const id of ids) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = id;
      }
      setActive(current);
    };
    // At most one measurement per frame, however fast the scroll events come.
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ids, offset]);

  return active;
}

import type { CSSProperties } from "react";
import type { QuickMessage } from "@uno/protocol";
import styles from "./social.module.css";

export function EmojiBurst({ emoji, nearTop }: { emoji: QuickMessage; nearTop?: boolean }) {
  return (
    <span className={styles.burst} data-near-top={nearTop} role="img" aria-label={emoji}>
      {[0, -32, 24, -14, 40, -44, 12, -24, 32, 0].map((x, i) => (
        <span key={i} aria-hidden style={{
          "--drift": x + "px",
          "--rise": -(65 + (i * 23) % 36) + "%",
          animationDelay: i * 75 + "ms",
          fontSize: 20 + (i * 7) % 13,
        } as CSSProperties}>{emoji}</span>
      ))}
    </span>
  );
}

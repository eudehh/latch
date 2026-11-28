import styles from "./SampleBadge.module.css";

export function SampleBadge({ children = "Sample data" }: { children?: string }) {
  return <span className={styles.sample}>{children}</span>;
}

import { LogoMark } from "./LogoMark";

import styles from "./PageFooter.module.css";

export function PageFooter() {
  return <footer className={styles.footer}><div className={styles.inner}><LogoMark size={22} /><span>Prototype · unaudited · only vault funds are protected</span><a href="#top" aria-label="Back to top">↑</a></div></footer>;
}

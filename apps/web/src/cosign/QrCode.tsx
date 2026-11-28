import QRCode from "qrcode";
import { useEffect, useState } from "react";

import styles from "./QrCode.module.css";

export function QrCode({ value, label }: { value: string; label: string }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    QRCode.toDataURL(value, { errorCorrectionLevel: "L", margin: 2, width: 264, color: { dark: "#24221f", light: "#ffffff" } })
      .then((url) => current && setSrc(url))
      .catch(() => current && setSrc(null));
    return () => {
      current = false;
    };
  }, [value]);

  return (
    <div className={styles.frame}>
      {src ? <img src={src} alt={label} width={264} height={264} className={styles.img} /> : <span className={styles.pending}>Preparing QR code</span>}
    </div>
  );
}

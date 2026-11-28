"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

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
    <div className="mx-auto flex size-66 items-center justify-center rounded-xl bg-white ring-1 ring-border">
      {/* eslint-disable-next-line @next/next/no-img-element -- generated data URI */}
      {src ? <img src={src} alt={label} width={264} height={264} className="rounded-xl" /> : <span className="text-sm text-muted-foreground">Preparing QR code</span>}
    </div>
  );
}

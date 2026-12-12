import { useEffect, useRef } from "react";
import { CERT_H, CERT_W, canvasToBlob, drawCertificate, type CertOpts } from "../lib/cert";
import { useApp } from "../ctx";

export function CertCanvas({ opts, filename }: { opts: CertOpts; filename: string }) {
  const { t, toast, errText } = useApp();
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(opts);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    let alive = true;
    drawCertificate(c, opts).catch((e) => { if (alive) console.error(e); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  async function download() {
    const c = ref.current;
    if (!c) return;
    try {
      const blob = await canvasToBlob(c);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    } catch (e) { toast(errText(e), "err"); }
  }
  return (
    <figure className="cert">
      <canvas ref={ref} width={CERT_W} height={CERT_H} role="img" aria-label={`${opts.challengeTitle} – ${opts.nickname}`} />
      <figcaption><button className="btn ghost sm" onClick={download}>{t("rw.download")}</button></figcaption>
    </figure>
  );
}

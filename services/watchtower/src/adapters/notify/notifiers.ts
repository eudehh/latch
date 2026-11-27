import type { Alert, Logger, Notifier } from "../../ports/index.js";

/** JSON-safe view of an alert (bigints are already absent; keeps it explicit). */
export function alertToJson(a: Alert) {
  return {
    vault: a.vault,
    guardian: a.guardian,
    owner: a.owner,
    trigger: a.trigger,
    action: a.assessment.action,
    severity: a.assessment.severity,
    score: a.assessment.score,
    findings: a.assessment.findings,
    defense: a.defense,
  };
}

export class LogNotifier implements Notifier {
  constructor(private readonly logger: Logger) {}
  async notify(alert: Alert) {
    const level = alert.assessment.action === "alert" ? "warn" : "error";
    this.logger[level]("risk alert", alertToJson(alert));
  }
}

/**
 * POSTs alerts to a webhook (Slack/Discord bridge, guardian push service...).
 * The URL is treated as a secret: it is never logged.
 */
export class WebhookNotifier implements Notifier {
  constructor(
    private readonly url: string,
    private readonly timeoutMs = 5_000,
  ) {}

  async notify(alert: Alert) {
    const res = await fetch(this.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(alertToJson(alert)),
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (!res.ok) throw new Error(`webhook responded ${res.status}`);
  }
}

/** Fans out to several notifiers; one failing channel doesn't silence the others. */
export class CompositeNotifier implements Notifier {
  constructor(
    private readonly notifiers: Notifier[],
    private readonly logger: Logger,
  ) {}
  async notify(alert: Alert) {
    const results = await Promise.allSettled(this.notifiers.map((n) => n.notify(alert)));
    for (const r of results) {
      if (r.status === "rejected") this.logger.error("notifier failed", { err: String(r.reason) });
    }
  }
}

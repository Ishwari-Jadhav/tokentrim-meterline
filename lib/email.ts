import { formatCurrency } from "./sample-workloads";

export interface SendReportEmailInput {
  to: string;
  publicUrl: string;
  annualSavings: number;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
}

export interface SendReportEmailResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

/**
 * Sends a transactional email containing the shareable TokenTrim report link
 * via Resend. When RESEND_API_KEY is not configured, logs the payload cleanly
 * and returns { sent: false, skipped: true } without failing the request.
 */
export async function sendReportEmail(
  input: SendReportEmailInput,
): Promise<SendReportEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "TokenTrim by Meterline <reports@meterline.dev>";

  const subject = `Your TokenTrim LLM Savings Report: ${formatCurrency(input.annualSavings)}/yr potential savings`;
  const text = [
    "Your TokenTrim LLM Cost Optimization Report is ready.",
    "",
    `Current monthly spend: ${formatCurrency(input.currentMonthlyCost)}`,
    `Optimized monthly spend: ${formatCurrency(input.optimizedMonthlyCost)}`,
    `Projected annual savings: ${formatCurrency(input.annualSavings)}`,
    "",
    `View & share your full report: ${input.publicUrl}`,
    "",
    "Powered by Meterline.",
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; max-width: 560px; margin: 0 auto; padding: 24px;">
      <p style="font-size: 12px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #059669; margin: 0 0 8px;">TokenTrim by Meterline</p>
      <h1 style="font-size: 22px; margin: 0 0 12px;">Your LLM Savings Report is Ready</h1>
      <p style="font-size: 14px; line-height: 1.5; color: #334155; margin: 0 0 20px;">
        Here is your deterministic cost optimization breakdown across model downgrades, prompt caching, batch pricing, smart routing, and Meterline's assumed 20% committed-use discount.
      </p>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">
        <tr>
          <td style="padding: 12px 16px; font-size: 13px; color: #475569;">Current monthly spend</td>
          <td style="padding: 12px 16px; font-size: 15px; font-weight: 700; text-align: right;">${formatCurrency(input.currentMonthlyCost)}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; font-size: 13px; color: #475569; border-top: 1px solid #e2e8f0;">Optimized monthly spend</td>
          <td style="padding: 12px 16px; font-size: 15px; font-weight: 700; text-align: right; border-top: 1px solid #e2e8f0;">${formatCurrency(input.optimizedMonthlyCost)}</td>
        </tr>
        <tr>
          <td style="padding: 12px 16px; font-size: 13px; color: #065f46; border-top: 1px solid #e2e8f0; background: #ecfdf5;">Projected annual savings</td>
          <td style="padding: 12px 16px; font-size: 16px; font-weight: 800; color: #065f46; text-align: right; border-top: 1px solid #e2e8f0; background: #ecfdf5;">${formatCurrency(input.annualSavings)}</td>
        </tr>
      </table>
      <a href="${input.publicUrl}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 20px; border-radius: 10px;">
        Open Shareable Report
      </a>
      <p style="font-size: 12px; color: #64748b; margin-top: 24px;">
        Direct link: <a href="${input.publicUrl}" style="color: #0f172a;">${input.publicUrl}</a>
      </p>
    </div>
  `.trim();

  if (!apiKey) {
    console.info("[TokenTrim email skipped - RESEND_API_KEY not set]", {
      to: input.to,
      subject,
      publicUrl: input.publicUrl,
      annualSavings: input.annualSavings,
    });
    return { sent: false, skipped: true };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject,
        text,
        html,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error(
        `[TokenTrim Resend error ${response.status}]:`,
        errorText.slice(0, 200),
      );
      return { sent: false, error: `Email delivery failed (${response.status})` };
    }

    return { sent: true };
  } catch (err) {
    console.error("[TokenTrim Resend request failed]:", err);
    return { sent: false, error: "Email delivery failed due to network error" };
  }
}

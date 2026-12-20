import { ImageResponse } from "next/og";
import { getReportById } from "@/lib/db";
import { formatCurrency } from "@/lib/sample-workloads";

export const alt = "TokenTrim LLM Cost Optimization Report by Meterline";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

interface OpenGraphImageProps {
  params: Promise<{ id: string }>;
}

export default async function OpenGraphImage({ params }: OpenGraphImageProps) {
  const { id } = await params;
  const record = await getReportById(id);

  const annualSavings = record
    ? `${formatCurrency(record.report.totalAnnualSavings)}/yr saved`
    : "Optimize Your LLM Spend";
  const currentMonthly = record
    ? formatCurrency(record.report.currentMonthlyCost)
    : "—";
  const optimizedMonthly = record
    ? formatCurrency(record.report.optimizedMonthlyCost)
    : "—";
  const pctReduction =
    record && record.report.currentMonthlyCost > 0
      ? Math.round(
          (record.report.totalMonthlySavings /
            record.report.currentMonthlyCost) *
            100,
        )
      : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#020617",
          backgroundImage:
            "radial-gradient(circle at 20% 0%, rgba(16, 185, 129, 0.28), transparent 52%)",
          color: "#ffffff",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                backgroundColor: "#10b981",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#020617",
                fontSize: "26px",
                fontWeight: 800,
              }}
            >
              T
            </div>
            <div
              style={{
                fontSize: "34px",
                fontWeight: 800,
                letterSpacing: "-0.02em",
              }}
            >
              TokenTrim
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              borderRadius: "999px",
              border: "1px solid #334155",
              padding: "10px 20px",
              fontSize: "20px",
              color: "#cbd5e1",
              fontWeight: 600,
            }}
          >
            LLM Cost Audit
          </div>
        </div>

        {/* Center headline savings */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "24px",
              fontWeight: 600,
              color: "#6ee7b7",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            Projected Annual Savings
          </div>
          <div
            style={{
              fontSize: "84px",
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              color: "#ffffff",
            }}
          >
            {annualSavings}
          </div>

          {record && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "28px",
                marginTop: "12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  backgroundColor: "rgba(30, 41, 59, 0.75)",
                  border: "1px solid #334155",
                  borderRadius: "16px",
                  padding: "20px 28px",
                  minWidth: "240px",
                }}
              >
                <div style={{ fontSize: "18px", color: "#94a3b8" }}>
                  Current / month
                </div>
                <div
                  style={{
                    fontSize: "38px",
                    fontWeight: 700,
                    marginTop: "6px",
                  }}
                >
                  {currentMonthly}
                </div>
              </div>

              <div
                style={{
                  fontSize: "36px",
                  color: "#10b981",
                  fontWeight: 700,
                }}
              >
                →
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  backgroundColor: "rgba(6, 78, 59, 0.65)",
                  border: "1px solid #10b981",
                  borderRadius: "16px",
                  padding: "20px 28px",
                  minWidth: "260px",
                }}
              >
                <div style={{ fontSize: "18px", color: "#a7f3d0" }}>
                  Optimized / month
                  {pctReduction !== null ? ` (-${pctReduction}%)` : ""}
                </div>
                <div
                  style={{
                    fontSize: "38px",
                    fontWeight: 700,
                    marginTop: "6px",
                    color: "#ffffff",
                  }}
                >
                  {optimizedMonthly}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #1e293b",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#94a3b8",
          }}
        >
          <div>Powered by Meterline</div>
          <div>Deterministic pricing across 6 LLM providers</div>
        </div>
      </div>
    ),
    { ...size },
  );
}

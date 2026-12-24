import type { ReactNode } from "react";
import { colors } from "@/components/ui";

export const buttonStyle = {
  background: colors.ACCENT,
  color: "#fff",
  border: 0,
  borderRadius: 9,
  padding: "11px 18px",
  fontSize: 14,
  cursor: "pointer",
} as const;

export function TestBanner({ children }: { children: ReactNode }) {
  return (
    <div
      role="note"
      style={{
        background: "#fff7e0",
        border: "2px dashed #b7791f",
        borderRadius: 10,
        padding: "12px 16px",
        fontSize: 13.5,
        margin: "12px 0",
      }}
    >
      <strong>TEST MODE.</strong> {children}
    </div>
  );
}

import type React from "react";

export const QuickControlChip: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <>{children}</>
);
export const QuickControlToggle: React.FC<Record<string, unknown>> = () => null;
export const cycleValue = <T,>(values: readonly T[], current: T): T => {
  const idx = values.indexOf(current);
  return values[(idx + 1) % Math.max(1, values.length)] ?? current;
};
export default QuickControlChip;

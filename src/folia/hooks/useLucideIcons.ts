import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";

export const useLucideIcons = (_names?: readonly string[]): Record<string, LucideIcon> => {
  const [icons] = useState<Record<string, LucideIcon>>({});
  useEffect(() => {}, []);
  return icons;
};

import type { LucideIcon } from "lucide-react";

export const resolveLucideIcon = (_name: string): LucideIcon | null => null;
export const loadLucideIcons = async (_names: readonly string[]): Promise<Record<string, LucideIcon>> =>
  ({});
export const getLucideIconStatus = () => "idle";
export const resolveLucideIconNode = () => null;
export const resolveLucideIconNames = () => [];

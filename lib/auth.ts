import { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export type UserRole = "user" | "social" | "admin" | "super_admin";

export const ADMIN_ROLES: UserRole[] = ["super_admin"];

/**
 * Resolve a session user's role.
 * Matches web app resolution: app_metadata.role → user_metadata.role → roles table → 'user'.
 */
export async function fetchRole(session: Session): Promise<UserRole> {
  const appRole = session.user.app_metadata?.role as UserRole | undefined;
  if (appRole) return appRole;

  const userMetaRole = session.user.user_metadata?.role as UserRole | undefined;
  if (userMetaRole) return userMetaRole;

  const { data } = await supabase
    .from("roles")
    .select("role")
    .eq("user_id", session.user.id)
    .single();
  return (data?.role as UserRole) ?? "user";
}

export function isAdminRole(role: UserRole | null): boolean {
  return role !== null && ADMIN_ROLES.includes(role);
}

/** Map raw Supabase auth errors to end-user-friendly copy. */
export function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials"))
    return "Incorrect email or password. Please try again.";
  if (m.includes("email not confirmed"))
    return "Please confirm your email address before signing in.";
  if (m.includes("network") || m.includes("fetch"))
    return "Network error. Check your connection and try again.";
  return message;
}

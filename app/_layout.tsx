import { fetchRole, isAdminRole, UserRole } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Session } from "@supabase/supabase-js";
import {
  DarkTheme,
  Stack,
  ThemeProvider,
  useRouter,
  useSegments,
} from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [initialized, setInitialized] = useState(false);
  const segments = useSegments();
  const router = useRouter();
  // Guards against out-of-order async role resolution when auth events fire rapidly.
  const roleRequestRef = useRef(0);
  const lastUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    const syncSession = async (nextSession: Session | null) => {
      setSession(nextSession);

      if (!nextSession) {
        lastUserIdRef.current = null;
        setUserRole(null);
        return;
      }

      // Same signed-in user (e.g. token refresh): keep the resolved role.
      if (lastUserIdRef.current === nextSession.user.id) {
        setUserRole((current) => current ?? "user");
        return;
      }
      lastUserIdRef.current = nextSession.user.id;
      setUserRole(null);

      const requestId = ++roleRequestRef.current;
      const role = await fetchRole(nextSession);
      // Only apply the result if it is still the latest request.
      if (requestId === roleRequestRef.current && lastUserIdRef.current === nextSession.user.id) {
        setUserRole(role);
      }
    };

    supabase.auth.getSession().then(({ data: { session } }) =>
      syncSession(session).finally(() => setInitialized(true))
    );

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void syncSession(nextSession);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!initialized) return;

    const isLoginPage = (segments[0] as string) === "login";
    const isAdminPage = (segments[0] as string) === "admin";
    const isPublicPage = (segments[0] as string) === "user";
    const isAdmin = isAdminRole(userRole);

    // Public digital-card routes (App Clip / shared links) bypass auth entirely.
    if (isPublicPage) return;

    if (!session && !isLoginPage) {
      router.replace("/login");
    } else if (session && isLoginPage) {
      router.replace(isAdmin ? "/admin" : "/");
    } else if (session && isAdmin && !isAdminPage) {
      router.replace("/admin");
    } else if (session && !isAdmin && isAdminPage) {
      router.replace("/");
    }
  }, [session, userRole, initialized, segments, router]);

  return (
    <ThemeProvider value={DarkTheme}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#111111" },
          headerTintColor: "#ffffff",
          headerShadowVisible: false,
          headerBackButtonDisplayMode: "minimal",
          contentStyle: { backgroundColor: "#0a0a0a" },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="user/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="admin/index" />
        <Stack.Screen name="admin/user/[id]" />
        <Stack.Screen name="admin/user/edit-profile/[profileId]" />
      </Stack>
      <StatusBar style="light" />
    </ThemeProvider>
  );
}

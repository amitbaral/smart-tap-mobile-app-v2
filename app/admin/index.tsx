import { GlassCard } from "@/components/ui/glass-card";
import { ScreenBackground } from "@/components/ui/screen-background";
import { supabase } from "@/lib/supabase";
import { colors } from "@/theme/colors";
import { Image } from "expo-image";
import { Stack, useRouter } from "expo-router";
import { ChevronRight, LogOut, Shield, User } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

type Role = "user" | "social" | "admin" | "super_admin";

interface UserSummary {
  user_id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  role: Role;
  profile_count: number;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
}

const PAGE_SIZE = 10;

export default function AdminDashboard() {
  const router = useRouter();
  const [allUsers, setAllUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [displayCount, setDisplayCount] = useState(PAGE_SIZE);
  const [search, setSearch] = useState("");

  const fetchAllUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.rpc("get_admin_users");
      if (error) throw error;
      setAllUsers(
        (data || []).map((u: any) => ({
          user_id: u.user_id,
          email: u.email,
          created_at: u.created_at,
          last_sign_in_at: u.last_sign_in_at,
          role: (u.role ?? "user") as Role,
          profile_count: Number(u.profile_count ?? 0),
          first_name: u.first_name ?? null,
          last_name: u.last_name ?? null,
          avatar_url: u.avatar_url ?? null,
        })),
      );
    } catch (err: any) {
      console.error("get_admin_users error:", err);
      Alert.alert("Error", err?.message ?? "Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    if (!search.trim()) return allUsers;
    const q = search.toLowerCase();
    return allUsers.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        (u.first_name ?? "").toLowerCase().includes(q) ||
        (u.last_name ?? "").toLowerCase().includes(q),
    );
  }, [allUsers, search]);

  const displayedUsers = filteredUsers.slice(0, displayCount);

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          gap: 12,
        }}
      >
        <ScreenBackground />
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={{ color: colors.secondaryLabel, fontSize: 15 }}>
          Loading users…
        </Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: "Admin",
          headerLargeTitle: true,
          headerLargeTitleStyle: { color: "#ffffff" },
          headerSearchBarOptions: {
            placeholder: "Search by name or email…",
            tintColor: colors.accent,
            textColor: "#ffffff",
            onChangeText: ({ nativeEvent: { text } }) => {
              setSearch(text);
              setDisplayCount(PAGE_SIZE);
            },
          },
          headerRight: () => (
            <TouchableOpacity
              onPress={() => supabase.auth.signOut()}
              activeOpacity={0.7}
            >
              <GlassCard
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  borderCurve: "continuous",
                  overflow: "hidden",
                  justifyContent: "center",
                  alignItems: "center",
                }}
                glassEffectStyle="clear"
                tintColor="rgba(255,59,48,0.18)"
                fallbackColor={colors.card}
                fallbackBorderColor={null}
              >
                <LogOut size={18} color={colors.danger} />
              </GlassCard>
            </TouchableOpacity>
          ),
        }}
      />
      <ScreenBackground />
      <FlatList
        data={displayedUsers}
        keyExtractor={(item) => item.user_id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }}
        ListHeaderComponent={
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingBottom: 4,
            }}
          >
            <Shield size={16} color={colors.accent} />
            <Text style={{ color: colors.secondaryLabel, fontSize: 14 }}>
              {allUsers.length} user{allUsers.length !== 1 ? "s" : ""}{" "}
              registered
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={{ alignItems: "center", paddingTop: 60, gap: 12 }}>
            <User size={48} color={colors.quaternaryLabel} />
            <Text
              style={{ fontSize: 17, fontWeight: "600", color: colors.label }}
            >
              {search ? "No results" : "No users yet"}
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: colors.secondaryLabel,
                textAlign: "center",
              }}
            >
              {search
                ? "Try a different search term"
                : "No users have registered yet"}
            </Text>
          </View>
        }
        ListFooterComponent={
          displayCount < filteredUsers.length ? (
            <TouchableOpacity
              style={{
                marginTop: 4,
                borderRadius: 14,
                borderCurve: "continuous",
                overflow: "hidden",
              }}
              onPress={() => setDisplayCount((c) => c + PAGE_SIZE)}
              activeOpacity={0.75}
            >
              <GlassCard
                style={{ alignItems: "center", padding: 14 }}
                glassEffectStyle="clear"
              >
                <Text
                  style={{
                    color: colors.accent,
                    fontSize: 15,
                    fontWeight: "600",
                  }}
                >
                  Load more · {filteredUsers.length - displayCount} remaining
                </Text>
              </GlassCard>
            </TouchableOpacity>
          ) : null
        }
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeInDown.delay(index * 40).springify()}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() =>
                router.push({
                  pathname: "/admin/user/[id]",
                  params: { id: item.user_id },
                } as any)
              }
              style={{
                borderRadius: 14,
                borderCurve: "continuous",
                overflow: "hidden",
                boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
              }}
            >
              <GlassCard
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  padding: 14,
                }}
                isInteractive
              >
              <View
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 23,
                  backgroundColor: colors.separator,
                  overflow: "hidden",
                }}
              >
                {item.avatar_url ? (
                  <Image
                    source={item.avatar_url}
                    style={{ width: 46, height: 46 }}
                    contentFit="cover"
                  />
                ) : (
                  <View
                    style={{
                      flex: 1,
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <User size={20} color={colors.secondaryLabel} />
                  </View>
                )}
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "600",
                      color: colors.label,
                    }}
                  >
                    {item.first_name && item.last_name
                      ? `${item.first_name} ${item.last_name}`
                      : item.email}
                  </Text>
                </View>
                <Text
                  style={{ fontSize: 13, color: colors.secondaryLabel }}
                  numberOfLines={1}
                >
                  {item.email}
                </Text>
                <Text style={{ fontSize: 12, color: colors.tertiaryLabel }}>
                  {item.profile_count} profile
                  {item.profile_count !== 1 ? "s" : ""}
                </Text>
              </View>
              <ChevronRight size={18} color={colors.tertiaryLabel} />
              </GlassCard>
            </TouchableOpacity>
          </Animated.View>
        )}
      />
    </>
  );
}

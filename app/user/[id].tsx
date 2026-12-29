import { supabase } from "@/lib/supabase";
import * as Contacts from "expo-contacts";
import { Image } from "expo-image";
import { Stack, useLocalSearchParams } from "expo-router";
import {
  Briefcase,
  ExternalLink,
  Globe,
  Link as LinkIcon,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  UserPlus,
} from "lucide-react-native";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Share,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ─── Types ──────────────────────────────────────────────────────────────────

interface CardProfile {
  id: string;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  pronouns: string | null;
  job_title: string | null;
  company_name: string | null;
  company_website: string | null;
  company_phone_number: string | null;
  email_address: string | null;
  mobile_number: string | null;
  profile_note: string | null;
  avatar_url: string | null;
  cover_image: string | null;
  street_address: string | null;
  street: string | null;
  city: string | null;
  state_province: string | null;
  postcode: string | null;
  country: string | null;
  contact_exchange_enabled: boolean | null;
}

interface Appearance {
  background_color: string | null;
  text_color: string | null;
  button_color: string | null;
  button_text_color: string | null;
}

interface CardData {
  profile: CardProfile | null;
  appearance: Appearance | null;
  socials: { platform: string; url: string }[];
  quick_links: { link_name: string; url: string }[];
  services: { title: string; description: string | null; price: number | null }[];
  products: { title: string; description: string | null }[];
  visibility: Record<string, boolean>;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

const open = (url: string) => Linking.openURL(url).catch(() => {});

function fullAddress(p: CardProfile): string {
  return [p.street_address, p.street, p.city, p.state_province, p.postcode, p.country]
    .filter(Boolean)
    .join(", ");
}

function socialIcon(platform: string) {
  const p = platform.toLowerCase();
  if (p.includes("web") || p.includes("site")) return Globe;
  return LinkIcon;
}

function buildVCard(p: CardProfile): string {
  const name = [p.first_name, p.middle_name, p.last_name].filter(Boolean).join(" ");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${p.last_name ?? ""};${p.first_name ?? ""};${p.middle_name ?? ""};;`,
    `FN:${name}`,
    p.company_name ? `ORG:${p.company_name}` : "",
    p.job_title ? `TITLE:${p.job_title}` : "",
    p.mobile_number ? `TEL;TYPE=CELL:${p.mobile_number}` : "",
    p.company_phone_number ? `TEL;TYPE=WORK:${p.company_phone_number}` : "",
    p.email_address ? `EMAIL:${p.email_address}` : "",
    p.company_website ? `URL:${p.company_website}` : "",
    fullAddress(p) ? `ADR;TYPE=WORK:;;${fullAddress(p)}` : "",
    p.profile_note ? `NOTE:${p.profile_note.replace(/\n/g, "\\n")}` : "",
    "END:VCARD",
  ];
  return lines.filter(Boolean).join("\n");
}

async function saveContact(p: CardProfile) {
  const name = [p.first_name, p.middle_name, p.last_name].filter(Boolean).join(" ");
  const phones = [
    p.mobile_number ? { label: "mobile", number: p.mobile_number } : null,
    p.company_phone_number ? { label: "work", number: p.company_phone_number } : null,
  ].filter(Boolean);

  const contact = {
    contactType: Contacts.ContactTypes.Person,
    name,
    firstName: p.first_name ?? undefined,
    middleName: p.middle_name ?? undefined,
    lastName: p.last_name ?? undefined,
    company: p.company_name ?? undefined,
    jobTitle: p.job_title ?? undefined,
    phoneNumbers: phones.length ? phones : undefined,
    emails: p.email_address ? [{ label: "work", email: p.email_address }] : undefined,
    urlAddresses: p.company_website
      ? [{ label: "work", url: normalizeUrl(p.company_website) }]
      : undefined,
    addresses: fullAddress(p)
      ? [
          {
            label: "work",
            street: [p.street_address, p.street].filter(Boolean).join(" "),
            city: p.city ?? undefined,
            region: p.state_province ?? undefined,
            postalCode: p.postcode ?? undefined,
            country: p.country ?? undefined,
          },
        ]
      : undefined,
  };

  try {
    // Cast: expo-contacts ships dual (legacy/new) Contact types that don't unify.
    await Contacts.presentFormAsync(null, contact as any, { isNew: true });
  } catch {
    // Fallback for platforms/targets without the Contacts UI: share a vCard.
    const vcf = buildVCard(p);
    try {
      await Linking.openURL(`data:text/vcard;charset=utf-8,${encodeURIComponent(vcf)}`);
    } catch {
      try {
        await Share.share({ message: vcf });
      } catch {
        /* user cancelled */
      }
    }
  }
}

// ─── Screen ─────────────────────────────────────────────────────────────────

export default function PublicCard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState<CardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!id) return;
      const { data: res, error } = await supabase.rpc("get_public_card", {
        p_card_id: id,
      });
      if (!active) return;
      if (error || !res || !res.profile) {
        setNotFound(true);
      } else {
        setData(res as CardData);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const theme = useMemo(() => {
    const a = data?.appearance;
    return {
      bg: a?.background_color || "#0a0a0a",
      text: a?.text_color || "#ffffff",
      button: a?.button_color || "#007AFF",
      buttonText: a?.button_text_color || "#ffffff",
    };
  }, [data]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#0a0a0a", justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (notFound || !data?.profile) {
    return (
      <View style={{ flex: 1, backgroundColor: "#0a0a0a", justifyContent: "center", alignItems: "center", padding: 32, gap: 10 }}>
        <Text style={{ color: "#ffffff", fontSize: 20, fontWeight: "700" }}>Card not found</Text>
        <Text style={{ color: "#8e8e93", fontSize: 15, textAlign: "center" }}>
          This SmartTap card isn’t available. It may have been removed.
        </Text>
      </View>
    );
  }

  const p = data.profile;
  const name = [p.first_name, p.middle_name, p.last_name].filter(Boolean).join(" ");
  const secondary = withAlpha(theme.text, 0.62);
  const surface = withAlpha(theme.text, 0.06);
  const border = withAlpha(theme.text, 0.1);
  const show = (key: string) => data.visibility[key] !== false;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Cover */}
        <View style={{ height: 150, backgroundColor: surface }}>
          {p.cover_image ? (
            <Image source={p.cover_image} style={{ width: "100%", height: "100%" }} contentFit="cover" />
          ) : null}
        </View>

        <SafeAreaView edges={["bottom"]} style={{ paddingHorizontal: 20 }}>
          {/* Avatar */}
          <View style={{ marginTop: -48, alignItems: "center" }}>
            <View
              style={{
                width: 96,
                height: 96,
                borderRadius: 48,
                borderWidth: 4,
                borderColor: theme.bg,
                backgroundColor: surface,
                overflow: "hidden",
              }}
            >
              {p.avatar_url ? (
                <Image source={p.avatar_url} style={{ width: "100%", height: "100%" }} contentFit="cover" />
              ) : (
                <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
                  <Text style={{ color: secondary, fontSize: 32, fontWeight: "700" }}>
                    {(p.first_name?.[0] ?? "") + (p.last_name?.[0] ?? "")}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Identity */}
          <View style={{ alignItems: "center", marginTop: 12, gap: 4 }}>
            <Text style={{ color: theme.text, fontSize: 24, fontWeight: "800", textAlign: "center" }}>
              {name}
              {p.pronouns ? <Text style={{ color: secondary, fontSize: 15, fontWeight: "500" }}>  ({p.pronouns})</Text> : null}
            </Text>
            {(p.job_title || p.company_name) && (
              <Text style={{ color: secondary, fontSize: 15, textAlign: "center" }}>
                {p.job_title}
                {p.job_title && p.company_name ? " · " : ""}
                {p.company_name}
              </Text>
            )}
            {!!p.profile_note && (
              <Text style={{ color: secondary, fontSize: 14, textAlign: "center", marginTop: 6, lineHeight: 20 }}>
                {p.profile_note}
              </Text>
            )}
          </View>

          {/* Save Contact */}
          <Pressable
            onPress={() => saveContact(p)}
            style={({ pressed }) => ({
              marginTop: 20,
              backgroundColor: theme.button,
              borderRadius: 14,
              borderCurve: "continuous",
              paddingVertical: 15,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <UserPlus size={19} color={theme.buttonText} />
            <Text style={{ color: theme.buttonText, fontSize: 16, fontWeight: "700" }}>Save Contact</Text>
          </Pressable>

          {/* Quick actions */}
          <View style={{ flexDirection: "row", justifyContent: "center", gap: 12, marginTop: 14 }}>
            {!!p.mobile_number && (
              <QuickAction icon={Phone} label="Call" color={theme.text} surface={surface} onPress={() => open(`tel:${p.mobile_number}`)} />
            )}
            {!!p.mobile_number && (
              <QuickAction icon={MessageSquare} label="Text" color={theme.text} surface={surface} onPress={() => open(`sms:${p.mobile_number}`)} />
            )}
            {!!p.email_address && (
              <QuickAction icon={Mail} label="Email" color={theme.text} surface={surface} onPress={() => open(`mailto:${p.email_address}`)} />
            )}
            {!!p.company_website && (
              <QuickAction icon={Globe} label="Website" color={theme.text} surface={surface} onPress={() => open(normalizeUrl(p.company_website!))} />
            )}
          </View>

          {/* Contact details */}
          <Section title="Contact" color={secondary}>
            {!!p.email_address && (
              <Row icon={Mail} text={p.email_address} color={theme.text} border={border} onPress={() => open(`mailto:${p.email_address}`)} />
            )}
            {!!p.mobile_number && (
              <Row icon={Phone} text={p.mobile_number} color={theme.text} border={border} onPress={() => open(`tel:${p.mobile_number}`)} />
            )}
            {!!p.company_phone_number && (
              <Row icon={Briefcase} text={p.company_phone_number} color={theme.text} border={border} onPress={() => open(`tel:${p.company_phone_number}`)} />
            )}
            {!!p.company_website && (
              <Row icon={Globe} text={p.company_website} color={theme.text} border={border} onPress={() => open(normalizeUrl(p.company_website!))} />
            )}
            {!!fullAddress(p) && (
              <Row
                icon={MapPin}
                text={fullAddress(p)}
                color={theme.text}
                border={border}
                onPress={() => open(`http://maps.apple.com/?q=${encodeURIComponent(fullAddress(p))}`)}
              />
            )}
          </Section>

          {/* Socials */}
          {show("social_media_links") && data.socials.length > 0 && (
            <Section title="Social" color={secondary}>
              {data.socials.map((s, i) => {
                const Icon = socialIcon(s.platform);
                return (
                  <Row key={i} icon={Icon} text={s.platform} color={theme.text} border={border} onPress={() => open(normalizeUrl(s.url))} trailing />
                );
              })}
            </Section>
          )}

          {/* Quick links */}
          {show("quick_links") && data.quick_links.length > 0 && (
            <Section title="Links" color={secondary}>
              {data.quick_links.map((q, i) => (
                <Row key={i} icon={ExternalLink} text={q.link_name} color={theme.text} border={border} onPress={() => open(normalizeUrl(q.url))} trailing />
              ))}
            </Section>
          )}

          {/* Services */}
          {show("services") && data.services.length > 0 && (
            <Section title="Services" color={secondary}>
              {data.services.map((s, i) => (
                <View key={i} style={{ paddingVertical: 12, borderTopWidth: i ? 0.5 : 0, borderTopColor: border, gap: 3 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                    <Text style={{ color: theme.text, fontSize: 15, fontWeight: "600", flex: 1 }}>{s.title}</Text>
                    {s.price != null && <Text style={{ color: theme.text, fontSize: 15, fontWeight: "700" }}>${s.price}</Text>}
                  </View>
                  {!!s.description && <Text style={{ color: secondary, fontSize: 13, lineHeight: 18 }}>{s.description}</Text>}
                </View>
              ))}
            </Section>
          )}

          {/* Products */}
          {show("products") && data.products.length > 0 && (
            <Section title="Products" color={secondary}>
              {data.products.map((pr, i) => (
                <View key={i} style={{ flexDirection: "row", gap: 10, paddingVertical: 12, borderTopWidth: i ? 0.5 : 0, borderTopColor: border }}>
                  <Package size={16} color={secondary} style={{ marginTop: 2 }} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ color: theme.text, fontSize: 15, fontWeight: "600" }}>{pr.title}</Text>
                    {!!pr.description && <Text style={{ color: secondary, fontSize: 13, lineHeight: 18 }}>{pr.description}</Text>}
                  </View>
                </View>
              ))}
            </Section>
          )}

          {/* Footer */}
          <Text style={{ color: secondary, fontSize: 12, textAlign: "center", marginTop: 32 }}>
            Powered by Smart Tap
          </Text>
        </SafeAreaView>
      </ScrollView>
    </View>
  );
}

// ─── Presentational bits ────────────────────────────────────────────────────

function QuickAction({
  icon: Icon,
  label,
  color,
  surface,
  onPress,
}: {
  icon: any;
  label: string;
  color: string;
  surface: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ alignItems: "center", gap: 6, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: surface, justifyContent: "center", alignItems: "center" }}>
        <Icon size={22} color={color} />
      </View>
      <Text style={{ color, fontSize: 12, fontWeight: "500" }}>{label}</Text>
    </Pressable>
  );
}

function Section({ title, color, children }: { title: string; color: string; children: ReactNode }) {
  return (
    <View style={{ marginTop: 26 }}>
      <Text style={{ color, fontSize: 12, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase", marginBottom: 6, marginLeft: 2 }}>
        {title}
      </Text>
      <View>{children}</View>
    </View>
  );
}

function Row({
  icon: Icon,
  text,
  color,
  border,
  onPress,
  trailing,
}: {
  icon: any;
  text: string;
  color: string;
  border: string;
  onPress: () => void;
  trailing?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 13,
        borderTopWidth: 0.5,
        borderTopColor: border,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon size={18} color={color} />
      <Text style={{ color, fontSize: 15, flex: 1 }} numberOfLines={1}>
        {text}
      </Text>
      {trailing && <ExternalLink size={15} color={border === "transparent" ? color : withAlpha(color, 0.4)} />}
    </Pressable>
  );
}

// ─── Color utils ────────────────────────────────────────────────────────────

function normalizeUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

/** Overlay a hex color at a given alpha (used for theme-derived surfaces). */
function withAlpha(hex: string, alpha: number): string {
  const c = hex.replace("#", "");
  const full = c.length === 3 ? c.split("").map((x) => x + x).join("") : c;
  const r = parseInt(full.slice(0, 2) || "ff", 16);
  const g = parseInt(full.slice(2, 4) || "ff", 16);
  const b = parseInt(full.slice(4, 6) || "ff", 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

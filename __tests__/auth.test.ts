jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: jest.fn(),
  },
}));

import { Session } from "@supabase/supabase-js";
import { fetchRole, friendlyAuthError, isAdminRole } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const mockedFrom = supabase.from as jest.Mock;

function makeSession(overrides: Partial<{ app: Record<string, unknown>; userMeta: Record<string, unknown> }> = {}): Session {
  return {
    user: {
      id: "user-1",
      app_metadata: overrides.app ?? {},
      user_metadata: overrides.userMeta ?? {},
    },
  } as unknown as Session;
}

function mockRolesTable(result: { data: unknown }) {
  const chain = { select: jest.fn().mockReturnThis(), eq: jest.fn().mockReturnThis(), single: jest.fn().mockResolvedValue(result) };
  mockedFrom.mockReturnValue(chain);
  return chain;
}

describe("fetchRole", () => {
  beforeEach(() => {
    mockedFrom.mockReset();
  });

  it("prefers app_metadata.role", async () => {
    const role = await fetchRole(makeSession({ app: { role: "super_admin" } }));
    expect(role).toBe("super_admin");
    expect(mockedFrom).not.toHaveBeenCalled();
  });

  it("falls back to user_metadata.role when app_metadata is empty", async () => {
    const role = await fetchRole(makeSession({ userMeta: { role: "admin" } }));
    expect(role).toBe("admin");
    expect(mockedFrom).not.toHaveBeenCalled();
  });

  it("falls back to the roles table", async () => {
    mockRolesTable({ data: { role: "social" } });
    const role = await fetchRole(makeSession());
    expect(role).toBe("social");
    expect(mockedFrom).toHaveBeenCalledWith("roles");
  });

  it("defaults to 'user' when the roles table has no row", async () => {
    mockRolesTable({ data: null });
    const role = await fetchRole(makeSession());
    expect(role).toBe("user");
  });
});

describe("isAdminRole", () => {
  it.each([
    ["super_admin", true],
    ["admin", false],
    ["user", false],
    ["social", false],
    [null, false],
  ])("isAdminRole(%s) === %s", (role, expected) => {
    expect(isAdminRole(role as never)).toBe(expected);
  });
});

describe("friendlyAuthError", () => {
  it.each([
    ["Invalid login credentials", "Incorrect email or password. Please try again."],
    ["Email not confirmed", "Please confirm your email address before signing in."],
    ["Network request failed", "Network error. Check your connection and try again."],
    ["fetch failed", "Network error. Check your connection and try again."],
    ["User banned from service", "User banned from service"],
  ])("maps %s", (raw, expected) => {
    expect(friendlyAuthError(raw)).toBe(expected);
  });
});

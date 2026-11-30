import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Input = { email: string; password: string; collectorId: string };

export const createCollectorAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: Input) => {
    const email = String(d?.email ?? "").trim().toLowerCase();
    const password = String(d?.password ?? "");
    const collectorId = String(d?.collectorId ?? "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email");
    if (password.length < 8) throw new Error("Password must be at least 8 characters");
    if (!collectorId) throw new Error("Choose a collector");
    return { email, password, collectorId };
  })
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const me = await supabaseAdmin.from("user_roles").select("role").eq("user_id", context.userId).maybeSingle();
    if (me.data?.role !== "admin") throw new Error("Admin access required");
    const col = await supabaseAdmin.from("collectors").select("id").eq("id", data.collectorId).maybeSingle();
    if (!col.data) throw new Error("Collector not found");
    const created = await supabaseAdmin.auth.admin.createUser({ email: data.email, password: data.password, email_confirm: true });
    if (created.error || !created.data.user) throw new Error(created.error?.message ?? "Could not create account");
    const role = await supabaseAdmin.from("user_roles").upsert({ user_id: created.data.user.id, role: "collector", collector_id: data.collectorId }, { onConflict: "user_id" });
    if (role.error) { await supabaseAdmin.auth.admin.deleteUser(created.data.user.id); throw new Error(role.error.message); }
    return { userId: created.data.user.id };
  });

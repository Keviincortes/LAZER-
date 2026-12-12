import { requireAdmin } from "@/lib/auth";
import { AdminShell } from "@/components/admin/shell";
import { AdminFlash } from "@/components/admin/flash";
import { getSettings } from "@/lib/settings";
import { queryOne } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const settings = getSettings();
  const pending = queryOne<{ total: number }>(
    "SELECT COUNT(*) AS total FROM orders WHERE status IN ('pendiente','contactado')"
  );

  return (
    <AdminShell admin={admin} logo={settings.store.logo} pendingOrders={Number(pending?.total ?? 0)}>
      <AdminFlash />
      {children}
    </AdminShell>
  );
}

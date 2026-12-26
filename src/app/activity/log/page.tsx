import { getLocale } from "@/lib/i18n/server";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/session";
import { recordSurfaceView } from "@/lib/telemetry";
import { ActivityLogForm } from "@/components/activity/activity-log-form";
import { ActivityLogEmpty } from "@/components/activity/activity-log-empty";

export const metadata = { title: "Log activity" };

export default async function LogActivityPage() {
  const user = await requireUser();
  await recordSurfaceView(user.id, "activity-log");
  const existing = await db.query.activities.findFirst({
    where: and(
      eq(schema.activities.userId, user.id),
      eq(schema.activities.provider, "manual")
    ),
  });
  return (
    <AppShell>
      <ActivityLogForm />
      {!existing && (
        <div className="mt-6">
          <ActivityLogEmpty locale={await getLocale()} />
        </div>
      )}
    </AppShell>
  );
}

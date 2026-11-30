import { requirePermission } from "@/lib/auth";
import { moduleByKey } from "@/lib/modules";
import Tabs from "@/components/tabs";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requirePermission("admin", "manage");
  return (
    <>
      <Tabs tabs={moduleByKey("admin")!.tabs!} />
      {children}
    </>
  );
}

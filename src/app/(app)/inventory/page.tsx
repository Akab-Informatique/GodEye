import { requirePermission } from "@/lib/auth";
import PageHeader from "@/components/page-header";

export default async function Inventory() {
  await requirePermission("inventory", "view");
  return (
    <>
      <PageHeader title="Inventory" sub="Equipment, products, warehouses and trucks across all working sites" />
      <div className="card p-8 text-sm text-muted">
        Next up: sync PSA Equipment, Products and Stock Locations, then add native stock tracking per site.
      </div>
    </>
  );
}

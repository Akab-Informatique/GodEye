import { requirePermission } from "@/lib/auth";
import PageHeader from "@/components/page-header";

export default async function Relationships() {
  await requirePermission("relationships", "view");
  return (
    <>
      <PageHeader title="Relationships" sub="Companies and contacts" />
      <div className="card p-8 text-sm text-muted">
        Next up: sync PSA Companies and Contacts (/Relationship/Company, /Relationship/Contact) into this module.
      </div>
    </>
  );
}

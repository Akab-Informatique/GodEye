import { db } from "@/lib/db";
import { saveRole, deleteRole } from "@/lib/actions-admin";
import { MODULES, type Action } from "@/lib/modules";
import PageHeader from "@/components/page-header";

const ACTIONS: Action[] = ["view", "create", "edit", "delete", "manage"];

function RoleForm({ role }: { role?: { id: string; name: string; description: string | null; permissions: { module: string; action: string }[] } }) {
  const has = (m: string, a: string) => role?.permissions.some((p) => p.module === m && p.action === a);
  return (
    <form action={saveRole} className="space-y-4">
      <input type="hidden" name="id" defaultValue={role?.id} />
      <div className="grid gap-3 md:grid-cols-2">
        <input name="name" required defaultValue={role?.name} placeholder="Role name" className="input" />
        <input name="description" defaultValue={role?.description ?? ""} placeholder="Description" className="input" />
      </div>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full">
          <thead className="bg-white/[.03]">
            <tr>
              <th className="th">Module</th>
              {ACTIONS.map((a) => (
                <th key={a} className="th text-center">{a}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {MODULES.map((m) => (
              <tr key={m.key}>
                <td className="td font-medium">{m.label}</td>
                {ACTIONS.map((a) => (
                  <td key={a} className="td text-center">
                    {m.actions.includes(a) ? (
                      <input type="checkbox" name="perm" value={`${m.key}:${a}`} defaultChecked={has(m.key, a)} />
                    ) : (
                      <span className="text-slate-300">-</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="btn">{role ? "Save role" : "Create role"}</button>
    </form>
  );
}

export default async function Roles() {
  const roles = await db.role.findMany({
    include: { permissions: true, _count: { select: { users: true } } },
    orderBy: { name: "asc" },
  });
  return (
    <>
      <PageHeader title="Roles & access" sub="Choose which modules and actions each role can use" />
      <div className="card mb-6 p-5">
        <h2 className="mb-3 text-sm font-semibold">New role</h2>
        <RoleForm />
      </div>
      <div className="space-y-3">
        {roles.map((r) => (
          <details key={r.id} className="card p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between">
              <div>
                <div className="font-medium">{r.name}</div>
                <div className="text-sm text-muted">{r.description}</div>
              </div>
              <span className="text-xs text-muted">{r._count.users} users</span>
            </summary>
            <div className="mt-4 border-t border-line pt-4">
              <RoleForm role={r} />
              {!r.system && r._count.users === 0 && (
                <form action={deleteRole} className="mt-3">
                  <input type="hidden" name="id" value={r.id} />
                  <button className="btn-ghost text-red-400">Delete role</button>
                </form>
              )}
            </div>
          </details>
        ))}
      </div>
    </>
  );
}

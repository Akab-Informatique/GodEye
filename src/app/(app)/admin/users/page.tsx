import { db } from "@/lib/db";
import { saveUser } from "@/lib/actions-admin";
import PageHeader from "@/components/page-header";

function UserForm({
  roles,
  sites,
  user,
}: {
  roles: { id: string; name: string }[];
  sites: { id: string; name: string }[];
  user?: { id: string; email: string; name: string; roleId: string; active: boolean; sites: { siteId: string }[] };
}) {
  return (
    <form action={saveUser} className="grid gap-3 md:grid-cols-6">
      <input type="hidden" name="id" defaultValue={user?.id} />
      <input name="name" required defaultValue={user?.name} placeholder="Full name" className="input md:col-span-1" />
      <input name="email" type="email" required defaultValue={user?.email} placeholder="Email" className="input md:col-span-2" />
      <select name="roleId" defaultValue={user?.roleId} className="input">
        {roles.map((r) => (
          <option key={r.id} value={r.id}>{r.name}</option>
        ))}
      </select>
      <input
        name="password"
        type="password"
        minLength={8}
        required={!user}
        placeholder={user ? "New password (optional)" : "Password (min 8)"}
        className="input"
      />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={user?.active ?? true} /> Active
      </label>
      <div className="flex flex-wrap items-center gap-4 text-sm md:col-span-5">
        <span className="text-muted">Sites:</span>
        {sites.map((s) => (
          <label key={s.id} className="flex items-center gap-1.5">
            <input
              type="checkbox"
              name="siteIds"
              value={s.id}
              defaultChecked={user?.sites.some((x) => x.siteId === s.id)}
            />
            {s.name}
          </label>
        ))}
      </div>
      <button className="btn">{user ? "Save" : "Add user"}</button>
    </form>
  );
}

export default async function Users() {
  const [users, roles, sites] = await Promise.all([
    db.user.findMany({ include: { role: true, sites: true }, orderBy: { name: "asc" } }),
    db.role.findMany({ orderBy: { name: "asc" } }),
    db.site.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <>
      <PageHeader title="Users" sub="Create accounts and assign a role and working sites" />
      <div className="card mb-6 p-5">
        <h2 className="mb-3 text-sm font-semibold">New user</h2>
        <UserForm roles={roles} sites={sites} />
      </div>
      <div className="space-y-3">
        {users.map((u) => (
          <details key={u.id} className="card group p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between">
              <div>
                <div className="font-medium">{u.name}</div>
                <div className="text-sm text-muted">{u.email}</div>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-full bg-brand/15 px-2.5 py-1 font-medium text-violet-300">{u.role.name}</span>
                {!u.active && <span className="rounded-full bg-red-500/10 px-2.5 py-1 font-medium text-red-300">Disabled</span>}
              </div>
            </summary>
            <div className="mt-4 border-t border-line pt-4">
              <UserForm roles={roles} sites={sites} user={u} />
            </div>
          </details>
        ))}
      </div>
    </>
  );
}

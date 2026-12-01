// Read-only client for the PSA (Proven Jobs) web app.
//
// Auth (temporary "Plan B" until Canam provides an official API key):
//   PSA_USERNAME / PSA_PASSWORD [/ PSA_SCHEMA]  -> the server logs in itself and re-logs in when the session lapses.
//   PSA_COOKIE (optional)                       -> a pasted browser Cookie header, used if no username is set.
// Use a dedicated, read-only PSA user for GodEye.
const base = () => (process.env.PSA_BASE_URL ?? "https://steamatic.psarcweb.com/PSAWeb").replace(/\/$/, "");
const UA = "GodEye-Sync/1.0";

class Jar {
  private m = new Map<string, string>();
  absorb(res: Response) {
    for (const line of res.headers.getSetCookie?.() ?? []) {
      const [pair] = line.split(";");
      const i = pair.indexOf("=");
      if (i > 0) this.m.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
    }
  }
  header() {
    return [...this.m].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  load(raw: string) {
    for (const part of raw.split(";")) {
      const i = part.indexOf("=");
      if (i > 0) this.m.set(part.slice(0, i).trim(), part.slice(i + 1).trim());
    }
  }
  names() {
    return this.m.keys();
  }
  get size() {
    return this.m.size;
  }
}

let jar: Jar | null = null;
let loggedIn = false;
let lastLogin = "";

const form = (o: Record<string, string>) => new URLSearchParams(o).toString();

async function login() {
  const user = process.env.PSA_USERNAME;
  const pass = process.env.PSA_PASSWORD;
  if (!user || !pass) throw new Error("Set PSA_USERNAME and PSA_PASSWORD (or PSA_COOKIE) in .env");
  const j = new Jar();
  const send = async (path: string, body?: string) => {
    const r = await fetch(base() + path, {
      method: body ? "POST" : "GET",
      redirect: "manual",
      headers: {
        "User-Agent": UA,
        Cookie: j.header(),
        ...(body ? { "Content-Type": "application/x-www-form-urlencoded", "X-Requested-With": "XMLHttpRequest" } : {}),
      },
      body,
    });
    j.absorb(r);
    return r;
  };

  await send("/Account/Login"); // picks up load-balancer cookies
  const sr = await send("/Account/ListSchemaDropdown", form({ Username: user, Password: pass }));
  if (!sr.ok) throw new Error("PSA login failed: username or password not accepted");
  const schemas = (await sr.json()) as { ID: number; Description: string }[];
  if (!schemas.length) throw new Error("PSA login: no database available for this user");
  const want = process.env.PSA_SCHEMA?.toLowerCase();
  const pick =
    (want && schemas.find((s) => String(s.ID) === want || s.Description.toLowerCase().includes(want))) ||
    (schemas.length === 1 ? schemas[0] : undefined);
  if (!pick) {
    throw new Error(`Set PSA_SCHEMA. Available: ${schemas.map((s) => `${s.ID}=${s.Description}`).join(", ")}`);
  }
  const lr = await send(
    "/Account/Login?ReturnUrl=%2FPSAWeb%2F",
    form({ Username: user, Password: pass, Schema: String(pick.ID) }),
  );
  const loc = lr.headers.get("location") ?? "";
  if (lr.status !== 302 || /Account\/Login|Error/i.test(loc)) {
    throw new Error(`PSA login rejected (status ${lr.status}, redirect ${loc || "none"})`);
  }
  // PSA hands the session over via /Account/Transfer?Token=... which sets the real auth cookie.
  let next: string | null = loc;
  for (let hop = 0; next && hop < 5; hop++) {
    const url: URL = new URL(next, base() + "/");
    const hr: Response = await fetch(url, { redirect: "manual", headers: { "User-Agent": UA, Cookie: j.header() } });
    j.absorb(hr);
    const l = hr.headers.get("location");
    next = hr.status >= 300 && hr.status < 400 && l ? l : null;
    if (next && /Account\/Login|Error/i.test(next)) throw new Error("PSA login transfer was rejected");
  }
  lastLogin = `login ok; cookies: ${[...j.names()].join(",")}`;
  jar = j;
  loggedIn = true;
}

async function ensureSession() {
  if (jar && (loggedIn || !process.env.PSA_USERNAME)) return;
  if (process.env.PSA_USERNAME) return login();
  if (!process.env.PSA_COOKIE) throw new Error("PSA credentials not configured");
  jar = new Jar();
  jar.load(process.env.PSA_COOKIE);
}

async function request(path: string, init: { method: "GET" | "POST"; body?: string }, retry = true): Promise<Response> {
  await ensureSession();
  const r = await fetch(base() + path, {
    method: init.method,
    redirect: "manual",
    headers: {
      "User-Agent": UA,
      Cookie: jar!.header(),
      "X-Requested-With": "XMLHttpRequest",
      ...(init.body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body: init.body,
  });
  jar!.absorb(r);
  if (r.status >= 300 && r.status < 400) {
    if (retry && process.env.PSA_USERNAME) {
      jar = null;
      loggedIn = false;
      return request(path, init, false);
    }
    throw new Error(`PSA session rejected (${r.status} -> ${r.headers.get("location")}); ${lastLogin}`);
  }
  if (!r.ok) {
    const body = (await r.text().catch(() => "")).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
    throw new Error(`PSA ${path} -> ${r.status}${body ? ": " + body : ""}`);
  }
  return r;
}

/** Form POST returning the raw body (for JSON endpoints that are not DataTables lists). */
export async function psaPost(path: string, data: Record<string, string>): Promise<string> {
  return (await request(path, { method: "POST", body: form(data) })).text();
}

export async function psaGet(path: string): Promise<string> {
  return (await request(path, { method: "GET" })).text();
}

type DataTable = { iTotalRecords: number; aaData: string[][] };

/** Page through a server-side DataTables endpoint (POST) and return every row. */
export async function psaList(
  path: string,
  columns: number,
  extra: Record<string, string> = {},
  pageSize = 50,
  onPage?: (rows: number) => void,
): Promise<string[][]> {
  const rows: string[][] = [];
  for (let start = 0; ; start += pageSize) {
    const body = form({
      sEcho: String(start / pageSize + 1),
      iColumns: String(columns),
      iDisplayStart: String(start),
      iDisplayLength: String(pageSize),
      // Some PSA lists 500 without sort info
      iSortingCols: "1",
      iSortCol_0: "0",
      sSortDir_0: "asc",
      sSearch: "",
      ...Object.fromEntries(
        Array.from({ length: columns }, (_, i) => [
          [`mDataProp_${i}`, String(i)],
          [`bSortable_${i}`, "true"],
          [`bSearchable_${i}`, "true"],
          [`sSearch_${i}`, ""],
        ]).flat(),
      ),
      ...extra,
    });
    const j = (await (await request(path, { method: "POST", body })).json()) as DataTable;
    rows.push(...j.aaData);
    onPage?.(rows.length);
    if (rows.length >= j.iTotalRecords || j.aaData.length === 0) break;
  }
  return rows;
}

export const clean = (s: string | undefined) => (s ?? "").replace(/&nbsp;/g, " ").trim();

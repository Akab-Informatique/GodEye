// Read-only client for the PSA (Proven Jobs) web app. It reuses an authenticated browser
// session cookie (PSA_COOKIE) and calls the same JSON endpoints the PSA UI uses.
const base = () => (process.env.PSA_BASE_URL ?? "https://steamatic.psarcweb.com/PSAWeb").replace(/\/$/, "");

function headers(): Record<string, string> {
  const cookie = process.env.PSA_COOKIE;
  if (!cookie) throw new Error("PSA_COOKIE is not set");
  return {
    Cookie: cookie.includes("=") ? cookie : `.ASPXAUTH=${cookie}`,
    "X-Requested-With": "XMLHttpRequest",
  };
}

export async function psaGet(path: string): Promise<string> {
  const r = await fetch(base() + path, { headers: headers(), redirect: "manual" });
  if (r.status >= 300 && r.status < 400) throw new Error("PSA session expired - refresh PSA_COOKIE");
  if (!r.ok) throw new Error(`PSA ${path} -> ${r.status}`);
  return r.text();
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
    const body = new URLSearchParams({
      sEcho: String(start / pageSize + 1),
      iColumns: String(columns),
      iDisplayStart: String(start),
      iDisplayLength: String(pageSize),
      ...extra,
    });
    const r = await fetch(base() + path, {
      method: "POST",
      headers: { ...headers(), "Content-Type": "application/x-www-form-urlencoded" },
      body,
      redirect: "manual",
    });
    if (r.status >= 300 && r.status < 400) throw new Error("PSA session expired - refresh PSA_COOKIE");
    if (!r.ok) throw new Error(`PSA ${path} -> ${r.status}`);
    const j = (await r.json()) as DataTable;
    rows.push(...j.aaData);
    onPage?.(rows.length);
    if (rows.length >= j.iTotalRecords || j.aaData.length === 0) break;
  }
  return rows;
}

export const clean = (s: string | undefined) => (s ?? "").replace(/&nbsp;/g, " ").trim();

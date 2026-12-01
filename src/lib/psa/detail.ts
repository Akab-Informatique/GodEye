import * as cheerio from "cheerio";
import { psaGet, psaPost, psaList, clean } from "./client";

// Everything on a PSA job screen, tab by tab. Read-only (GET + DataTables list POSTs).
export type Tab =
  | { title: string; kind: "fields"; fields: { label: string; value: string }[] }
  | { title: string; kind: "table"; columns: string[]; rows: string[][] }
  | { title: string; kind: "text"; text: string };
export type JobDetail = { fetchedAt: string; tabs: Record<string, Tab> };

const txt = (s: string) =>
  clean(cheerio.load(`<div>${s}</div>`)("div").text().replace(/\s+/g, " "));

function fieldsOf($: cheerio.CheerioAPI, scope: string) {
  const out: { label: string; value: string }[] = [];
  $(`${scope} input, ${scope} select, ${scope} textarea`).each((_, el) => {
    const e = $(el);
    const type = e.attr("type");
    const tag = String(e.prop("tagName")).toLowerCase();
    if (type === "hidden" || type === "submit" || type === "button" || type === "file") return;
    const id = e.attr("id");
    const label = (id && $(`label[for="${id}"]`).first().text().trim()) || "";
    if (!label) return;
    let value: string;
    if (tag === "select") value = e.find("option[selected]").first().text().trim();
    else if (type === "checkbox" || type === "radio") value = e.attr("checked") !== undefined ? "Yes" : "No";
    else if (tag === "textarea") value = e.text().trim();
    else value = (e.attr("value") ?? "").trim();
    if (value) out.push({ label, value });
  });
  return out;
}

function headers(html: string, n: number) {
  const $ = cheerio.load(html);
  const seen: string[] = [];
  $("th").each((_, th) => {
    const t = clean($(th).text());
    if (t && !seen.includes(t)) seen.push(t);
  });
  return Array.from({ length: n }, (_, i) => seen[i] ?? `Col ${i + 1}`);
}

async function listTab(
  title: string,
  fragment: string,
  ajax: string,
  cols: number,
  names?: string[],
  drop: number[] = [],
): Promise<Tab> {
  const rows = await psaList(ajax, cols, {}, 100);
  const cols_ = names ?? headers(await psaGet(fragment), cols);
  const keep = cols_.map((_, i) => i).filter((i) => !drop.includes(i));
  return {
    title,
    kind: "table",
    columns: keep.map((i) => cols_[i]),
    rows: rows.map((r) => keep.map((i) => txt(r[i] ?? ""))),
  };
}

const str = (v: unknown) => (v == null ? "" : String(v));
const msDate = (v: unknown) => {
  const m = /\/Date\((-?\d+)/.exec(str(v));
  return m ? new Date(Number(m[1])).toLocaleString("en-CA", { dateStyle: "medium", timeStyle: "short" }) : "";
};

const safe = async (title: string, fn: () => Promise<Tab>): Promise<Tab> => {
  try {
    return await fn();
  } catch (e) {
    return { title, kind: "text", text: `Could not load: ${(e as Error).message}` };
  }
};

export async function fetchJobDetail(id: number): Promise<JobDetail> {
  const edit = cheerio.load(await psaGet(`/Job/Job/Edit/${id}`));
  const tabs: Record<string, Tab> = {};
  const group = (key: string, title: string, scope: string) =>
    (tabs[key] = { title, kind: "fields", fields: fieldsOf(edit, scope) });
  group("info", "Info", "#InfoTab");
  group("dates", "Dates", "#DateTab");
  group("site", "Site", "#SiteTab");
  group("custom", "Custom fields", "#CustomTab");

  const jobs = await Promise.all([
    safe("Relationships", () =>
      listTab(
        "Relationships",
        `/Relationship/AllRelationships/List?linkID=${id}&linkSource=Job&UpdateTargetId=RelationshipTab`,
        `/Relationship/AllRelationships/ListFilter?linkID=${id}&linkSource=Job`,
        12,
        ["Primary", "Type", "Name", "Contact", "Address", "Phone", "Email", "Role", "x", "x", "x", "x"],
        [0, 8, 9, 10, 11],
      ),
    ),
    safe("Notes", () =>
      listTab(
        "Notes",
        "",
        `/Relationship/Log/ListFilter?linkID=${id}&linkSource=Job&isCustomer=False`,
        12,
        ["#", "Date", "Due", "Done", "Author", "Subject", "Recipients", "Type", "Note", "Visibility", "x", "x"],
        [0, 6, 10, 11],
      ),
    ),
    safe("Materials", () =>
      listTab(
        "Materials",
        `/Job/Cost/List?linkID=${id}&UpdateTargetId=MaterialTab&Source=Job`,
        `/Job/Cost/ListFilter?jobID=${id}`,
        10,
      ),
    ),
    safe("Equipment", () =>
      listTab(
        "Equipment",
        `/Job/JobEquipment/List?linkID=${id}&UpdateTargetId=EquipmentTab&Source=Job`,
        `/Job/JobEquipment/ListFilter?linkID=${id}`,
        12,
      ),
    ),
    safe("Schedule", () =>
      listTab(
        "Schedule",
        `/Job/Job/ScheduleList?jobID=${id}`,
        `/Job/Job/ScheduleListFilter?jobID=${id}`,
        8,
      ),
    ),
    safe("Financials", async () => {
      const $ = cheerio.load(await psaGet(`/Job/Financial/List?linkID=${id}&UpdateTargetId=FinancialTab&Source=Job`));
      const rows: string[][] = [];
      $("table tr").each((_, tr) => {
        const cells = $(tr)
          .find("th,td")
          .map((__, c) => clean($(c).text()))
          .get();
        if (cells.some(Boolean)) rows.push(cells);
      });
      return { title: "Financials", kind: "table", columns: rows[0] ?? [], rows: rows.slice(1) };
    }),
    safe("Work orders", async () => {
      const j = JSON.parse(
        await psaPost("/Job/WorkOrder/SearchWoList", {
          jobID: String(id), searchList: "[]", sortField: "", sortDirection: "", showOpenWOOnly: "false",
        }),
      ) as { Data: Record<string, unknown>[] };
      const money = (v: unknown) => (typeof v === "number" ? `$${v.toLocaleString("en-CA", { minimumFractionDigits: 2 })}` : "");
      return {
        title: "Work orders",
        kind: "table",
        columns: ["Number", "Phase", "Start", "End", "Total price", "Total cost", "Locked", "Invoice", "Voucher", "Created by", "Created"],
        rows: (j.Data ?? []).map((w) => [
          str(w.Number), str(w.Phase), msDate(w.Start), msDate(w.End), money(w.TotalPrice), money(w.TotalCost),
          w.Locked ? "Yes" : "No", str(w.Invoice), str(w.Voucher), str(w.CreatedBy), msDate(w.Created),
        ]),
      };
    }),
    safe("Attachments", async () => {
      const q = new URLSearchParams({
        linkID: String(id), linkSource: "Job", fileType: "filterAll", filterMode: "listView", page: "0",
        searchText: "", orderCriteria: "fileOriginalCreationDate Desc", displayPerPage: "500",
        searchCriteria: "Name", parentUploadID: "-1",
      });
      const j = JSON.parse(await psaPost(`/Upload/ListFile?${q}`, {})) as { files?: Record<string, unknown>[] };
      return {
        title: "Attachments",
        kind: "table",
        columns: ["Name", "Type", "Size", "Visibility", "Created by", "Created"],
        rows: (j.files ?? []).map((f) => [
          str(f.name), str(f.type), `${Math.round(Number(f.size ?? 0) / 1024)} KB`, f.isPublic ? "Public" : "Private",
          str(f.createdBy), msDate(f.created),
        ]),
      };
    }),
  ]);
  const keys = ["relationships", "notes", "materials", "equipment", "schedule", "financials", "workorders", "attachments"];
  keys.forEach((k, i) => (tabs[k] = jobs[i]));
  // PSA draws its timeline in the browser from the job's dates, so build it from them.
  const events = (tabs.dates as { fields: { label: string; value: string }[] }).fields
    .map((f) => ({ ...f, t: new Date(f.value).getTime() }))
    .filter((f) => !Number.isNaN(f.t))
    .sort((x, y) => x.t - y.t);
  tabs.timeline = { title: "Timeline", kind: "table", columns: ["Date", "Event"], rows: events.map((e) => [e.value.replace(" 12:00 AM", ""), e.label]) };
  return { fetchedAt: new Date().toISOString(), tabs };
}

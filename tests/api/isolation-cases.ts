import { pdf, type Person, upload } from "./helpers";
import { sheetPhoto } from "./sheet-photo";

// The plan allows a few programs, so the cases share one.
const program = async (p: Person) => ((await p.ok("GET", "/api/programs")).programs[0] ?? (await p.ok("POST", "/api/programs", { name: "SECRET-A" })).program).id as string;
const person = async (p: Person, name = "SECRET-A Person") => (await p.ok("POST", "/api/people", { name })).person.id as string;
const session = async (p: Person) => (await p.ok("POST", "/api/sessions", { program_id: await program(p), date: "2026-10-05", title: "SECRET-A" })).session.id as string;
const funder = async (p: Person) => (await p.ok("POST", "/api/funders", { name: "SECRET-A", layout: "city", programs: [await program(p)] })).funder.id as string;
const report = async (p: Person) => (await p.ok("POST", "/api/reports", { funder_id: await funder(p), title: "SECRET-A", from_date: "2026-10-01", to_date: "2026-12-31" })).report.id as string;
export async function sheet(p: Person, names = ["Rosa Delgado"], sessionId?: string) {
  const f = upload("sheet.jpg", await sheetPhoto(names));
  f.set("session_id", sessionId ?? (await session(p)));
  return (await p.ok("POST", "/api/sheets", f)).sheet as { id: string; state: string };
}

/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/programs/[id]": { make: async (p) => `/api/programs/${await program(p)}`, change: { name: "stolen" } },
  "/api/people/[id]": { make: async (p) => `/api/people/${await person(p)}`, change: { name: "stolen" } },
  "/api/pairs/[id]": { make: async (p) => `/api/pairs/${(await p.ok("POST", "/api/pairs", { a: await person(p, "Ann Bell"), b: await person(p, "Anne Bell"), same: true })).choice.id}` },
  "/api/outcomes/[id]": { make: async (p) => `/api/outcomes/${(await p.ok("POST", "/api/outcomes", { program_id: await program(p), name: "SECRET-A" })).outcome.id}`, change: { person_id: "x", date: "2026-10-05", reached: true } },
  "/api/sessions/[id]": { make: async (p) => `/api/sessions/${await session(p)}`, change: { title: "stolen" } },
  "/api/sessions/[id]/visits": { make: async (p) => `/api/sessions/${await session(p)}/visits`, change: { person_id: "x", here: true } },
  "/api/sheets/[id]": { make: async (p) => `/api/sheets/${(await sheet(p)).id}` },
  "/api/sheets/[id]/read": { make: async (p) => `/api/sheets/${(await sheet(p)).id}/read` },
  "/api/rows/[id]": { make: async (p) => `/api/rows/${(await p.ok("GET", `/api/sheets/${(await sheet(p)).id}`)).rows[0].id}`, change: { skip: true } },
  "/api/funders/[id]": { make: async (p) => `/api/funders/${await funder(p)}`, change: { name: "stolen" } },
  "/api/reports/[id]": { make: async (p) => `/api/reports/${await report(p)}`, change: { do: "sent" } },
  "/api/reports/[id]/file": { make: async (p) => `/api/reports/${await report(p)}/file?as=csv` },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/contact", "/api/billing/webhook"];

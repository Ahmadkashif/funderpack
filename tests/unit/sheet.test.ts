import fs from "node:fs";
import { expect, test } from "vitest";
import { openPhoto } from "@/engine/sheet/find";
import { readSheet } from "@/engine/sheet/read";
import { peopleIn } from "@/engine/files/people-list";

test("a photo taken at an angle, on a dark desk, in uneven light", async () => {
  const on = ["Rosa Delgado", "Walter Simms", "Mei Tran", "Harold Finch", "Denise Okafor", "Luis Barrera", "Patricia Nolan", "Pat Nolan", "June Whitaker", "Gloria Mendez"];
  const got = (await readSheet(await openPhoto(fs.readFileSync("public/sample-sheet.jpg")), on.map((n) => ({ id: n, names: [n] }))))!;
  expect(got.roles).toEqual(["name", "time"]);
  // Lou Barrera and Edna Pruitt are not on the list, so a person decides.
  expect(got.rows.map((r) => r.accepted)).toEqual(["Rosa Delgado", "Mei Tran", "Pat Nolan", "Walter Simms", "Gloria Mendez", "Denise Okafor", null, "June Whitaker", null, "Harold Finch"]);
}, 30_000);

test("a pasted list: quotes, swapped columns, US dates, impossible dates and a plain list", () => {
  expect(peopleIn('Birth date,Last name,First name\n2/30/1950,"O\'Neil, Jr.",Ann\n12/1/1950,Diaz,Luz')).toMatchObject([{ name: "Ann O'Neil, Jr.", birth: null }, { name: "Luz Diaz", birth: "1950-12-01" }]);
  expect(peopleIn("Lopez, Maria\n\nJames Carter").map((p) => p.name)).toEqual(["Lopez, Maria", "James Carter"]);
});

import { expect, test } from "vitest";
import { join, signUp } from "./helpers";
import { sheet } from "./isolation-cases";
import { db } from "@/server/db";

test("a member can't delete the photo of a sign-in sheet", async () => {
  const o = await signUp(), m = await join(o), { id } = await sheet(o);
  const { file_id } = db().prepare("select file_id from sheet where id = ?").get(id) as { file_id: string };
  expect((await m.call("DELETE", `/api/files/${file_id}`)).status).toBe(409);
  expect((await o.get(`/api/files/${file_id}`)).status).toBe(200);
  // Deleting the sheet still takes its photo with it.
  await o.ok("DELETE", `/api/sheets/${id}`);
  expect((await o.get(`/api/files/${file_id}`)).status).toBe(404);
});

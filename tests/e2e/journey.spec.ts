import { expect, test } from "@playwright/test";
import { sheetPhoto } from "../api/sheet-photo";
import { checkPage, lastMail, linkIn, newEmail, password, signIn, signUp } from "./helpers";

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});
const site = ["/", "/how-it-works", "/pricing", "/method", "/help", "/contact", "/privacy", "/terms", "/print", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"];

test("from sign-up to a sent report, with a photo and a second spelling", async ({ page }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await signUp(page, "Owner", "Elm Street Center");
  await page.getByLabel("Program name").fill("Lunch club");
  await page.getByRole("button", { name: "Add program" }).click();
  await expect(page.getByText("Lunch club").first()).toBeVisible();

  await page.goto("/app/people");
  await page.getByText("Add many people at once").click();
  await page.getByLabel("Paste rows from your spreadsheet").fill("Name,Birth date,ZIP\nMaria Lopez,1950-02-03,69901\nJames Carter,1948-07-09,69901\nPatricia Nolan,1951-01-30,69902");
  await page.getByRole("button", { name: "Add these people" }).click();
  await expect(page.getByText("Added 3.")).toBeVisible();
  await checkPage(page);

  await page.goto("/app/sessions");
  await page.getByLabel("Date").fill("2026-10-06");
  await page.getByRole("button", { name: "Add session" }).click();
  await page.waitForURL(/sessions\/[\w-]+$/);
  await checkPage(page);
  await page.getByLabel("Photo of the sign-in sheet").setInputFiles({ name: "sheet.jpg", mimeType: "image/jpeg", buffer: Buffer.from(await sheetPhoto(["Maria Lopez", "James Carter", "Pat Nolan"])) });
  await page.getByRole("button", { name: "Read this sheet" }).click();
  await page.waitForURL(/sheets\/[\w-]+$/, { timeout: 60_000 });
  await expect(page.getByLabel("Row 1").getByText("matched by the app")).toBeVisible();
  await checkPage(page);

  // The third row is a spelling the list does not have. Type it, then say who it is.
  const row = page.getByLabel("Row 3");
  await expect(row.getByText("Who is this?")).toBeVisible();
  await row.getByRole("textbox").or(row.getByRole("combobox")).fill("Pat Nolan");
  await row.getByRole("button", { name: "Save", exact: true }).click();
  await expect(row.getByText("Is this the same person as")).toBeVisible();
  await checkPage(page);
  // Loading the page again keeps the question.
  await page.reload();
  await expect(row.getByText("Is this the same person as")).toBeVisible();
  await row.getByRole("button", { name: "Same person" }).click();
  await expect(row.getByText("Is this the same person as")).toHaveCount(0);

  await page.goto("/app/funders");
  await page.getByLabel("Funder's name").fill("City of Elm");
  await page.getByRole("button", { name: "Add funder" }).click();
  await expect(page.getByText("City of Elm").first()).toBeVisible();
  await page.goto("/app/reports");
  await page.getByLabel("Report title").fill("October to December");
  await page.getByLabel("First day").fill("2026-10-01");
  await page.getByLabel("Last day").fill("2026-12-31");
  await page.getByRole("button", { name: "Make report" }).click();
  await page.waitForURL(/reports\/[\w-]+$/);
  // Three people signed, one of them under a second spelling of a name on file.
  await expect(page.locator("button.figure").first()).toHaveText("3");
  await page.getByRole("button", { name: "Mark as sent" }).click();
  await expect(page.getByText("Marked as sent on")).toBeVisible();
  await checkPage(page);
  // Opened again, the report follows the records. The copy that was sent stays, to read and to download.
  await page.getByRole("button", { name: "Open again" }).click();
  await page.getByRole("button", { name: "Yes, open again" }).click();
  await expect(page.getByRole("button", { name: "Mark as sent" })).toBeVisible();
  await checkPage(page);
  await page.getByRole("link", { name: /^Sent .* by / }).click();
  await expect(page.getByText("It can't be changed.")).toBeVisible();
  await expect(page.locator("button.figure").first()).toHaveText("3");
  const [copy] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "PDF" }).click()]);
  expect(copy.suggestedFilename()).toMatch(/^City of Elm October to December sent \d{4}-\d{2}-\d{2}\.pdf$/);
  await checkPage(page);
  await page.getByRole("link", { name: "The report as it is now" }).click();
  await page.getByRole("button", { name: "Delete report" }).click();
  await expect(page.getByText("The copy of what was sent goes too.")).toBeVisible();
  await page.getByRole("button", { name: "Keep it" }).click();
  expect(errors).toEqual([]);
});

test("the sample: a number opens its records, and the file has no names", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try it with sample data" }).click();
  await page.waitForURL("**/app");
  await expect(page.getByText("This is sample data, set to Jan 4, 2027")).toBeVisible();
  await expect(page.getByText("Due Jan 15, 2027")).toBeVisible();
  await expect(page.getByText("Late, due")).toHaveCount(0);
  // Read the made-up sheet, which is a photo taken at an angle.
  await page.goto("/app/sessions");
  await page.getByRole("link", { name: "Tuesday lunch" }).first().click();
  await page.getByRole("button", { name: "Read the made-up sheet" }).click();
  await page.waitForURL(/sheets\/[\w-]+$/, { timeout: 60_000 });
  await expect(page.getByText("matched by the app")).toHaveCount(8);
  await expect(page.getByText("Who is this?")).toHaveCount(2);
  await checkPage(page);
  await page.goto("/app/reports");
  await page.locator('main a[href^="/app/reports/"]').first().click();
  await page.waitForURL(/reports\/[\w-]+$/);
  const figure = page.locator("button.figure").first(), n = Number((await figure.innerText()).trim());
  await figure.click();
  await expect(page.locator("dialog[open]")).toBeVisible();
  await expect(page.locator("dialog[open] ul").first().locator("li")).toHaveCount(n);
  await checkPage(page);
  await page.keyboard.press("Escape");
  const got = page.waitForEvent("download");
  await page.locator('a[href$="as=pdf"]').click();
  expect((await got).suggestedFilename()).toMatch(/\.pdf$/);
  for (const path of ["/app", "/app/sessions", "/app/people", "/app/outcomes", "/app/funders", "/app/reports", "/app/history"]) { await page.goto(path); await checkPage(page); }
});

test("invite, reset the password, export and delete", async ({ page, browser }, info) => {
  const email = await signUp(page), guest = newEmail("guest");
  await page.goto("/app/settings");
  await page.getByLabel("Email of the person to invite").fill(guest);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext(), theirs = await other.newPage();
  await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Corner Shop" })).toBeVisible();
  await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest");
  await theirs.getByLabel("Password").fill(password);
  await theirs.getByRole("button", { name: "Create account and join" }).click();
  await theirs.waitForURL("**/app");
  await theirs.goto("/app/settings");
  await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0);
  // The zone came from the browser when the workspace was made. Only an owner can change it.
  const zone = page.getByRole("combobox", { name: "Time zone" });
  await page.goto("/app/settings"); await expect(zone).toHaveValue(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone));
  await zone.selectOption("America/Los_Angeles"); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.")).toBeVisible();
  await page.reload(); await expect(zone).toHaveValue("America/Los_Angeles"); await theirs.goto("/app/settings");
  await expect(theirs.getByText("Pacific. An owner can change it.")).toBeVisible(); await expect(theirs.getByRole("combobox", { name: "Time zone" })).toHaveCount(0);
  await other.close();

  await page.goto("/app");
  if (info.project.name === "phone") await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await page.goto("/forgot");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email)));
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password");
  for (const path of ["/app/settings", "/app/account"]) { await page.goto(path); await checkPage(page); }
  await page.goto("/app/settings");
  const zip = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download everything" }).click();
  expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete workspace" }).click();
  await page.getByRole("button", { name: "Yes, delete workspace" }).click();
  await page.waitForURL("**/welcome");
});

test("the menu opens on a phone, and the contact form sends", async ({ page }, info) => {
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu" });
  if (info.project.name === "phone") { await menu.click(); await checkPage(page); } else await expect(menu).toBeHidden();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Help" }).click();
  await page.waitForURL("**/help");
  await page.goto("/contact");
  await page.getByLabel("Your name").fill("Sam");
  await page.getByLabel("Your email").fill("sam@example.com");
  await page.getByLabel("Message", { exact: true }).fill("How do I print a sheet?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Thank you. We have your message.")).toBeVisible();
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every public page is accessible and fits the screen", async ({ page }) => {
  for (const path of site) { await page.goto(path); await checkPage(page); }
});

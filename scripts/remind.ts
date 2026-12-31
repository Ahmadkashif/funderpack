// Sends due-date reminders once. The running app also does this by itself every hour.
import { remind } from "../src/product/remind.ts";
import { closeDb } from "../src/server/db.ts";
console.log(`${await remind()} reports are due soon.`);
closeDb();

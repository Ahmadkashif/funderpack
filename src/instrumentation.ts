/** Runs once when the server starts. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { remind } = await import("./product/remind");
  const run = () => remind().catch((e) => console.error("Reminders failed", e));
  setTimeout(run, 60_000).unref();
  setInterval(run, 3600_000).unref();
}

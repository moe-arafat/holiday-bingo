export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.DATABASE_URL) {
    const { ensureMigrated } = await import("./lib/migrate");
    await ensureMigrated();
  }
}

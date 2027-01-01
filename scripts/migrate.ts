import { loadLocalEnv } from "./load-env";

loadLocalEnv();

async function main(): Promise<void> {
  const ifEnv = process.argv.includes("--if-env");
  if (!process.env.DATABASE_URL) {
    if (ifEnv) {
      console.log("DATABASE_URL is not set, skipping migration.");
      return;
    }
    console.error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.",
    );
    process.exitCode = 1;
    return;
  }

  try {
    // The Neon endpoint name (not a secret) shows which database branch a build uses.
    const endpoint = new URL(process.env.DATABASE_URL).hostname.split(".")[0];
    console.log(`Database endpoint: ${endpoint}`);
  } catch {
    // Not a URL; nothing to show.
  }
  const { runMigration } = await import("../src/lib/migrate");
  await runMigration();
  console.log("Database schema is ready.");
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Migration failed.";
  console.error(message.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgresql://…"));
  process.exitCode = 1;
});

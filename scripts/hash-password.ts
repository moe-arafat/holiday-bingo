import { hashSync } from "bcryptjs";

const password = process.argv[2];
if (!password) {
  console.error("Usage: npm run hash-password -- <password>");
  process.exit(1);
}

const hashed = hashSync(password, 12);
process.stdout.write(`${hashed}\n`);
console.error(
  `For .env.local, escape each $: ${hashed.replaceAll("$", "\\$")}`,
);

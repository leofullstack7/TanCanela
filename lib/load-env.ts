import { config } from "dotenv";
import { resolve } from "node:path";

const root = process.cwd();
const opts = { quiet: true } as const;
config({ path: resolve(root, ".env"), ...opts });
config({ path: resolve(root, ".env.local"), override: true, ...opts });
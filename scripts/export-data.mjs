/* Writes the built-in content (src/data/portfolio.js) as JSON.
   Use it as the contract for your API: return this shape (all of it, or just the parts you want to override).
     npm run export:data                 → public/portfolio.sample.json
     npm run export:data -- out.json     → any path */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import portfolio from "../src/data/portfolio.js";

const out = resolve(process.argv[2] || "public/portfolio.sample.json");
writeFileSync(out, JSON.stringify(portfolio, null, 2) + "\n");
console.log("wrote", out);

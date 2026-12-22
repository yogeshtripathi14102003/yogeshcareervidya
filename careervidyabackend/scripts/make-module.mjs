// `npm run make:module -- <name> [--base /api/v1/<path>]`
// Scaffolds src/modules/<name>/ with routes, controller, service, validation
// and index, then registers it in src/modules/index.js.
import { existsSync, mkdirSync, writeFileSync, readFileSync } from "fs";
import { join } from "path";

const [, , rawName, ...rest] = process.argv;
if (!rawName || !/^[a-z][a-zA-Z0-9]*$/.test(rawName)) {
  console.error("Usage: npm run make:module -- <camelCaseName> [--base /api/v1/path]");
  process.exit(1);
}
const name = rawName;
const baseIdx = rest.indexOf("--base");
const basePath = baseIdx >= 0 ? rest[baseIdx + 1] : `/api/v1/${name.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())}`;
const Pascal = name[0].toUpperCase() + name.slice(1);
const dir = join("src", "modules", name);

if (existsSync(dir)) {
  console.error(`Module already exists: ${dir}`);
  process.exit(1);
}
mkdirSync(dir, { recursive: true });

const files = {
  [`${name}.validation.js`]: `import { z } from "zod";

export const idParam = z.object({ id: z.string().regex(/^[a-f\\d]{24}$/i, "Invalid id") });

export const create${Pascal}Schema = z.object({
  name: z.string().trim().min(1).max(200),
});

export const update${Pascal}Schema = create${Pascal}Schema.partial().refine((v) => Object.keys(v).length > 0, "Nothing to update");
`,
  [`${name}.service.js`]: `// Business logic only — no req/res.
// import ${Pascal} from "../../../models/<folder>/${Pascal}.js";
import { ApiError } from "../../common/utils/ApiError.js";

export const ${name}Service = {
  async list() {
    return [];
  },

  async getById(id) {
    throw ApiError.notFound(\`${Pascal} \${id} not found\`);
  },

  async create(input) {
    return input;
  },

  async update(id, changes) {
    return { _id: id, ...changes };
  },

  async remove(id) {
    return { _id: id };
  },
};
`,
  [`${name}.controller.js`]: `import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { ${name}Service } from "./${name}.service.js";

export const list = asyncHandler(async (_req, res) => sendSuccess(res, { data: await ${name}Service.list() }));
export const getOne = asyncHandler(async (req, res) => sendSuccess(res, { data: await ${name}Service.getById(req.params.id) }));
export const create = asyncHandler(async (req, res) => created(res, { data: await ${name}Service.create(req.body) }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, { data: await ${name}Service.update(req.params.id, req.body) }));
export const remove = asyncHandler(async (req, res) => {
  await ${name}Service.remove(req.params.id);
  sendSuccess(res, { message: "Deleted" });
});
`,
  [`${name}.routes.js`]: `import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import * as ctrl from "./${name}.controller.js";
import * as v from "./${name}.validation.js";

const router = Router();

router.get("/", ctrl.list);
router.get("/:id", validate({ params: v.idParam }), ctrl.getOne);
router.post("/", ...guards.admin, validate({ body: v.create${Pascal}Schema }), ctrl.create);
router.put("/:id", ...guards.admin, validate({ params: v.idParam, body: v.update${Pascal}Schema }), ctrl.update);
router.delete("/:id", ...guards.admin, validate({ params: v.idParam }), ctrl.remove);

export default router;
`,
  "index.js": `import router from "./${name}.routes.js";

export { ${name}Service } from "./${name}.service.js";
export default { name: "${name}", basePath: "${basePath}", router };
`,
};

for (const [file, content] of Object.entries(files)) writeFileSync(join(dir, file), content);

// Register in src/modules/index.js
const registry = join("src", "modules", "index.js");
let src = readFileSync(registry, "utf8");
// New modules go BEFORE `lead` (it applies auth to everything under /api/v1 that is mounted after it).
if (!src.includes('import lead from "./lead/index.js";') || !src.includes("  lead, // MUST stay last")) {
  console.error("❌ Could not find the `lead` anchors in src/modules/index.js — register the module by hand.");
  process.exit(1);
}
src = src.replace('import lead from "./lead/index.js";', `import ${name} from "./${name}/index.js";\nimport lead from "./lead/index.js";`);
src = src.replace("  lead, // MUST stay last", `  ${name},\n  lead, // MUST stay last`);
writeFileSync(registry, src);

console.log(`✅ Created ${dir} (mounted at ${basePath}) and registered it in src/modules/index.js`);
console.log("   Inserted before `lead` in MODULES (lead must stay last).");

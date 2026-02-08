import { build as esbuild } from "esbuild";
import { build as viteBuild } from "vite";
import { rm, readFile, copyFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";

// server deps to bundle to reduce openat(2) syscalls
// which helps cold start times
const allowlist = [
  "@google/generative-ai",
  "axios",
  "connect-pg-simple",
  "cors",
  "date-fns",
  "drizzle-orm",
  "drizzle-zod",
  "express",
  "express-rate-limit",
  "express-session",
  "jsonwebtoken",
  "memorystore",
  "multer",
  "nanoid",
  "nodemailer",
  "openai",
  "passport",
  "passport-local",
  "pg",
  "stripe",
  "uuid",
  "ws",
  "xlsx",
  "zod",
  "zod-validation-error",
];

async function buildAll() {
  await rm("dist", { recursive: true, force: true });

  console.log("building client...");
  await viteBuild();

  // Copy static HTML files to dist/public for Vercel
  const staticHtmlFiles = [
    "index.html",
    "report.html",
    "dashboard.html",
    "map.html",
    "login.html",
    "signup.html",
    "authority.html",
  ];

  const publicDir = path.resolve(import.meta.dirname, "dist", "public");
  for (const file of staticHtmlFiles) {
    const src = path.resolve(import.meta.dirname, file);
    const dest = path.resolve(publicDir, file);
    if (existsSync(src)) {
      await copyFile(src, dest);
      console.log(`Copied ${file} to dist/public`);
    }
  }

  // Copy CSS and JS directories
  const dirsToCopy = ["css", "js", "assets", "attached_assets"];
  for (const dir of dirsToCopy) {
    const src = path.resolve(import.meta.dirname, dir);
    const dest = path.resolve(publicDir, dir);
    if (existsSync(src)) {
      await mkdir(dest, { recursive: true });
      const { execSync } = await import("child_process");
      if (process.platform === "win32") {
        execSync(`xcopy /E /I /Y "${src}" "${dest}"`);
      } else {
        execSync(`cp -r "${src}" "${dest}"`);
      }
      console.log(`Copied ${dir}/ to dist/public`);
    }
  }

  console.log("building server...");
  const pkg = JSON.parse(await readFile("package.json", "utf-8"));
  const allDeps = [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ];
  const externals = allDeps.filter((dep) => !allowlist.includes(dep));

  await esbuild({
    entryPoints: ["server/index.ts"],
    platform: "node",
    bundle: true,
    format: "cjs",
    outfile: "dist/index.cjs",
    define: {
      "process.env.NODE_ENV": '"production"',
    },
    minify: true,
    external: externals,
    logLevel: "info",
  });
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});

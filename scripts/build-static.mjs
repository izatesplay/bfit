import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const ROOT_DIR = process.cwd();
const OUT_DIR = path.join(ROOT_DIR, 'out');
const STAGING_DIR = path.join(os.tmpdir(), `bfit-static-export-${Date.now()}`);

const COPY_ITEMS = [
  'app',
  'components',
  'hooks',
  'lib',
  'public',
  'next.config.ts',
  'postcss.config.mjs',
  'tsconfig.json',
  'package.json',
  'next-env.d.ts',
];

function shouldSkipPath(srcPath) {
  const rel = path.relative(ROOT_DIR, srcPath).split(path.sep).join('/');
  // Exclude server-only API routes from pure static HTML export
  if (rel === 'app/api' || rel.startsWith('app/api/')) return true;
  // Exclude temporary media attachments from upload bundle
  if (rel === 'public/assets' || rel.startsWith('public/assets/')) return true;
  return false;
}

async function copyFiltered(src, dest) {
  if (shouldSkipPath(src)) return;
  const stat = await fs.stat(src);
  if (stat.isDirectory()) {
    await fs.mkdir(dest, { recursive: true });
    const entries = await fs.readdir(src);
    for (const entry of entries) {
      await copyFiltered(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.copyFile(src, dest);
  }
}

function runNextBuild(cwd) {
  return new Promise((resolve, reject) => {
    const nextBin = path.join(ROOT_DIR, 'node_modules', '.bin', 'next');
    const child = spawn(nextBin, ['build'], {
      cwd,
      stdio: 'inherit',
      env: {
        ...process.env,
        NODE_ENV: 'production',
        STATIC_EXPORT: '1',
      },
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Static build exited with code ${code}`));
    });
  });
}

async function main() {
  console.log('Preparing isolated static export for bfit club...');
  await fs.mkdir(STAGING_DIR, { recursive: true });

  try {
    for (const item of COPY_ITEMS) {
      const src = path.join(ROOT_DIR, item);
      try {
        await fs.access(src);
      } catch {
        continue;
      }
      await copyFiltered(src, path.join(STAGING_DIR, item));
    }

    // Switch layout dynamic flag strictly inside the staging copy so the live server app stays untouched
    const stagedLayoutPath = path.join(STAGING_DIR, 'app', 'layout.tsx');
    const layoutContent = await fs.readFile(stagedLayoutPath, 'utf8');
    const staticLayout = layoutContent.replace(
      /export const dynamic\s*=\s*['"]force-dynamic['"];?/,
      "export const dynamic = 'force-static';"
    );
    await fs.writeFile(stagedLayoutPath, staticLayout, 'utf8');

    // Reuse installed dependencies without copying node_modules
    await fs.symlink(path.join(ROOT_DIR, 'node_modules'), path.join(STAGING_DIR, 'node_modules'), 'dir');

    // Run Next.js static export build
    await runNextBuild(STAGING_DIR);

    const stagedOut = path.join(STAGING_DIR, 'out');
    await fs.rm(OUT_DIR, { recursive: true, force: true });
    await fs.cp(stagedOut, OUT_DIR, { recursive: true });

    // Ensure .htaccess is present for Apache/LiteSpeed shared hosts
    const htaccessSrc = path.join(ROOT_DIR, 'public', '.htaccess');
    const htaccessDest = path.join(OUT_DIR, '.htaccess');
    try {
      await fs.copyFile(htaccessSrc, htaccessDest);
    } catch {
      // Optional
    }

    console.log(`\nStatic files generated successfully in: ${OUT_DIR}`);
    console.log('Upload the contents of the "out" folder to your shared hosting public_html directory.');
  } finally {
    await fs.rm(STAGING_DIR, { recursive: true, force: true }).catch(() => undefined);
  }
}

main().catch((err) => {
  console.error('Static export failed:', err);
  process.exit(1);
});

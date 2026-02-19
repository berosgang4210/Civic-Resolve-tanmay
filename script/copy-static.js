import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const outDir = path.resolve(__dirname, '..', 'dist', 'public');

// Ensure output directory exists
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

// Copy HTML files
const htmlFiles = [
  'index.html',
  'report.html',
  'dashboard.html',
  'map.html',
  'login.html',
  'signup.html',
  'authority.html',
  'worker.html',
  'forgot-password.html',
  'reset-password.html'
];

htmlFiles.forEach(file => {
  const src = path.resolve(__dirname, '..', file);
  const dest = path.resolve(outDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`✓ Copied ${file}`);
  }
});

// Copy directories
const dirs = ['css', 'js', 'assets', 'attached_assets', 'animation'];

dirs.forEach(dir => {
  const src = path.resolve(__dirname, '..', dir);
  const dest = path.resolve(outDir, dir);
  if (fs.existsSync(src)) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    // Use platform-agnostic copy
    if (process.platform === 'win32') {
      execSync(`xcopy /E /I /Y "${src}\\*" "${dest}\\"`, { stdio: 'inherit' });
    } else {
      execSync(`cp -r "${src}/"* "${dest}/"`, { stdio: 'inherit' });
    }
    console.log(`✓ Copied ${dir}/`);
  }
});

console.log('Static files copied successfully!');


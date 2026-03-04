import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rootDir = path.resolve(__dirname, '..');
const outDir = path.resolve(rootDir, 'dist', 'public');

// Ensure output directory exists
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

// Helper: recursively copy a directory using fs.cpSync (Node 16.7+)
function copyDir(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`⚠ Source not found, skipping: ${src}`);
    return;
  }
  fs.cpSync(src, dest, { recursive: true, force: true });
  console.log(`✓ Copied ${path.basename(src)}/`);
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
  const src = path.resolve(rootDir, file);
  const dest = path.resolve(outDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`✓ Copied ${file}`);
  } else {
    console.warn(`⚠ HTML file not found, skipping: ${file}`);
  }
});

// Copy static asset directories
const dirs = ['css', 'js', 'assets', 'attached_assets', 'animation'];

dirs.forEach(dir => {
  const src = path.resolve(rootDir, dir);
  const dest = path.resolve(outDir, dir);
  copyDir(src, dest);
});

console.log('✅ Static files copied successfully!');

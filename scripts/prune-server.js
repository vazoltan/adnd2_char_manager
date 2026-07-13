/**
 * Pre-build script: prunes server devDependencies to reduce Electron bundle size.
 * 
 * Server savings: ~50MB (typescript, @babel, zod, caniuse-lite, @types, etc.)
 * Locale cleanup is handled by afterPack hook (scripts/after-pack.js).
 * 
 * Run with: node scripts/prune-server.js
 * Restore with: node scripts/prune-server.js --restore
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const SERVER_DIR = path.join(__dirname, '..', 'server');
const SERVER_NM = path.join(SERVER_DIR, 'node_modules');
const BACKUP_NM = path.join(SERVER_DIR, 'node_modules.bak');

function removeDir(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function getSize(dir) {
  let size = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) size += getSize(full);
    else size += fs.statSync(full).size;
  }
  return size;
}

function formatMB(bytes) {
  return (bytes / 1024 / 1024).toFixed(1);
}

if (process.argv.includes('--restore')) {
  // Restore original node_modules
  if (fs.existsSync(BACKUP_NM)) {
    removeDir(SERVER_NM);
    fs.renameSync(BACKUP_NM, SERVER_NM);
    console.log('✅ Restored server/node_modules from backup');
  } else {
    console.log('⚠️  No backup found, running npm install instead');
    execSync('npm install', { cwd: SERVER_DIR, stdio: 'inherit' });
  }
  process.exit(0);
}

// Prune server devDependencies
console.log('\n📦 Pruning server devDependencies...');
if (fs.existsSync(BACKUP_NM)) {
  removeDir(BACKUP_NM);
}
if (fs.existsSync(SERVER_NM)) {
  const originalSize = getSize(SERVER_NM);
  fs.renameSync(SERVER_NM, BACKUP_NM);
  console.log(`  Backed up server/node_modules (${formatMB(originalSize)}MB)`);

  console.log('  Installing production dependencies only...');
  execSync('npm install --production', { cwd: SERVER_DIR, stdio: 'inherit' });

  const prunedSize = getSize(SERVER_NM);
  console.log(`  ✅ Server: ${formatMB(prunedSize)}MB (was ${formatMB(originalSize)}MB, saved ${formatMB(originalSize - prunedSize)}MB)`);
}

console.log('\n🎉 Server pruning complete! Locale cleanup runs via afterPack hook.\n');

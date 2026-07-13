/**
 * electron-builder afterPack hook: removes unnecessary locale .pak files
 * from the unpacked output directory before NSIS installer is created.
 * 
 * Keeps only Hungarian and English locales.
 * Saves ~32MB from the final installer.
 */

const path = require('path');
const fs = require('fs');

const KEEP_LOCALES = ['hu.pak', 'en-us.pak'];

module.exports = async function afterPack(context) {
  const localesDir = path.join(context.appOutDir, 'locales');

  if (!fs.existsSync(localesDir)) {
    console.log('⚠️  No locales directory found, skipping locale cleanup');
    return;
  }

  const allLocales = fs.readdirSync(localesDir).filter(f => f.endsWith('.pak'));
  const toRemove = allLocales.filter(f => !KEEP_LOCALES.includes(f));

  if (toRemove.length === 0) {
    console.log('✅ No unnecessary locale files to remove');
    return;
  }

  let savedBytes = 0;
  for (const file of toRemove) {
    const filePath = path.join(localesDir, file);
    savedBytes += fs.statSync(filePath).size;
    fs.unlinkSync(filePath);
  }

  const savedMB = (savedBytes / 1024 / 1024).toFixed(1);
  console.log(`🗑️  Removed ${toRemove.length} locale files (kept: ${KEEP_LOCALES.join(', ')}) — saved ${savedMB}MB`);
};

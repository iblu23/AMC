#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Simple wrapper that uses `pandoc` if available, otherwise falls back to printing message.
// Install pandoc on the system to enable PDF generation: `sudo apt-get install pandoc` or use package manager.

function run() {
  const mdPath = path.resolve(process.argv[2] || 'docs/biznesplan_Piotr_Sliwinski_Szczecin.md');
  const outPath = path.resolve(process.argv[3] || 'docs/biznesplan_Piotr_Sliwinski_Szczecin.pdf');

  if (!fs.existsSync(mdPath)) {
    console.error('Markdown file not found:', mdPath);
    process.exit(2);
  }

  try {
    execSync(`pandoc "${mdPath}" -o "${outPath}" --pdf-engine=wkhtmltopdf`, { stdio: 'inherit' });
    console.log('PDF wygenerowany:', outPath);
  } catch (err) {
    console.error('Nie udało się wygenerować PDF. Zainstaluj `pandoc` i `wkhtmltopdf` lub użyj innego narzędzia.');
    process.exit(1);
  }
}

run();

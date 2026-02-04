#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const srcDir = path.join(__dirname, '..', 'src');

function fixTranslationSyntax(content) {
    // Fix patterns like {t('key' } to {t('key')}
    // This regex looks for t(' followed by any characters, then ' followed by space and }
    let fixed = content.replace(/\{t\((['"`])([^'"`]+)\1\s+\}/g, '{t($1$2$1)}');
    
    // Fix patterns like {t('key' }{' '} to {t('key')}{' '}
    fixed = fixed.replace(/\{t\((['"`])([^'"`]+)\1\s+\}\{/g, '{t($1$2$1)}{');
    
    return fixed;
}

function processFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    const fixed = fixTranslationSyntax(content);
    
    if (content !== fixed) {
        fs.writeFileSync(filePath, fixed, 'utf8');
        console.log(`Fixed: ${filePath}`);
        return true;
    }
    return false;
}

function walkDir(dir) {
    let fixedCount = 0;
    const files = fs.readdirSync(dir);
    
    for (const file of files) {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        
        if (stat.isDirectory()) {
            fixedCount += walkDir(filePath);
        } else if (file.endsWith('.jsx') || file.endsWith('.js') || file.endsWith('.tsx') || file.endsWith('.ts')) {
            if (processFile(filePath)) {
                fixedCount++;
            }
        }
    }
    
    return fixedCount;
}

console.log('Fixing translation syntax errors...');
const fixedCount = walkDir(srcDir);
console.log(`\nFixed ${fixedCount} files.`);

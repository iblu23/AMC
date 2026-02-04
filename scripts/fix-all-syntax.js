#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const srcDir = path.join(__dirname, '..', 'src');

function fixSyntaxErrors(content) {
    let fixed = content;
    
    // Fix missing closing parenthesis in conditional JSX: } -> )}
    fixed = fixed.replace(/(\s+)\}/gm, (match, spaces, offset) => {
        // Check if this is likely a missing closing paren in JSX conditional
        const before = content.substring(Math.max(0, offset - 100), offset);
        if (before.includes('&&') && before.includes('(') && !before.includes('))')) {
            const openParens = (before.match(/\(/g) || []).length;
            const closeParens = (before.match(/\)/g) || []).length;
            if (openParens > closeParens) {
                return spaces + ')}';
            }
        }
        return match;
    });
    
    // Fix extra closing braces in object literals: )}) -> })
    fixed = fixed.replace(/\)\}\)/g, '})');
    
    // Fix missing closing parenthesis after template literals in JSX
    fixed = fixed.replace(/\{t\((['"`])([^'"`]+)\1\s+\}/g, '{t($1$2$1)}');
    
    return fixed;
}

function processFile(filePath) {
    try {
        const content = fs.readFileSync(filePath, 'utf8');
        const fixed = fixSyntaxErrors(content);
        
        if (content !== fixed) {
            fs.writeFileSync(filePath, fixed, 'utf8');
            console.log(`Fixed: ${filePath}`);
            return true;
        }
        return false;
    } catch (err) {
        console.error(`Error processing ${filePath}:`, err.message);
        return false;
    }
}

function walkDir(dir) {
    let fixedCount = 0;
    const files = fs.readdirSync(dir);
    
    for (const file of files) {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        
        if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
            fixedCount += walkDir(filePath);
        } else if (file.endsWith('.jsx') || file.endsWith('.js')) {
            if (processFile(filePath)) {
                fixedCount++;
            }
        }
    }
    
    return fixedCount;
}

console.log('Fixing syntax errors...');
const fixedCount = walkDir(srcDir);
console.log(`\nFixed ${fixedCount} files.`);

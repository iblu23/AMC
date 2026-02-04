import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const srcDir = path.join(__dirname, '..', 'src');

function removeTypeAnnotations(content) {
    content = content.replace(/import\s+type\s+\{[^}]+\}\s+from\s+['"][^'"]+['"];?\s*/g, '');
    content = content.replace(/import\s+\{([^}]+)\}\s+from/g, (match, imports) => {
        const cleanImports = imports.replace(/\s+type\s+/g, ' ').trim();
        return `import {${cleanImports}} from`;
    });
    content = content.replace(/:\s*React\.FC<[^>]*>/g, '');
    content = content.replace(/:\s*React\.ReactNode/g, '');
    content = content.replace(/:\s*React\.ReactElement/g, '');
    content = content.replace(/:\s*JSX\.Element/g, '');
    content = content.replace(/<([A-Z][a-zA-Z0-9]*(?:\[[^\]]*\])?(?:\s*\|\s*[A-Z][a-zA-Z0-9]*)*?)>/g, '');
    content = content.replace(/:\s*string\b/g, '');
    content = content.replace(/:\s*number\b/g, '');
    content = content.replace(/:\s*boolean\b/g, '');
    content = content.replace(/:\s*void\b/g, '');
    content = content.replace(/:\s*any\b/g, '');
    content = content.replace(/:\s*unknown\b/g, '');
    content = content.replace(/:\s*null\b/g, '');
    content = content.replace(/:\s*undefined\b/g, '');
    content = content.replace(/:\s*\([^)]*\)\s*=>/g, ' =>');
    content = content.replace(/function\s+([a-zA-Z0-9_]+)\s*\([^)]*\):\s*[a-zA-Z0-9_<>[\]|&\s]+\s*\{/g, 'function $1() {');
    content = content.replace(/const\s+([a-zA-Z0-9_]+)\s*:\s*[^=]+=\s*/g, 'const $1 = ');
    content = content.replace(/let\s+([a-zA-Z0-9_]+)\s*:\s*[^=]+=\s*/g, 'let $1 = ');
    content = content.replace(/var\s+([a-zA-Z0-9_]+)\s*:\s*[^=]+=\s*/g, 'var $1 = ');
    content = content.replace(/const\s+([a-zA-Z0-9_]+)\s*:\s*[^;]+;/g, 'const $1;');
    content = content.replace(/let\s+([a-zA-Z0-9_]+)\s*:\s*[^;]+;/g, 'let $1;');
    content = content.replace(/interface\s+[A-Z][a-zA-Z0-9]*\s*\{[^}]*\}\s*/g, '');
    content = content.replace(/type\s+[A-Z][a-zA-Z0-9]*\s*=\s*[^;]+;\s*/g, '');
    content = content.replace(/export\s+interface\s+[A-Z][a-zA-Z0-9]*\s*\{[^}]*\}\s*/g, '');
    content = content.replace(/export\s+type\s+[A-Z][a-zA-Z0-9]*\s*=\s*[^;]+;\s*/g, '');
    content = content.replace(/as\s+[A-Z][a-zA-Z0-9<>[\]|&\s]+/g, '');
    content = content.replace(/\)\s*:\s*[a-zA-Z0-9_<>[\]|&\s]+\s*=>/g, ') =>');
    content = content.replace(/\(\s*([a-zA-Z0-9_]+)\s*:\s*[^)]+\)/g, '($1)');
    content = content.replace(/\?\./g, '?.');
    content = content.replace(/\?\?/g, '??');
    
    return content;
}

function convertFile(filePath) {
    const ext = path.extname(filePath);
    if (!['.ts', '.tsx'].includes(ext)) return;
    
    const newExt = ext === '.tsx' ? '.jsx' : '.js';
    const newPath = filePath.replace(new RegExp(`\\${ext}$`), newExt);
    
    if (fs.existsSync(newPath)) {
        console.log(`Skipping ${filePath} - JS version already exists`);
        return;
    }
    
    try {
        let content = fs.readFileSync(filePath, 'utf8');
        content = removeTypeAnnotations(content);
        
        fs.writeFileSync(newPath, content, 'utf8');
        console.log(`Converted: ${filePath} -> ${newPath}`);
    } catch (error) {
        console.error(`Error converting ${filePath}:`, error.message);
    }
}

function walkDir(dir) {
    const files = fs.readdirSync(dir);
    
    for (const file of files) {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        
        if (stat.isDirectory()) {
            if (!['node_modules', 'dist', '.git'].includes(file)) {
                walkDir(filePath);
            }
        } else {
            convertFile(filePath);
        }
    }
}

console.log('Starting TypeScript to JavaScript conversion...');
walkDir(srcDir);
console.log('Conversion complete!');

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const srcDir = path.join(__dirname, '..', 'src');

function fixParentheses(content) {
    // Fix t('key' } patterns - missing closing parenthesis
    content = content.replace(/t\(([^)]+)\s+\}/g, 't($1)}');
    
    // Fix function calls with missing closing parenthesis before }
    content = content.replace(/\(([^)]+)\s+\}/g, '($1)}');
    
    // Fix .toUpperCase( } patterns
    content = content.replace(/\.toUpperCase\(\s*\}/g, '.toUpperCase()}');
    
    // Fix map callbacks with ) } instead of ))}
    content = content.replace(/\)\s+\}\s*$/gm, '))}');
    
    return content;
}

function processFile(filePath) {
    const ext = path.extname(filePath);
    if (!['.js', '.jsx'].includes(ext)) return;
    
    try {
        let content = fs.readFileSync(filePath, 'utf8');
        const originalContent = content;
        
        content = fixParentheses(content);
        
        if (content !== originalContent) {
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`Fixed: ${filePath}`);
        }
    } catch (error) {
        console.error(`Error processing ${filePath}:`, error.message);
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
            processFile(filePath);
        }
    }
}

console.log('Fixing all parentheses issues...');
walkDir(srcDir);
console.log('Parentheses fixes complete!');

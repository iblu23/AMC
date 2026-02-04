import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const srcDir = path.join(__dirname, '..', 'src');

function finalCleanup(content) {
    // Remove malformed ': null}' patterns from object properties
    content = content.replace(/\)\s*:\s*null\}/g, ' }');
    
    // Remove ': null' from object property values
    content = content.replace(/:\s*t\([^)]+\)\s*:\s*null/g, (match) => {
        return match.replace(/\s*:\s*null/, '');
    });
    
    // Fix Array type annotations in useState
    content = content.replace(/useState<Array<\{[^}]+\}>>\(/g, 'useState(');
    
    // Remove remaining type annotations from useState
    content = content.replace(/useState<[^>]+>\(/g, 'useState(');
    
    return content;
}

function processFile(filePath) {
    const ext = path.extname(filePath);
    if (!['.js', '.jsx'].includes(ext)) return;
    
    try {
        let content = fs.readFileSync(filePath, 'utf8');
        const originalContent = content;
        
        content = finalCleanup(content);
        
        if (content !== originalContent) {
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`Cleaned: ${filePath}`);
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

console.log('Running final cleanup...');
walkDir(srcDir);
console.log('Final cleanup complete!');

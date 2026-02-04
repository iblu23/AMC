import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const srcDir = path.join(__dirname, '..', 'src');

function fixTypeScriptSyntax(content) {
    // Fix useState with generic types including Array types
    content = content.replace(/useState<[^>]+>\(/g, 'useState(');
    content = content.replace(/useState<Array<[^>]+>>\(/g, 'useState(');
    
    // Fix useRef with generic types
    content = content.replace(/useRef<[^>]+>\(/g, 'useRef(');
    
    // Fix useMemo with generic types
    content = content.replace(/useMemo<[^>]+>\(/g, 'useMemo(');
    
    // Fix useCallback with generic types
    content = content.replace(/useCallback<[^>]+>\(/g, 'useCallback(');
    
    // Fix import.meta.glob with generic types
    content = content.replace(/import\.meta\.glob\([^)]+\)\s*as\s+Record<[^>]+>/g, (match) => {
        return match.replace(/\s*as\s+Record<[^>]+>/, '');
    });
    
    // Fix remaining ") , string>" patterns
    content = content.replace(/\)\s*,\s*string>/g, ')');
    
    // Fix "extends Component<Props, State>" patterns
    content = content.replace(/extends\s+Component<[^>]+>/g, 'extends Component');
    
    // Fix function return type annotations like "): State {"
    content = content.replace(/\):\s*[A-Z][a-zA-Z0-9<>[\]|&\s]*\s*\{/g, (match) => {
        return ') {';
    });
    
    // Fix object property shorthand with arrow functions "enter => ({" to "enter: () => ({"
    content = content.replace(/(\w+)\s*=>\s*\(\{/g, '$1: () => ({');
    
    // Fix window type assertions like "window as { Sentry?: ... }"
    content = content.replace(/const\s+(\w+)\s*=\s*window\s*\{[^}]+\};/g, '');
    content = content.replace(/const\s+(\w+)\s*=\s*window\s+as\s+\{[^}]+\};/g, '');
    
    // Fix type annotations in variable declarations
    content = content.replace(/const\s+(\w+):\s*\{[^}]+\}\s*=/g, 'const $1 =');
    
    // Fix React.FC and similar types
    content = content.replace(/:\s*React\.FC<[^>]*>/g, '');
    content = content.replace(/:\s*FC<[^>]*>/g, '');
    
    // Fix Array type annotations in useState
    content = content.replace(/useState<Array<\{[^}]+\}>>\(/g, 'useState(');
    
    // Fix incomplete ternary operators with missing else clause
    content = content.replace(/\)\s*\}/g, ') : null}');
    
    return content;
}

function processFile(filePath) {
    const ext = path.extname(filePath);
    if (!['.js', '.jsx'].includes(ext)) return;
    
    try {
        let content = fs.readFileSync(filePath, 'utf8');
        const originalContent = content;
        
        content = fixTypeScriptSyntax(content);
        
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
            if (!['node_modules', 'dist', '.git', '3d'].includes(file)) {
                walkDir(filePath);
            }
        } else {
            processFile(filePath);
        }
    }
}

console.log('Fixing TypeScript syntax in JavaScript files...');
walkDir(srcDir);
console.log('Syntax fixes complete!');

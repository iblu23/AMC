import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const fonts = [
    'Inter',
    'Open+Sans',
    'Roboto',
    'Lato',
    'Montserrat',
    'Poppins',
    'Raleway',
    'Source+Sans+3',
    'Nunito',
    'Work+Sans',
    'DM+Sans',
    'Outfit',
    'Plus+Jakarta+Sans',
    'Josefin+Sans',
    'Quicksand',
    'Cabin',
    'Karla',
    'Rubik',
    'Manrope',
    'Space+Grotesk',
    'Sora',
    'Quattrocento+Sans',
    'Playfair+Display',
    'Merriweather',
    'Libre+Baskerville',
    'EB+Garamond',
    'Lora',
    'Crimson+Text',
    'Bitter',
    'Prata',
    'Cinzel',
    'Cinzel+Decorative',
    'Spectral',
    'Vollkorn',
];

const outputDir = path.join(__dirname, '../public/fonts');
if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

fonts.forEach((font) => {
    const url = `https://fonts.googleapis.com/css2?family=${font.replace(/\s+/g, '+')}:wght@400;700&display=swap`;
    const filePath = path.join(outputDir, `${font.replace(/\s+/g, '-')}.css`);

    https
        .get(url, (res) => {
            if (res.statusCode === 200) {
                const file = fs.createWriteStream(filePath);
                res.pipe(file);
                file.on('finish', () => {
                    file.close();
                    console.log(`Downloaded: ${font}`);
                });
            } else {
                console.error(`Failed to download ${font}: ${res.statusCode}`);
            }
        })
        .on('error', (err) => {
            console.error(`Error downloading ${font}:`, err.message);
        });
});

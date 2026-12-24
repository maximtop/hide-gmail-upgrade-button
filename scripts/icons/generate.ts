/**
 * @file Renders the extension icon PNG set from the master SVGs in
 * assets/icon/ into src/assets/icons/, and the large one only Safari ships into
 * src/safari/assets/icons/. Run via `pnpm icons` after changing
 * the master artwork; the generated PNGs are committed.
 */

import fs from 'node:fs';
import path from 'node:path';

import sharp from 'sharp';

import { SAFARI_APP_ICON_SIZE } from '../constants';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');

const MASTER_SVG = path.join(ROOT_DIR, 'assets/icon/icon.svg');

const MASTER_SVG_16 = path.join(ROOT_DIR, 'assets/icon/icon-16.svg');

const OUTPUT_DIR = path.join(ROOT_DIR, 'src/assets/icons');

const SAFARI_OUTPUT_DIR = path.join(ROOT_DIR, 'src/safari/assets/icons');

/**
 * SVG rasterization density: high enough that every target size downscales
 * from a sharp oversampled render instead of upscaling.
 */
const SVG_DENSITY = 300;

/**
 * Icon sizes required by the manifest, mapped to their master file and output
 * directory — 16 px uses the thick-slash variant so the white line survives downscaling.
 */
const EXPORTS: readonly { size: number; source: string; directory: string }[] = [
    { size: 16, source: MASTER_SVG_16, directory: OUTPUT_DIR },
    { size: 32, source: MASTER_SVG, directory: OUTPUT_DIR },
    { size: 48, source: MASTER_SVG, directory: OUTPUT_DIR },
    { size: 128, source: MASTER_SVG, directory: OUTPUT_DIR },
    { size: SAFARI_APP_ICON_SIZE, source: MASTER_SVG, directory: SAFARI_OUTPUT_DIR },
];

/**
 * Renders all icon sizes.
 */
const main = async (): Promise<void> => {
    for (const { size, source, directory } of EXPORTS) {
        fs.mkdirSync(directory, { recursive: true });
        const output = path.join(directory, `icon-${size}.png`);
        await sharp(source, { density: SVG_DENSITY })
            .resize(size, size)
            .png()
            .toFile(output);
        console.log(`rendered ${path.relative(ROOT_DIR, output)}`);
    }
};

main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
});

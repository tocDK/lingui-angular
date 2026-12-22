#!/usr/bin/env node
import chokidar from 'chokidar';
import { join } from 'node:path';
import { cleanExtracted, extractTemplates } from './extract-templates.mjs';
const cwd = process.cwd();
const cmd = process.argv[2] ?? 'extract';
function loadConfig() {
    // Minimal: sensible defaults covering both standalone apps and Angular workspaces.
    return { include: ['src/**/*.html', 'projects/**/src/**/*.html'], outDir: '.lingui-extracted' };
}
async function main() {
    const cfg = loadConfig();
    if (cmd === 'clean') {
        cleanExtracted(cwd, cfg.outDir);
        console.log(`[lingui-angular] cleaned ${join(cwd, cfg.outDir)}`);
        return;
    }
    const watch = process.argv.includes('--watch');
    const run = () => {
        const result = extractTemplates({ cwd, include: cfg.include, outDir: cfg.outDir });
        for (const w of result.warnings) {
            console.warn(`[lingui-angular] ${w.file}:${w.line}:${w.column} — ${w.reason}`);
        }
        console.log(`[lingui-angular] wrote ${result.shimsWritten} shim(s)`);
    };
    run();
    if (watch) {
        // chokidar >= 4 has no glob support: watch the static directory prefix of
        // each include pattern and filter events down to template files.
        const roots = [
            ...new Set(cfg.include.map((p) => p.split(/[*?[{]/)[0].replace(/\/$/, '') || '.')),
        ];
        const watcher = chokidar.watch(roots, {
            cwd,
            ignoreInitial: true,
            ignored: (path, stats) => /(^|[\\/])(node_modules|\.git|dist|\.angular)([\\/]|$)/.test(path) ||
                (!!stats?.isFile() && !path.endsWith('.html')),
        });
        watcher.on('all', (_event, path) => {
            if (!path.endsWith('.html'))
                return;
            try {
                run();
            }
            catch (err) {
                console.error('[lingui-angular] extraction error:', err);
            }
        });
        console.log('[lingui-angular] watching for template changes…');
    }
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});

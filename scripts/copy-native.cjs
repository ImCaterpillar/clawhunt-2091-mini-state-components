const { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { buildSync } = require('esbuild');
const path = require('node:path');

const project = path.join(__dirname, '..');
const native = path.join(project, 'build');
cpSync(path.join(project, 'miniprogram'), native, {
  recursive: true,
  filter: (file) => !file.endsWith('.ts'),
});
const vendor = path.join(native, 'miniprogram_npm', 'tdesign-miniprogram');
const installed = path.join(project, 'node_modules', 'tdesign-miniprogram');
rmSync(vendor, { recursive: true, force: true });
mkdirSync(vendor, { recursive: true });
for (const dependency of [
  'icon', 'button', 'loading', 'common', 'mixins', 'config-provider', 'locale', 'miniprogram_npm',
]) {
  cpSync(path.join(installed, 'miniprogram_dist', dependency), path.join(vendor, dependency), {
    recursive: true,
    filter: (file) => !file.endsWith('.d.ts'),
  });
}
cpSync(path.join(installed, 'LICENSE'), path.join(vendor, 'LICENSE'));

for (const name of ['button', 'icon', 'loading']) {
  buildSync({
    entryPoints: [path.join(installed, 'miniprogram_dist', name, `${name}.js`)],
    outfile: path.join(vendor, name, `${name}.js`),
    bundle: true, platform: 'neutral', target: 'es2019', format: 'cjs',
    alias: { tslib: path.join(vendor, 'miniprogram_npm', 'tslib', 'index.js') },
  });
}
const iconStyle = path.join(vendor, 'icon/icon.wxss');
writeFileSync(iconStyle, readFileSync(iconStyle, 'utf8').replace(/@font-face\s*\{[^}]+\}/g, ''));

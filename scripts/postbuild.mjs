import { copyFileSync, writeFileSync } from 'node:fs';
copyFileSync('docs/index.html', 'docs/404.html');
writeFileSync('docs/.nojekyll', '');
console.log('postbuild: 404.html and .nojekyll written');

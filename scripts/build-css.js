const fs = require('fs');
const path = require('path');
const postcss = require('postcss');
const tailwindcss = require('tailwindcss');
const autoprefixer = require('autoprefixer');
const chokidar = require('chokidar');

const tailwindConfigPath = path.resolve(__dirname, '../tailwind.config.js');
const inputPath = path.resolve(__dirname, '../src/renderer/styles.css');
const outputPath = path.resolve(__dirname, '../src/renderer/dist/dist.css');
const watchMode = process.argv.includes('--watch');

async function build() {
  try {
    const css = fs.readFileSync(inputPath, 'utf8');
    const processor = postcss([
      tailwindcss({ config: tailwindConfigPath }),
      autoprefixer()
    ]);
    const result = await processor.process(css, {
      from: inputPath,
      to: outputPath
    });
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, result.css, 'utf8');
    if (result.map) {
      fs.writeFileSync(`${outputPath}.map`, result.map.toString(), 'utf8');
    }
    console.log(`Built ${path.relative(process.cwd(), outputPath)}`);
  } catch (error) {
    console.error('Failed to build CSS:', error);
    if (!watchMode) {
      process.exitCode = 1;
    }
  }
}

if (watchMode) {
  build();
  const watcher = chokidar.watch([
    inputPath,
    path.resolve(__dirname, '../src/renderer/**/*.vue'),
    tailwindConfigPath
  ], {
    ignoreInitial: true
  });
  watcher.on('all', () => build());
  console.log('Watching for CSS changes...');
} else {
  build();
}

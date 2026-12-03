import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';

const STAGING_HOSTING_URL = 'https://tzavman-qa-staging.web.app/';
const PROD_GH_PAGES_URL = 'https://abkss001-art.github.io/python-task/';

const envArg = process.argv.find((a) => a.startsWith('--env='));
const targetEnv = envArg ? envArg.slice('--env='.length).trim().toLowerCase() : '';

if (targetEnv !== 'staging' && targetEnv !== 'prod') {
  console.error('ERROR: Must specify target environment explicitly!');
  console.error('  Staging (Pre-Prod): npm run deploy:staging  (or: node deploy.mjs --env=staging)');
  console.error('  Production (Live):  npm run deploy:prod     (or: node deploy.mjs --env=prod)');
  process.exit(1);
}

const isStaging = targetEnv === 'staging';
const distDir = path.resolve(process.cwd(), 'dist');
const assetsDir = path.join(distDir, 'assets');

if (!fs.existsSync(distDir) || !fs.existsSync(assetsDir)) {
  console.error('ERROR: dist/ not found. Build first before deploying.');
  process.exit(1);
}

// 1. Cross-environment safety guard: inspect built JS bundles & manifest so Prod and Staging can NEVER be swapped!
const jsFiles = fs.readdirSync(assetsDir).filter((f) => f.endsWith('.js'));
const bundleText = jsFiles
  .map((f) => fs.readFileSync(path.join(assetsDir, f), 'utf8'))
  .join('\n');

const hasStagingDb = bundleText.includes('tzavman-qa-staging-default-rtdb');
const hasProdDb = bundleText.includes('tzavman-qa-default-rtdb');
const hasStagingBannerText = bundleText.includes('Pre-Prod');
const hasFirebaseApiKey = /AIza[0-9A-Za-z_-]{35}/.test(bundleText);

if (!hasFirebaseApiKey) {
  console.error(
    `SAFETY BLOCK: dist/ is missing VITE_FIREBASE_API_KEY! Ensure QA/.env.${isStaging ? 'staging' : 'production'}.local is present before building.`
  );
  process.exit(1);
}

if (isStaging) {
  if (!hasStagingDb || hasProdDb || !hasStagingBannerText) {
    console.error(
      'SAFETY BLOCK: dist/ does NOT look like a clean Staging build (must include tzavman-qa-staging-default-rtdb & Pre-Prod banner, and MUST NOT include tzavman-qa-default-rtdb). Run `npm run build:staging` first!'
    );
    process.exit(1);
  }
} else {
  if (!hasProdDb || hasStagingDb) {
    console.error(
      'SAFETY BLOCK: dist/ does NOT look like a clean Production build (must include tzavman-qa-default-rtdb and MUST NOT include tzavman-qa-staging-default-rtdb). Run `npm run build` first!'
    );
    process.exit(1);
  }
  const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  if (indexHtml.includes('[Pre-Prod]') || indexHtml.includes('icon-staging')) {
    console.error(
      'SAFETY BLOCK: dist/index.html contains [Pre-Prod] or staging icon branding! Refusing to deploy a Staging build to Production.'
    );
    process.exit(1);
  }
  const manifestPathCheck = path.join(distDir, 'manifest.json');
  if (fs.existsSync(manifestPathCheck)) {
    const manifestRaw = fs.readFileSync(manifestPathCheck, 'utf8');
    if (manifestRaw.includes('Pre-Prod') || manifestRaw.includes('icon-staging')) {
      console.error(
        'SAFETY BLOCK: dist/manifest.json contains Staging branding! Refusing to deploy to Production.'
      );
      process.exit(1);
    }
  }
}

// 2. Ensure dist/404.html, dist/.nojekyll, and environment-specific manifest.json (defense in depth)
fs.copyFileSync(path.join(distDir, 'index.html'), path.join(distDir, '404.html'));
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');

if (isStaging) {
  const manifestPath = path.join(distDir, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      manifest.id = '/tzavman-preprod/';
      manifest.name = 'צב מן - סביבת בדיקות (Pre-Prod)';
      manifest.short_name = 'צב מן בדיקות';
      manifest.description = 'סביבת בדיקות מבודדת (Pre-Prod) של צוות בדיקות מדור נחשון';
      manifest.start_url = './';
      manifest.scope = './';
      manifest.background_color = '#1c1917';
      manifest.theme_color = '#d97706';
      manifest.icons = [
        {
          src: './icon-staging-192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any'
        },
        {
          src: './icon-staging-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any maskable'
        },
        {
          src: './icon-staging.svg',
          sizes: 'any',
          type: 'image/svg+xml',
          purpose: 'any'
        }
      ];
      fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
    } catch {
      // ignore manifest patch failure
    }
  }
}

// 3. Read package version & current git commit for clear release commit messages
let pkgVersion = '1.0.0';
try {
  pkgVersion = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')).version || '1.0.0';
} catch {
  // ignore
}
let gitSha = 'unknown';
try {
  gitSha = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
} catch {
  // ignore
}

// 4. For Staging (Pre-Prod), deploy primary app to dedicated free Firebase Hosting origin
//    (https://tzavman-qa-staging.web.app/) so Android & iOS install Prod and Pre-Prod as two separate apps!
if (isStaging) {
  console.log(`Deploying Pre-Prod (Staging) v${pkgVersion} (${gitSha}) to Firebase Hosting (${STAGING_HOSTING_URL})...`);
  const npxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  execSync(`${npxBin} -y firebase-tools@latest deploy --only hosting --project staging`, {
    cwd: process.cwd(),
    stdio: 'inherit'
  });
}

// 5. Sync GitHub Pages (gh-pages):
//    - Staging: places a lightweight redirect at /python-task/staging/ -> https://tzavman-qa-staging.web.app/
//      so old bookmarks and current Prod shortcuts open the independent Pre-Prod origin cleanly.
//    - Prod: deploys Production root files while STRICTLY preserving .git and staging/.
const tempDir = path.join(os.tmpdir(), `gh-pages-${targetEnv}-${Date.now()}`);
console.log(`Cloning gh-pages to ${tempDir} (target: ${targetEnv.toUpperCase()})`);
execSync(
  `git clone --branch gh-pages --depth 1 https://github.com/abkss001-art/python-task.git "${tempDir}"`,
  { stdio: 'inherit' }
);

if (isStaging) {
  // Replace ONLY tempDir/staging/ with a clean redirect (NO manifest/SW on legacy nested path!) — Production root files stay 100% untouched!
  const stagingDir = path.join(tempDir, 'staging');
  if (fs.existsSync(stagingDir)) {
    fs.rmSync(stagingDir, { recursive: true, force: true });
  }
  fs.mkdirSync(stagingDir, { recursive: true });
  const redirectHtml = `<!doctype html>
<html lang="he" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="refresh" content="0;url=${STAGING_HOSTING_URL}" />
    <title>מעבר לסביבת Pre-Prod | צב מן בדיקות</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #1c1917; color: #fef3c7; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; text-align: center; }
      .card { max-width: 420px; background: #292524; border: 1px solid #d97706; border-radius: 20px; padding: 28px 24px; box-shadow: 0 20px 50px rgba(0,0,0,.45); }
      h1 { margin: 0 0 10px; font-size: 20px; color: #fbbf24; }
      p { margin: 0 0 20px; font-size: 14px; color: #e7e5e4; line-height: 1.6; }
      a { display: inline-block; background: #d97706; color: #fff; text-decoration: none; font-weight: 800; padding: 12px 22px; border-radius: 12px; }
    </style>
    <script>
      window.location.replace(${JSON.stringify(STAGING_HOSTING_URL)} + window.location.search + window.location.hash);
    </script>
  </head>
  <body>
    <div class="card">
      <h1>🧪 צב מן בדיקות (Pre-Prod) עבר לכתובת עצמאית</h1>
      <p>כדי שתוכל להתקין גם את Prod וגם את Pre-Prod כשתי אפליקציות נפרדות בטלפון, סביבת הבדיקות זמינה כעת בכתובת הייעודית:</p>
      <a href="${STAGING_HOSTING_URL}">פתח את צב מן בדיקות</a>
    </div>
  </body>
</html>
`;
  fs.writeFileSync(path.join(stagingDir, 'index.html'), redirectHtml, 'utf8');
  fs.writeFileSync(path.join(stagingDir, '404.html'), redirectHtml, 'utf8');
  // Keep root .nojekyll intact
  if (!fs.existsSync(path.join(tempDir, '.nojekyll'))) {
    fs.writeFileSync(path.join(tempDir, '.nojekyll'), '');
  }
} else {
  // Replace Production root files while STRICTLY preserving .git AND staging/!
  const files = fs.readdirSync(tempDir);
  for (const file of files) {
    if (file === '.git' || file === 'staging') continue;
    fs.rmSync(path.join(tempDir, file), { recursive: true, force: true });
  }
  fs.cpSync(distDir, tempDir, { recursive: true });
}

// 6. Commit and push to gh-pages
execSync('git add -A', { cwd: tempDir, stdio: 'inherit' });
const commitMsg = isStaging
  ? `deploy(staging): Pre-Prod v${pkgVersion} (${gitSha}) -> ${STAGING_HOSTING_URL}`
  : `deploy(prod): Production release v${pkgVersion} (${gitSha})`;

try {
  execSync(`git commit -m "${commitMsg}"`, { cwd: tempDir, stdio: 'inherit' });
  execSync('git push origin gh-pages', { cwd: tempDir, stdio: 'inherit' });
  console.log(
    isStaging
      ? `Successfully deployed Pre-Prod (Staging) to ${STAGING_HOSTING_URL} (and updated redirect at https://abkss001-art.github.io/python-task/staging/)`
      : `Successfully deployed Production (Prod) to ${PROD_GH_PAGES_URL}`
  );
} catch (e) {
  console.log('No changes or commit/push note:', e.message);
}

// 7. Cleanup temp directory
try {
  fs.rmSync(tempDir, { recursive: true, force: true });
} catch {
  // ignore
}

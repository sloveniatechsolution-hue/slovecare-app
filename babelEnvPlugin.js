'use strict';

const fs = require('fs');
const path = require('path');

const ALLOWED_KEYS = new Set([
  'APP_ENV',
  'APP_API_BASE_URL',
  'APP_ANDROID_API_BASE_URL',
  'APP_API_FALLBACK_URLS',
  'APP_WS_URL',
  'APP_ANDROID_WS_URL',
  'APP_SOCKET_PATH',
  'APP_CLOUDINARY_CLOUD_NAME',
  'APP_CLOUDINARY_UPLOAD_FOLDER',
  'APP_CLOUDINARY_UPLOAD_PRESET',
  'APP_STORAGE_PREFIX',
  'APP_GOOGLE_WEB_CLIENT_ID',
]);

function parseEnvContent(content) {
  const vars = {};
  const lines = content.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }
    const key = line.slice(0, eqIndex).trim();
    if (!ALLOWED_KEYS.has(key)) {
      continue;
    }
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    vars[key] = value;
  }
  return vars;
}

function readConfiguredActiveEnv(projectRoot) {
  const envTsPath = path.join(projectRoot, 'src', 'config', 'environment.ts');
  if (!fs.existsSync(envTsPath)) {
    return 'local';
  }
  const source = fs.readFileSync(envTsPath, 'utf8');
  const match = /export\s+const\s+ACTIVE_ENV(?:\s*:[^=]+)?\s*=\s*['"](local|production)['"]/.exec(
    source,
  );
  return match ? match[1] : 'local';
}

function resolveAppEnvInfo(projectRoot) {
  // Build-time production enforcement: release bundles / CI always use .env.production.
  const isBuildProd =
    process.env.BABEL_ENV === 'production' ||
    process.env.NODE_ENV === 'production' ||
    process.env.APP_ENV === 'production';

  let target;
  if (isBuildProd) {
    target = 'production';
  } else if (process.env.APP_ENV === 'local') {
    target = 'local';
  } else {
    target = readConfiguredActiveEnv(projectRoot);
  }

  const targetPath = path.join(
    projectRoot,
    target === 'production' ? '.env.production' : '.env.local',
  );
  const fallbackPath = path.join(projectRoot, '.env');
  const chosenPath = fs.existsSync(targetPath)
    ? targetPath
    : fs.existsSync(fallbackPath)
      ? fallbackPath
      : null;

  const rawContent = chosenPath ? fs.readFileSync(chosenPath, 'utf8') : '';
  const vars = parseEnvContent(rawContent);
  if (!vars.APP_ENV) {
    vars.APP_ENV = target;
  }

  return { target, vars, rawContent };
}

function babelEnvPlugin({ types: t }) {
  return {
    name: 'slovecare-rn-env-plugin',
    visitor: {
      MemberExpression(memberPath, state) {
        if (
          memberPath.parentPath &&
          memberPath.parentPath.isAssignmentExpression({ left: memberPath.node })
        ) {
          return;
        }
        if (
          !memberPath.node.computed &&
          memberPath.get('object').matchesPattern('process.env') &&
          memberPath.node.property &&
          memberPath.node.property.type === 'Identifier'
        ) {
          const key = memberPath.node.property.name;
          if (!ALLOWED_KEYS.has(key)) {
            return;
          }
          const projectRoot = (state.opts && state.opts.projectRoot) || process.cwd();
          const { vars } = resolveAppEnvInfo(projectRoot);
          const value = Object.prototype.hasOwnProperty.call(vars, key)
            ? vars[key]
            : '';
          memberPath.replaceWith(t.stringLiteral(value));
        }
      },
    },
  };
}

babelEnvPlugin.resolveAppEnvInfo = resolveAppEnvInfo;
module.exports = babelEnvPlugin;

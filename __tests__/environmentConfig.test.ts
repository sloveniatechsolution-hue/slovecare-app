/**
 * Centralized environment & isolation verification test.
 * @format
 */

import environment, { ACTIVE_ENV, ACTIVE_ENVIRONMENT } from '../src/config/environment';

const { resolveAppEnvInfo } = require('../babelEnvPlugin');

describe('centralized environment configuration', () => {
  it('exposes valid active environment and non-empty hosts', () => {
    expect(['local', 'production']).toContain(ACTIVE_ENV);
    expect(['local', 'production']).toContain(ACTIVE_ENVIRONMENT);
    expect(environment.apiHosts.length).toBeGreaterThan(0);
    expect(environment.wsUrls.length).toBeGreaterThan(0);
    expect(environment.apiBaseUrl).toBe(`${environment.apiHosts[0]}/api/v1`);
    expect(environment.socketPath).toBe('/socket.io');
  });

  it('enforces strict local vs production isolation', () => {
    if (environment.isLocal) {
      expect(environment.cloudinary.uploadFolder.startsWith('development')).toBe(true);
      for (const host of [...environment.apiHosts, ...environment.wsUrls]) {
        expect(host).not.toMatch(/slovecare\.in|vercel\.app/i);
      }
    } else {
      expect(environment.cloudinary.uploadFolder.startsWith('development')).toBe(false);
      for (const host of [...environment.apiHosts, ...environment.wsUrls]) {
        expect(host).not.toMatch(/localhost|127\.0\.0\.1|10\.0\.2\.2/i);
      }
    }
  });

  it('forces .env.production when BABEL_ENV=production at build time', () => {
    const prevBabelEnv = process.env.BABEL_ENV;
    const prevAppEnv = process.env.APP_ENV;
    try {
      process.env.BABEL_ENV = 'production';
      delete process.env.APP_ENV;
      const info = resolveAppEnvInfo(process.cwd());
      expect(info.target).toBe('production');
      expect(info.vars.APP_ENV).toBe('production');
      expect(info.vars.APP_API_BASE_URL).toMatch(/https:\/\/.*slovecare\.in/);
      expect(info.vars.APP_CLOUDINARY_UPLOAD_FOLDER).toBe('slovecare');
    } finally {
      if (prevBabelEnv === undefined) {
        delete process.env.BABEL_ENV;
      } else {
        process.env.BABEL_ENV = prevBabelEnv;
      }
      if (prevAppEnv === undefined) {
        delete process.env.APP_ENV;
      } else {
        process.env.APP_ENV = prevAppEnv;
      }
    }
  });
});

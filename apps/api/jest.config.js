// Nest 12 es ESM-only. El código del proyecto compila a CommonJS y hace require() de ESM; para que
// Jest haga lo mismo hay que correrlo con NODE_OPTIONS=--experimental-vm-modules (ver scripts de package.json).
const tsconfig = {
  allowJs: true,
  module: 'commonjs',
  target: 'ES2022',
  esModuleInterop: true,
  experimentalDecorators: true,
  emitDecoratorMetadata: true,
  isolatedModules: true,
};
const transform = { '^.+\\.[tj]sx?$': ['ts-jest', { tsconfig, diagnostics: false }] };
const transformIgnorePatterns = ['/node_modules/'];

module.exports = {
  projects: [
    {
      displayName: 'unit',
      testEnvironment: 'node',
      rootDir: 'src',
      testRegex: '.*\\.spec\\.ts$',
      transform,
      transformIgnorePatterns,
    },
    {
      displayName: 'e2e',
      testEnvironment: 'node',
      rootDir: 'test',
      testRegex: '.*\\.e2e-spec\\.ts$',
      globalSetup: '<rootDir>/global-setup.ts',
      setupFiles: ['<rootDir>/set-env.ts'],
      // El cliente de Prisma generado es TypeScript pero importa con extensión .js (estilo ESM): Jest debe
      // resolver './internal/class.js' como class.ts. Sin esto falla en Node 24 (en Node 27 se resolvía solo).
      moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
      transform,
      transformIgnorePatterns,
    },
  ],
};

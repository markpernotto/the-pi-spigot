// Browser tests for ../index.html — run with `npm test` from this folder.
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: '.',
  reporter: 'list',
  use: { browserName: 'chromium' },
});

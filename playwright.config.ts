import { defineConfig } from '@playwright/test';

const deployedUrl = process.env.LANDING_TEST_URL;
const localUrl = 'http://127.0.0.1:4175/';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  use: { baseURL: deployedUrl ?? localUrl },
  webServer: deployedUrl ? undefined : {
    command: 'python3 -m http.server 4175 --bind 127.0.0.1 --directory site',
    url: localUrl,
    reuseExistingServer: false,
  },
});

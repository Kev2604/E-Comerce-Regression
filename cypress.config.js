const { defineConfig } = require("cypress");
module.exports = defineConfig({
  allowCypressEnv: false,
  reporter: "cypress-mochawesome-reporter",
  reporterOptions: {
    reportDir: "reports/browser",
    embeddedScreenshots: true,
    inlineAssets: true,
  },
  video: true,
  screenshotOnRunFailure: true,
  e2e: {
    baseUrl: "http://127.0.0.1:4175",
    setupNodeEvents(on) {
      require("cypress-mochawesome-reporter/plugin")(on);
    },
  },
});

const { test, describe } = require("node:test");
const assert = require("node:assert");
const ScreendiffReporter = require("../client/scripts/screendiff-reporter");

describe("ScreendiffReporter", () => {
  test("prints global errors in onError using stack, message, or value", () => {
    const reporter = new ScreendiffReporter();
    const logged = [];
    const origError = console.error;
    console.error = (...args) => logged.push(args.join(" "));

    try {
      reporter.onError({
        stack: "Error: Timed out waiting 300000ms from config.webServer.",
        message: "Timed out",
      });
      reporter.onError({ message: "Config error" });
      reporter.onError({ value: "String thrown" });
    } finally {
      console.error = origError;
    }

    assert.strictEqual(logged.length, 3);
    assert.ok(logged[0].includes("Timed out waiting 300000ms"));
    assert.ok(logged[1].includes("Config error"));
    assert.ok(logged[2].includes("String thrown"));
  });
});

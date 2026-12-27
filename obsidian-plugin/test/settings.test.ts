import assert from "node:assert/strict";
import { test } from "node:test";
import { isExcluded, parseExcludedFolders, readSettings } from "../src/settings.ts";
import { resolveLanguage, translate } from "../src/i18n.ts";

test("folder settings validate relative paths and use directory boundaries", () => {
  assert.deepEqual(parseExcludedFolders(" Private/\r\nArchive\r\nPrivate\r\n"), ["Archive", "Private"]);
  assert.ok(isExcluded("Private/A.md", ["Private"]));
  assert.ok(isExcluded("Private/Nested/A.md", ["Private"]));
  assert.equal(isExcluded("Private-other/A.md", ["Private"]), false);
  for (const invalid of ["../Secrets", "/Private", "A/../B", "A\\B", "A//B", "*", "A\0B"]) {
    assert.throws(() => parseExcludedFolders(invalid));
  }
});

test("saved preferences are validated and automatic indexing is opt-in", () => {
  assert.equal(readSettings(null).autoUpdate, false);
  assert.equal(readSettings({ autoUpdate: "yes", language: "unknown" }).autoUpdate, false);
  assert.equal(readSettings({ autoUpdate: true }).autoUpdate, true);
  assert.deepEqual(readSettings({ excludedFolders: ["../private"] }).excludedFolders, []);
  assert.equal(resolveLanguage("auto", "ru-RU"), "ru");
  assert.equal(resolveLanguage("auto", "de"), "en");
  assert.equal(resolveLanguage("en", "ru"), "en");
  assert.equal(translate("ru", "find"), "Найти");
  assert.equal(translate("en", "find"), "Search");
});


test("malformed privacy preferences never enable automatic indexing", () => {
  for (const excludedFolders of [["Private", "../outside"], ["Private", 12], "Private", null]) {
    const settings = readSettings({ autoUpdate: true, excludedFolders });
    assert.equal(settings.privacyResetRequired, true);
    assert.equal(settings.autoUpdate, false);
  }
  assert.equal(readSettings({ excludedFolders: ["Private"] }).privacyResetRequired, false);
  assert.equal(readSettings({ excludedFolders: [], privacyResetRequired: true }).privacyResetRequired, true);
});

test("a root slash or broken saved list cannot silently remove privacy exclusions", () => {
  for (const value of ["/", "///", "Private\n/"]) assert.throws(() => parseExcludedFolders(value));
  for (const excludedFolders of [[""], [" "], ["/"], ["A\nB"], ["Private", "///"]]) {
    assert.equal(readSettings({ excludedFolders }).privacyResetRequired, true);
  }
  assert.equal(readSettings({ privacyResetRequired: "true" }).privacyResetRequired, true);
  assert.deepEqual(parseExcludedFolders(" \n "), []);
});

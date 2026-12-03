"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const DIContainer = require("../src/container/DIContainer");

test("Singleton is shared between scopes", async () => {
  const root = new DIContainer();
  root.register("item", () => ({}), "singleton");
  const a = root.createScope();
  const b = root.createScope();
  assert.equal(a.resolve("item"), b.resolve("item"));
  await a.dispose(); await b.dispose(); await root.dispose();
});

test("Scoped is cached inside one scope only", async () => {
  const root = new DIContainer();
  root.register("item", () => ({}), "scoped");
  const a = root.createScope();
  const b = root.createScope();
  assert.equal(a.resolve("item"), a.resolve("item"));
  assert.notEqual(a.resolve("item"), b.resolve("item"));
  await a.dispose(); await b.dispose(); await root.dispose();
});

test("Transient creates a new instance each time", async () => {
  const root = new DIContainer();
  root.register("item", () => ({}), "transient");
  const scope = root.createScope();
  assert.notEqual(scope.resolve("item"), scope.resolve("item"));
  await scope.dispose(); await root.dispose();
});

test("Scoped cannot be resolved from root", () => {
  const root = new DIContainer();
  root.register("item", () => ({}), "scoped");
  assert.throws(() => root.resolve("item"), /requires a scope/);
});

test("Circular dependencies are detected", () => {
  const root = new DIContainer();
  root.register("A", ({ resolve }) => ({ b: resolve("B") }));
  root.register("B", ({ resolve }) => ({ a: resolve("A") }));
  assert.throws(() => root.createScope().resolve("A"), /Circular dependency/);
});

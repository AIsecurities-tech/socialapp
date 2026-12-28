import assert from "node:assert/strict";
import test from "node:test";
import { loginHeadingFor } from "./login-heading";

test("heading follows the next destination", () => {
  assert.equal(loginHeadingFor("/dashboard/calendar?view=week"), "Sign in to open your calendar");
  assert.equal(loginHeadingFor("/dashboard/calendar/"), "Sign in to open your calendar");
  assert.equal(loginHeadingFor("/dashboard/content/create?platform=instagram"), "Sign in to write captions");
  assert.equal(loginHeadingFor("/dashboard/content/creative"), "Sign in to create images");
  assert.equal(loginHeadingFor(["/dashboard/content/creative/new", "/dashboard"]), "Sign in to create images");
});

test("default heading for missing, other or unsafe destinations", () => {
  for (const next of [
    undefined,
    null,
    "",
    [],
    "/dashboard",
    "/dashboard/calendarx",
    "/dashboard/content/creatives",
    "https://evil.example/dashboard/calendar",
    "//evil.example/dashboard/calendar",
    "/dashboard/%2e%2e/calendar",
  ]) {
    assert.equal(loginHeadingFor(next), "Sign in", String(next));
  }
});

// Adds DOM matchers such as toBeInTheDocument() to Vitest's expect().
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Unmount rendered components between tests so they do not leak into each other.
afterEach(() => {
  cleanup();
});

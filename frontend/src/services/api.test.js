import { describe, expect, it } from "vitest";
import { errorMessage } from "./api";

describe("errorMessage", () => {
  it("explains a missing backend", () => {
    expect(errorMessage({})).toMatch(/Cannot reach the backend/);
  });
  it("explains a timeout", () => {
    expect(errorMessage({ code: "ECONNABORTED" })).toMatch(/too long/);
  });
  it("shows the API message as is", () => {
    expect(errorMessage({ response: { data: { detail: "Comments are turned off for this video." } } })).toBe("Comments are turned off for this video.");
  });
  it("cleans validation errors", () => {
    const error = { response: { data: { detail: [{ msg: "Value error, Write a comment first" }] } } };
    expect(errorMessage(error)).toBe("Write a comment first");
  });
  it("falls back to a generic message", () => {
    expect(errorMessage({ response: { data: {} } })).toMatch(/could not be completed/);
  });
});

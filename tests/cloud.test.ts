import { describe, expect, it, vi } from "vitest";
import { cloudAddress, cloudConfig, isFromElsewhere, readCloud, signInProblem, writeCloud } from "@/lib/cloud";

const config = { apiKey: "k", authDomain: "a.firebaseapp.com", databaseURL: "https://a.firebaseio.com", projectId: "a" };
const answering = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));

describe("the Firebase config", () => {
  it("needs all four values", () => {
    expect(cloudConfig(config)).toEqual(config);
    for (const name of Object.keys(config)) expect(cloudConfig({ ...config, [name]: "" })).toBeNull();
    expect(cloudConfig({})).toBeNull();
  });

  it("gives the address of one user, also when the database address has a query", () => {
    expect(cloudAddress(config.databaseURL, "u1", "a.b+c")).toBe("https://a.firebaseio.com/quillcrest/u1.json?auth=a.b%2Bc");
    expect(cloudAddress("http://127.0.0.1:9000?ns=demo", "u1", "t")).toBe("http://127.0.0.1:9000/quillcrest/u1.json?ns=demo&auth=t");
  });
});

describe("reading and writing the save", () => {
  const save = { data: "{}", savedAt: 5 };

  it("reads the save, and null when there is none", async () => {
    expect(await readCloud("https://x", answering(save))).toEqual(save);
    expect(await readCloud("https://x", answering(null))).toBeNull();
    expect(await readCloud("https://x", answering({ data: 3 }))).toBeNull();
  });

  it("writes it with PUT", async () => {
    const request = answering(save);
    await writeCloud("https://x", save, request);
    expect(request).toHaveBeenCalledWith("https://x", expect.objectContaining({ method: "PUT", body: JSON.stringify(save) }));
  });

  it.each([
    [401, "Check the rules"],
    [404, "There is no database"],
    [500, "error 500"],
  ])("explains error %i", async (status, message) => {
    await expect(readCloud("https://x", answering({ error: "no" }, status))).rejects.toThrow(message);
    await expect(writeCloud("https://x", save, answering({ error: "no" }, status))).rejects.toThrow(message);
  });

  it("explains a network that does not work, and an answer that is no JSON", async () => {
    const offline = vi.fn<typeof fetch>(async () => Promise.reject(new TypeError("Failed to fetch")));
    await expect(readCloud("https://x", offline)).rejects.toThrow("Firebase did not answer");
    const page = vi.fn<typeof fetch>(async () => new Response("<html>"));
    await expect(readCloud("https://x", page)).rejects.toThrow("Firebase did not answer");
  });
});

describe("writing over a save", () => {
  const save = { data: "{}", savedAt: 5 };

  it("needs no question when this browser made it, or there is none", () => {
    expect(isFromElsewhere(null, null, "u1")).toBe(false);
    expect(isFromElsewhere(save, { userId: "u1", savedAt: 5 }, "u1")).toBe(false);
  });

  it("needs a yes for a save from another place or another account", () => {
    expect(isFromElsewhere(save, null, "u1")).toBe(true);
    expect(isFromElsewhere(save, { userId: "u1", savedAt: 4 }, "u1")).toBe(true);
    expect(isFromElsewhere(save, { userId: "u2", savedAt: 5 }, "u1")).toBe(true);
  });
});

describe("sign-in problems", () => {
  it("says nothing when the window was closed", () => {
    expect(signInProblem({ code: "auth/popup-closed-by-user" })).toBeNull();
  });

  it("names what to do", () => {
    expect(signInProblem({ code: "auth/unauthorized-domain" })).toContain("authorized domains");
    expect(signInProblem({ code: "auth/popup-blocked" })).toContain("pop-ups");
    expect(signInProblem({ code: "auth/strange" })).toBe("Signing in did not work (auth/strange).");
    expect(signInProblem(null)).toBe("Signing in did not work.");
  });
});

import { describe, expect, it } from "vitest";
import { normaliseEmail, safeNextPath, validateLogin, validateRegister } from "@/lib/validators";

describe("form validation utilities", () => {
  it("normalises email and accepts a valid registration", () => {
    expect(normaliseEmail("  SHOP@Example.com ")).toBe("shop@example.com");
    expect(validateRegister({ fullName: "Shopper", email: "shop@example.com", phone: "", password: "secure123" })).toEqual({});
  });

  it("reports invalid login fields and blocks external return paths", () => {
    expect(validateLogin({ email: " ", password: "" })).toEqual({
      email: "Enter your email address.",
      password: "Enter your password.",
    });
    expect(safeNextPath("//outside.test")).toBe("/account");
    expect(safeNextPath("/diamonds")).toBe("/diamonds");
  });
});

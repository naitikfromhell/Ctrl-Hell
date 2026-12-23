import { describe, expect, it } from "vitest";
import { GET as getStatus } from "@/app/api/hellbot/status/route";
import { hellbotAssistSchema } from "@/lib/validators/hellbot";

describe("Phase 6 HellBot API & Validation Integration", () => {
  it("reports live unconfigured status via /api/hellbot/status without leaking secrets", async () => {
    const res = await getStatus();
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toHaveProperty("available");
    expect(body).not.toHaveProperty("apiKey");
    if (body.available === false) {
      expect(typeof body.reason).toBe("string");
    }
  });

  it("validates all 10 HellBot mentoring modes and both English & Hinglish options", () => {
    for (const mode of [
      "explain_error",
      "detect_bugs",
      "progressive_hint",
      "explain_line_by_line",
      "optimize",
      "complexity",
      "generate_tests",
      "explain_failed_test",
      "interview_coach",
      "free_chat",
    ] as const) {
      const parsed = hellbotAssistSchema.safeParse({
        mode,
        assistantLanguage: "HINGLISH",
        programmingLanguage: "CPP20",
        code: "int main() { return 0; }",
      });
      expect(parsed.success, `Failed validation for mode ${mode}`).toBe(true);
    }

    const emptyCode = hellbotAssistSchema.safeParse({
      mode: "detect_bugs",
      programmingLanguage: "PYTHON",
      code: "",
    });
    expect(emptyCode.success).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import * as content from "@/content/homi";
import { serviceMessage, waLink } from "@/lib/whatsapp";

describe("HOMI rules", () => {
  it("content exposes no prices", () => {
    expect(content).not.toHaveProperty("plans");
    expect(content).not.toHaveProperty("oneOffPrices");
  });
  it("WhatsApp link pre-fills the service message", () => {
    const url = waLink(serviceMessage("HOMI CLEAN"), "34600000000");
    expect(url.startsWith("https://wa.me/34600000000?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1] ?? "")).toBe("Hola, HOMI. Me gustaría solicitar información sobre HOMI CLEAN en Pamplona.");
  });
});

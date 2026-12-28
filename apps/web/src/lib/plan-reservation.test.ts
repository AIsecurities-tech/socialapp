import { beforeEach, describe, expect, it, vi } from "vitest";

const findUnique = vi.fn();
vi.mock("@socialapp/db", () => ({ prisma: { plan: { findUnique } } }));

const { findReservablePlan, normalizePlanName } = await import("./plan-reservation");

describe("signup plan validation", () => {
  beforeEach(() => findUnique.mockReset());

  it("normalises names and rejects missing, malformed and FREE", () => {
    expect(normalizePlanName(" pro ")).toBe("PRO");
    expect(normalizePlanName(undefined)).toBeNull();
    expect(normalizePlanName("")).toBeNull();
    expect(normalizePlanName("free")).toBeNull();
    expect(normalizePlanName("pro; drop")).toBeNull();
    expect(normalizePlanName(42)).toBeNull();
  });

  it("does not query the database for an invalid plan", async () => {
    expect(await findReservablePlan("FREE")).toBeNull();
    expect(await findReservablePlan(undefined)).toBeNull();
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("accepts only an active plan with a price", async () => {
    findUnique.mockResolvedValueOnce({ name: "PRO", isActive: true, priceMonthlyCents: 399900 });
    expect(await findReservablePlan("pro")).toMatchObject({ name: "PRO" });
    expect(findUnique).toHaveBeenCalledWith({ where: { name: "PRO" } });

    findUnique.mockResolvedValueOnce({ name: "PRO", isActive: false, priceMonthlyCents: 399900 });
    expect(await findReservablePlan("pro")).toBeNull();

    findUnique.mockResolvedValueOnce({ name: "ZERO", isActive: true, priceMonthlyCents: 0 });
    expect(await findReservablePlan("zero")).toBeNull();

    findUnique.mockResolvedValueOnce(null);
    expect(await findReservablePlan("unknown")).toBeNull();
  });
});

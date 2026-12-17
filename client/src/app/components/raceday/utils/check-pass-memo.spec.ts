import { CheckPassMemo } from "./check-pass-memo";

describe("CheckPassMemo", () => {
  it("computes once per pass while active", () => {
    const memo = new CheckPassMemo();
    const compute = jasmine.createSpy("compute").and.returnValues(1, 2, 3);
    memo.begin();
    expect(memo.isActive).toBeTrue();
    expect(memo.get("a", compute)).toBe(1);
    expect(memo.get("a", compute)).toBe(1);
    expect(compute).toHaveBeenCalledTimes(1);
    memo.end();
    memo.begin();
    expect(memo.get("a", compute)).toBe(2);
    memo.end();
  });

  it("computes fresh outside a pass and after invalidate", () => {
    const memo = new CheckPassMemo();
    let n = 0;
    const next = () => ++n;
    expect(memo.get("a", next)).toBe(1);
    expect(memo.get("a", next)).toBe(2);
    expect(memo.isActive).toBeFalse();
    memo.begin();
    expect(memo.get("a", next)).toBe(3);
    memo.invalidate();
    expect(memo.get("a", next)).toBe(4);
    expect(memo.get("a", next)).toBe(4);
  });

  it("remembers undefined values too", () => {
    const memo = new CheckPassMemo();
    const compute = jasmine.createSpy("compute").and.returnValue(undefined);
    memo.begin();
    memo.get("x", compute);
    memo.get("x", compute);
    expect(compute).toHaveBeenCalledTimes(1);
  });
});

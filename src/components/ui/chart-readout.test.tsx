import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import { ChartReadout } from "./chart-readout";

describe("ChartReadout", () => {
  const html = renderToString(
    <ChartReadout
      series={[{ color: "red", values: ["1 ms", null, "3 ms"] }]}
      xLabels={["Dec 1", "Dec 2", "Dec 3"]}
      xStart="Dec 1"
      xEnd="Dec 3"
      ticks={[
        { label: "72", topPct: 10 },
        { label: "51", topPct: 90 },
      ]}
    >
      <svg data-chart />
    </ChartReadout>
  );

  it("keeps the chart and adds a scale and both ends of the x axis", () => {
    expect(html).toContain("data-chart");
    expect(html).toContain(">72<");
    expect(html).toContain(">51<");
    expect(html).toContain(">Dec 1<");
    expect(html).toContain(">Dec 3<");
  });

  it("shows no value until a pointer picks a point", () => {
    expect(html).not.toContain("1 ms");
    expect(html).not.toContain("3 ms");
  });

  it("stays on the type scale", () => {
    expect(html).not.toMatch(/text-\[[\d.]+px\]/);
  });
});

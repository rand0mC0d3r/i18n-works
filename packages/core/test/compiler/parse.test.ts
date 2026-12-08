import { parseSource } from "../../src/compiler/parse.js";

describe("parseSource", () => {
  it("parses a plain TSX module as one region at offset zero", () => {
    const { regions } = parseSource("export const App = () => <p />;", "App.tsx");
    expect(regions).toHaveLength(1);
    expect(regions[0].offset).toBe(0);
  });

  it("parses Solid components, which are plain TSX", () => {
    const { regions } = parseSource("export function Greeting() { return <p>{props.name}</p>; }", "Greeting.tsx");
    expect(regions).toHaveLength(1);
  });
});

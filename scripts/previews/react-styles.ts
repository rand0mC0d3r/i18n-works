export const REACT_EXAMPLE_STYLES = `:root {
  color-scheme: dark;
  --bg: #0f141c;
  --surface: #151c27;
  --surface-2: #1b2432;
  --border: #263244;
  --text: #eef3f9;
  --muted: #8a9bb2;
  --accent: #5e8fc4;
  --accent-soft: #17273b;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 1.25rem;
  font-family: Inter, system-ui, -apple-system, sans-serif;
  background: var(--bg);
  color: var(--text);
}

.shell {
  width: min(100%, 34rem);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 1rem;
  padding: 1.5rem;
  display: grid;
  gap: 1.25rem;
  box-shadow: 0 18px 40px rgba(4, 7, 12, 0.42);
}

.header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
}

.eyebrow {
  margin: 0 0 0.25rem;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--accent);
}

h1 {
  margin: 0;
  font-size: 1.45rem;
}

.locales {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text);
  border-radius: 0.55rem;
  padding: 0.4rem 0.65rem;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}

.pill small {
  color: var(--muted);
  font-weight: 400;
}

.pill.active {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.inbox {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 0.75rem;
  padding: 1.15rem 1.25rem;
  display: grid;
  gap: 0.35rem;
}

.greeting {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 600;
}

.files {
  margin: 0;
  color: var(--muted);
  font-size: 0.95rem;
}

.controls {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 0.85rem;
  align-items: end;
}

.field {
  display: grid;
  gap: 0.35rem;
  font-size: 0.8rem;
  color: var(--muted);
}

.field input {
  width: 100%;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--text);
  border-radius: 0.5rem;
  padding: 0.5rem 0.65rem;
  font: inherit;
}

.stepper {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  border: 1px solid var(--border);
  background: var(--bg);
  border-radius: 0.5rem;
  padding: 0.25rem 0.45rem;
}

.stepper button {
  border: 0;
  background: var(--surface-2);
  color: var(--text);
  width: 1.7rem;
  height: 1.7rem;
  border-radius: 0.35rem;
  cursor: pointer;
  font-weight: 700;
}

.stepper output {
  min-width: 1.6rem;
  text-align: center;
  font-variant-numeric: tabular-nums;
  color: var(--text);
}

.save-btn {
  border: 1px solid var(--accent);
  background: var(--accent);
  color: #0b1118;
  border-radius: 0.55rem;
  padding: 0.55rem 1rem;
  font-weight: 700;
  cursor: pointer;
}

@media (max-width: 520px) {
  .controls {
    grid-template-columns: 1fr;
  }
}
`;

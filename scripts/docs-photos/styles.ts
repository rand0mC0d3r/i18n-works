export const DIAGRAM_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1344px;
    height: 756px;
    overflow: hidden;
    background:
      radial-gradient(760px 440px at 16% 12%, rgba(94, 143, 196, 0.16), transparent 68%),
      radial-gradient(680px 420px at 84% 86%, rgba(165, 143, 216, 0.14), transparent 68%),
      linear-gradient(160deg, #0b1017 0%, #0f151f 52%, #0c121b 100%);
    color: #eef3f9;
    font-family: "Ubuntu Sans", "Segoe UI", "Microsoft YaHei UI", "Yu Gothic UI", "Malgun Gothic", "Nirmala UI", "Noto Sans", "DejaVu Sans", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .canvas {
    width: 1344px;
    height: 756px;
    padding: 48px 56px 40px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .header { display: flex; flex-direction: column; gap: 18px; }
  .brand-row { display: flex; align-items: center; gap: 16px; }
  .logo-wrap { width: 64px; height: 64px; flex: 0 0 64px; }
  .logo-wrap svg { width: 64px; height: 64px; display: block; }
  .brand-name { font-size: 32px; font-weight: 700; letter-spacing: -0.02em; color: #f3f7fc; }
  .badge {
    font-size: 16px;
    font-weight: 600;
    color: #a9c7ea;
    background: rgba(94, 143, 196, 0.14);
    border: 1px solid rgba(132, 168, 214, 0.34);
    border-radius: 999px;
    padding: 6px 18px;
    letter-spacing: 0.01em;
    white-space: nowrap;
  }
  .title-block { display: flex; flex-direction: column; gap: 8px; }
  .title { font-size: 42px; font-weight: 700; letter-spacing: -0.025em; line-height: 1.1; color: #f4f7fc; }
  .subtitle { font-size: 20px; line-height: 1.35; color: #8ba0ba; }
  .cards-wrap { display: flex; align-items: center; margin: 22px 0 18px; flex: 1; }
  .cards-grid { display: grid; gap: 20px; width: 100%; align-items: stretch; }
  .cards-grid.cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cards-grid.cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .cards-grid.cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .cards-flow { display: flex; align-items: stretch; width: 100%; }
  .cards-flow .card { flex: 1 1 0; min-width: 0; }
  .arrow {
    flex: 0 0 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #7eaee0;
    opacity: 0.85;
  }
  .card {
    background: linear-gradient(180deg, rgba(24, 34, 49, 0.92) 0%, rgba(17, 25, 37, 0.94) 100%);
    border: 1px solid rgba(132, 165, 206, 0.22);
    border-radius: 18px;
    padding: 20px 20px 18px;
    box-shadow: 0 18px 42px rgba(2, 6, 12, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.05);
    display: flex;
    flex-direction: column;
    gap: 14px;
    overflow: hidden;
  }
  .card-head { display: flex; flex-direction: column; gap: 5px; }
  .card-title-row { display: flex; align-items: center; gap: 9px; }
  .card-icon { width: 21px; height: 21px; flex: 0 0 21px; color: #7fb4e8; }
  .card-title {
    font-size: 21px;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: #f0f5fb;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .card-sub { font-size: 14.5px; color: #879bb5; line-height: 1.3; }
  .card-body { display: flex; flex-direction: column; gap: 10px; flex: 1; }
  .code-panel, .lines-panel, .pills-panel {
    background: rgba(11, 16, 25, 0.86);
    border: 1px solid rgba(124, 155, 194, 0.18);
    border-radius: 12px;
    padding: 13px 14px;
    flex: 1;
  }
  .code-panel pre {
    font-family: "Ubuntu Sans Mono", "Cascadia Mono", "Consolas", "DejaVu Sans Mono", monospace;
    font-size: 13.5px;
    line-height: 1.5;
    color: #dce7f5;
    white-space: pre-wrap;
    word-break: break-word;
    font-variant-ligatures: none;
  }
  .tok-comment { color: #7185a0; }
  .tok-kw { color: #8cbff2; }
  .tok-str { color: #e2e8f0; }
  .lines-panel { display: flex; flex-direction: column; gap: 6px; font-size: 14.5px; line-height: 1.42; color: #cfdbe9; }
  .lines-panel.mono {
    font-family: "Ubuntu Sans Mono", "Cascadia Mono", "Consolas", "DejaVu Sans Mono", monospace;
    font-size: 13.5px;
  }
  .pills-panel, .pills-row { display: flex; flex-wrap: wrap; gap: 8px; align-content: flex-start; }
  .pill {
    font-size: 13.5px;
    font-weight: 600;
    color: #dce7f5;
    background: rgba(41, 56, 78, 0.72);
    border: 1px solid rgba(132, 165, 206, 0.28);
    border-radius: 999px;
    padding: 5px 12px;
    white-space: nowrap;
  }
  .pill-mono {
    font-family: "Ubuntu Sans Mono", "Cascadia Mono", "Consolas", "DejaVu Sans Mono", monospace;
    font-size: 13px;
  }
  .rows-stack { display: flex; flex-direction: column; gap: 10px; }
  .kv-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    background: rgba(11, 16, 25, 0.82);
    border: 1px solid rgba(124, 155, 194, 0.24);
    border-radius: 10px;
    padding: 10px 12px;
  }
  .kv-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .row-badge {
    font-family: "Ubuntu Sans Mono", "Cascadia Mono", "Consolas", "DejaVu Sans Mono", monospace;
    font-size: 11.5px;
    font-weight: 700;
    color: #cfe1f7;
    background: rgba(94, 143, 196, 0.2);
    border: 1px solid rgba(132, 168, 214, 0.32);
    border-radius: 6px;
    padding: 2px 7px;
    white-space: nowrap;
  }
  .row-label { font-size: 14.5px; font-weight: 600; color: #edf3fa; line-height: 1.25; }
  .row-right { font-size: 13.5px; color: #b7c8dd; white-space: nowrap; }
  .row-right.dim { color: #8397b0; }
  .mono { font-family: "Ubuntu Sans Mono", "Cascadia Mono", "Consolas", "DejaVu Sans Mono", monospace; }
  .card-note { font-size: 13.5px; line-height: 1.38; color: #8ba0ba; }
  .footer-wrap { display: flex; justify-content: center; }
  .footer-pill {
    font-size: 15px;
    color: #b7c8dd;
    background: rgba(20, 29, 43, 0.88);
    border: 1px solid rgba(132, 165, 206, 0.26);
    border-radius: 999px;
    padding: 10px 24px;
    text-align: center;
    max-width: 100%;
    line-height: 1.35;
  }
  .footer-pill code {
    font-family: "Ubuntu Sans Mono", "Cascadia Mono", "Consolas", "DejaVu Sans Mono", monospace;
    font-size: 15px;
    color: #f0f5fb;
  }
`;

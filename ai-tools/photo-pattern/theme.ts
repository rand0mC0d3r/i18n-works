export const PHOTO_WIDTH = 1344;
export const PHOTO_HEIGHT = 756;

export const PATTERN_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${PHOTO_WIDTH}px;
    height: ${PHOTO_HEIGHT}px;
    overflow: hidden;
    background:
      radial-gradient(920px 520px at 50% 54%, rgba(36, 62, 96, 0.22), transparent 72%),
      radial-gradient(760px 440px at 16% 12%, rgba(94, 143, 196, 0.14), transparent 68%),
      radial-gradient(640px 420px at 86% 86%, rgba(165, 143, 216, 0.10), transparent 68%),
      linear-gradient(160deg, #0b1017 0%, #0f151f 52%, #0c121b 100%);
    color: #dce7f5;
    font-family: "Inter", "Ubuntu Sans", "Segoe UI", system-ui, -apple-system, sans-serif;
    -webkit-font-smoothing: antialiased;
  }

  .canvas {
    width: ${PHOTO_WIDTH}px;
    height: ${PHOTO_HEIGHT}px;
    padding: 44px 64px 36px 64px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  /* Locked brand header */
  .header { flex: 0 0 auto; }
  .brand-row {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .brand-logo {
    width: 58px;
    height: 58px;
    flex: 0 0 58px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .brand-logo svg {
    width: 58px;
    height: 58px;
    display: block;
    filter: drop-shadow(0 6px 16px rgba(2, 6, 12, 0.45));
  }
  .brand-name {
    font-size: 32px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #eef3f9;
    line-height: 1;
  }
  .brand-badge {
    font-size: 16px;
    font-weight: 500;
    color: #a4c4e8;
    background: rgba(34, 51, 74, 0.65);
    border: 1px solid rgba(118, 168, 220, 0.32);
    border-radius: 999px;
    padding: 6px 16px;
    line-height: 1.1;
  }
  .hero-title {
    margin-top: 22px;
    font-size: 40px;
    font-weight: 700;
    letter-spacing: -0.025em;
    color: #ffffff;
    line-height: 1.14;
  }
  .hero-subtitle {
    margin-top: 8px;
    font-size: 19.5px;
    font-weight: 400;
    color: #93a7c0;
    line-height: 1.35;
  }

  /* Main content area */
  .stage {
    flex: 1 1 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
  }

  /* Shared card styling */
  .card {
    background: linear-gradient(180deg, rgba(31, 43, 60, 0.88) 0%, rgba(22, 31, 45, 0.92) 100%);
    border: 1px solid rgba(132, 164, 204, 0.24);
    border-radius: 16px;
    padding: 20px 20px 18px 20px;
    box-shadow:
      0 20px 44px rgba(2, 6, 12, 0.55),
      inset 0 1px 0 rgba(255, 255, 255, 0.06);
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .card-head {
    display: flex;
    align-items: center;
    gap: 9px;
  }
  .card-icon {
    width: 20px;
    height: 20px;
    flex: 0 0 20px;
    color: #7ab3f0;
  }
  .card-title {
    font-size: 20px;
    font-weight: 700;
    color: #eef4fb;
    letter-spacing: -0.01em;
    line-height: 1.2;
  }
  .card-subtitle {
    font-size: 14.5px;
    color: #8fa4bf;
    margin-top: -6px;
    line-height: 1.3;
  }

  /* Steps layout */
  .steps-row {
    width: 100%;
    display: flex;
    align-items: stretch;
    gap: 8px;
  }
  .steps-row .card {
    flex: 1 1 0;
    min-width: 0;
    min-height: 232px;
  }
  .step-arrow-wrap {
    flex: 0 0 28px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .step-arrow {
    width: 26px;
    height: 20px;
    display: block;
  }

  /* Columns grid layout */
  .cols-grid {
    width: 100%;
    display: grid;
    gap: 18px;
    align-items: stretch;
  }
  .cols-grid.cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cols-grid.cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .cols-grid.cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .cols-grid .card { min-height: 140px; }

  /* Inner blocks inside cards */
  .code-block {
    background: #111823;
    border: 1px solid rgba(110, 140, 178, 0.18);
    border-radius: 10px;
    padding: 12px 13px;
    font-family: "JetBrains Mono", "Ubuntu Sans Mono", "Cascadia Code", monospace;
    font-size: 12.5px;
    line-height: 1.52;
    color: #c9d8eb;
    white-space: pre;
    overflow: hidden;
    flex: 1 1 auto;
  }
  .tok-kw { color: #b79df7; }
  .tok-str { color: #e2c07d; }
  .tok-fn { color: #7ab3f0; }
  .tok-cm { color: #677d99; }

  .kv-list {
    display: flex;
    flex-direction: column;
    gap: 9px;
    flex: 1 1 auto;
  }
  .kv-row {
    background: rgba(16, 23, 34, 0.85);
    border: 1px solid rgba(118, 152, 194, 0.20);
    border-radius: 10px;
    padding: 9px 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-size: 14px;
  }
  .kv-left {
    display: flex;
    align-items: center;
    gap: 9px;
    color: #e6eef8;
    font-weight: 500;
  }
  .kv-right {
    font-family: "JetBrains Mono", "Ubuntu Sans Mono", monospace;
    font-size: 12.5px;
    color: #8aa0bc;
  }
  .tag-badge {
    font-family: "JetBrains Mono", "Ubuntu Sans Mono", monospace;
    font-size: 11.5px;
    font-weight: 700;
    color: #a4c4e8;
    background: rgba(74, 108, 150, 0.24);
    border: 1px solid rgba(118, 168, 220, 0.28);
    border-radius: 6px;
    padding: 2px 7px;
    letter-spacing: 0.03em;
  }

  .chips-panel {
    background: rgba(16, 23, 34, 0.85);
    border: 1px solid rgba(118, 152, 194, 0.18);
    border-radius: 10px;
    padding: 12px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-content: flex-start;
    flex: 1 1 auto;
  }
  .chip {
    font-size: 13px;
    font-weight: 500;
    color: #cfe0f5;
    background: rgba(34, 48, 68, 0.85);
    border: 1px solid rgba(118, 152, 194, 0.24);
    border-radius: 999px;
    padding: 4px 11px;
    white-space: nowrap;
  }

  .bullet-list {
    background: rgba(16, 23, 34, 0.85);
    border: 1px solid rgba(118, 152, 194, 0.18);
    border-radius: 10px;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 7px;
    flex: 1 1 auto;
    list-style: none;
  }
  .bullet-list li {
    font-size: 14px;
    color: #c8d7ea;
    line-height: 1.35;
  }
  .bullet-list li code {
    font-family: "JetBrains Mono", "Ubuntu Sans Mono", monospace;
    font-size: 13px;
    color: #eef4fb;
  }

  .note-text {
    font-size: 13.5px;
    color: #8fa4bf;
    line-height: 1.4;
  }

  /* Locked footer pill */
  .footer-wrap {
    flex: 0 0 auto;
    display: flex;
    justify-content: center;
  }
  .footer-pill {
    background: rgba(20, 28, 40, 0.90);
    border: 1px solid rgba(128, 158, 194, 0.24);
    border-radius: 10px;
    padding: 9px 22px;
    font-size: 15px;
    color: #9bb0ca;
    line-height: 1.3;
  }
  .footer-pill code {
    font-family: "JetBrains Mono", "Ubuntu Sans Mono", monospace;
    font-size: 14px;
    color: #e2ecf8;
  }
`;

/**
 * Sätteri HAST plugin that wraps Markdown/MDX content images in the reusable `<i18n-lightbox-image>` element so
 * clicking any documentation image opens it in the fullscreen lightbox dialog.
 */

/** Creates the decorative expand icon rendered inside the image trigger button. */
function createExpandBadge() {
  return {
    type: "element",
    tagName: "span",
    properties: {
      className: ["lightbox-hint"],
      ariaHidden: "true",
    },
    children: [
      {
        type: "element",
        tagName: "svg",
        properties: {
          width: 16,
          height: 16,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 2,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        children: [
          { type: "element", tagName: "polyline", properties: { points: "15 3 21 3 21 9" }, children: [] },
          { type: "element", tagName: "polyline", properties: { points: "9 21 3 21 3 15" }, children: [] },
          { type: "element", tagName: "line", properties: { x1: 21, y1: 3, x2: 14, y2: 10 }, children: [] },
          { type: "element", tagName: "line", properties: { x1: 3, y1: 21, x2: 10, y2: 14 }, children: [] },
        ],
      },
    ],
  };
}

/**
 * Clones an `<img>` HAST node and wraps it in `<i18n-lightbox-image><button ...>`.
 *
 * @param {import("hast").Element} imgNode
 */
function createWrappedImage(imgNode) {
  const rawAlt = typeof imgNode.properties?.alt === "string" ? imgNode.properties.alt.trim() : "";
  const label = rawAlt ? `Open fullscreen image: ${rawAlt}` : "Open fullscreen image";

  return {
    type: "element",
    tagName: "i18n-lightbox-image",
    properties: {},
    children: [
      {
        type: "element",
        tagName: "button",
        properties: {
          type: "button",
          className: ["lightbox-trigger"],
          ariaHaspopup: "dialog",
          ariaLabel: label,
        },
        children: [
          {
            type: "element",
            tagName: "img",
            properties: { ...imgNode.properties },
            children: [],
          },
          createExpandBadge(),
        ],
      },
    ],
  };
}

/** Creates the Sätteri HAST plugin definition for wrapping documentation images. */
export function satteriLightboxImagesPlugin() {
  return {
    name: "i18n-works-lightbox-images",
    element: {
      filter: ["img"],
      /**
       * @param {import("hast").Element} node
       * @param {import("satteri").HastVisitorContext} ctx
       */
      visit(node, ctx) {
        let ancestor = ctx.parent(node);
        while (ancestor) {
          if (
            ancestor.type === "element" &&
            (ancestor.tagName === "a" || ancestor.tagName === "button" || ancestor.tagName === "i18n-lightbox-image")
          ) {
            return;
          }
          ancestor = ctx.parent(ancestor);
        }

        const wrapped = createWrappedImage(node);
        const parent = ctx.parent(node);

        if (parent?.type === "element" && parent.tagName === "p" && Array.isArray(parent.children)) {
          const meaningful = parent.children.filter((child) => !(child.type === "text" && child.value.trim() === ""));
          if (meaningful.length === 1) {
            ctx.replaceNode(parent, wrapped);
            return;
          }
        }

        ctx.replaceNode(node, wrapped);
      },
    },
  };
}

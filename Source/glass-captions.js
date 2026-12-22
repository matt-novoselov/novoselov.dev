// Enable edge refraction where the browser can apply SVG filters to a backdrop.
if (navigator.userAgentData?.brands.some(({ brand }) => brand === "Chromium")) {
  const svgNamespace = "http://www.w3.org/2000/svg";
  const refraction = 0.70;
  const depth = 0.30;
  const splay = 0.20;

  function svgElement(name, attributes) {
    const element = document.createElementNS(svgNamespace, name);
    for (const [key, value] of Object.entries(attributes)) {
      element.setAttribute(key, value);
    }
    return element;
  }

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (context) {
    const svg = svgElement("svg", { width: 0, height: 0, "aria-hidden": "true" });
    svg.style.position = "absolute";
    const definitions = svgElement("defs", {});
    svg.append(definitions);
    document.body.append(svg);

    function displacementMap(width, height, radius, rimWidth) {
      canvas.width = width;
      canvas.height = height;
      const image = context.createImageData(width, height);
      const centerX = width / 2;
      const centerY = height / 2;

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const dx = x + 0.5 - centerX;
          const dy = y + 0.5 - centerY;
          const edgeX = Math.max(Math.abs(dx) - (centerX - radius), 0);
          const edgeY = Math.max(Math.abs(dy) - (centerY - radius), 0);
          const distance = Math.hypot(edgeX, edgeY);
          const rim = Math.max(0, Math.min(1, (distance - radius + rimWidth) / rimWidth));
          const strength = distance ? 127 * rim ** (1 + splay) / distance : 0;
          const index = (y * width + x) * 4;

          // Sample towards the centre at the edge, fading to zero through the rim.
          image.data[index] = 128 - Math.sign(dx) * edgeX * strength;
          image.data[index + 1] = 128 - Math.sign(dy) * edgeY * strength;
          image.data[index + 2] = 128;
          image.data[index + 3] = 255;
        }
      }

      context.putImageData(image, 0, 0);
      return canvas.toDataURL("image/png");
    }

    const filters = new Map();
    const observer = new ResizeObserver(entries => {
      for (const { target } of entries) {
        const { width: measuredWidth, height: measuredHeight } = target.getBoundingClientRect();
        if (measuredWidth < 2 || measuredHeight < 2) continue;

        const width = Math.ceil(measuredWidth);
        const height = Math.ceil(measuredHeight);
        const radius = Math.min(parseFloat(getComputedStyle(target).borderTopLeftRadius), width / 2, height / 2);
        const rimWidth = radius * depth;
        const { filter, map, displacement } = filters.get(target);

        filter.setAttribute("width", width);
        filter.setAttribute("height", height);
        map.setAttribute("width", width);
        map.setAttribute("height", height);
        map.setAttribute("href", displacementMap(width, height, radius, rimWidth));
        displacement.setAttribute("scale", 2 * rimWidth * refraction);
        target.style.setProperty("--glass-refraction", `url(#${filter.id})`);
      }
    });

    document.querySelectorAll(".glass-caption").forEach((caption, index) => {
      const filter = svgElement("filter", {
        id: `caption-refraction-${index + 1}`,
        filterUnits: "userSpaceOnUse",
        "color-interpolation-filters": "sRGB",
        x: 0,
        y: 0
      });
      const map = svgElement("feImage", { x: 0, y: 0, preserveAspectRatio: "none", result: "edge" });
      const displacement = svgElement("feDisplacementMap", {
        in: "SourceGraphic",
        in2: "edge",
        xChannelSelector: "R",
        yChannelSelector: "G"
      });
      filter.append(map, displacement);
      definitions.append(filter);
      filters.set(caption, { filter, map, displacement });
      observer.observe(caption, { box: "border-box" });
    });
  }
}

import html2canvas from 'html2canvas';

// Converts any modern CSS color (oklch, oklab, color-mix, etc.) to standard rgb()/rgba() via Canvas 2D
let _colorCtx = null;
const toRgbaColor = (value) => {
  if (!value || typeof value !== 'string') return value;
  if (!/oklch|oklab|color-mix|lch\(|lab\(/i.test(value)) return value;

  if (!_colorCtx) {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    _colorCtx = c.getContext('2d', { willReadFrequently: true });
  }

  // Replace individual color functions inside gradients/shadows
  return value.replace(/(?:oklch|oklab|color-mix|lch|lab)\([^()]*(?:\([^()]*\)[^()]*)*\)/gi, (match) => {
    try {
      _colorCtx.clearRect(0, 0, 1, 1);
      _colorCtx.fillStyle = '#000000';
      _colorCtx.fillStyle = match;
      _colorCtx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = _colorCtx.getImageData(0, 0, 1, 1).data;
      return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
    } catch {
      return 'rgba(91, 71, 251, 0.5)';
    }
  });
};

// Copies all resolved computed styles inline onto a cloned DOM subtree
const inlineComputedStyles = (source, target, sanitizeColors = false) => {
  const srcQueue = [source];
  const dstQueue = [target];

  while (srcQueue.length > 0) {
    const srcEl = srcQueue.shift();
    const dstEl = dstQueue.shift();

    if (srcEl.nodeType === 1 && dstEl.nodeType === 1) {
      const computed = window.getComputedStyle(srcEl);
      let cssText = '';
      for (let i = 0; i < computed.length; i += 1) {
        const prop = computed[i];
        let val = computed.getPropertyValue(prop);
        if (!val) continue;
        if (sanitizeColors) {
          val = toRgbaColor(val);
        }
        cssText += `${prop}:${val};`;
      }
      const existingInline = dstEl.getAttribute('style') || '';
      dstEl.setAttribute('style', `${cssText}${existingInline}`);
      // Ensure gradients/text-clip work reliably
      if (computed.webkitBackgroundClip === 'text' || computed.backgroundClip === 'text') {
        dstEl.style.webkitBackgroundClip = 'text';
        dstEl.style.backgroundClip = 'text';
      }
    }

    const srcChildren = srcEl.children || [];
    const dstChildren = dstEl.children || [];
    for (let i = 0; i < srcChildren.length; i += 1) {
      if (dstChildren[i]) {
        srcQueue.push(srcChildren[i]);
        dstQueue.push(dstChildren[i]);
      }
    }
  }
};

const renderViaForeignObject = (element, { scale = 2, backgroundColor = '#FFFFFF' }) =>
  new Promise((resolve, reject) => {
    const rect = element.getBoundingClientRect();
    const width = Math.ceil(element.offsetWidth || rect.width);
    const height = Math.ceil(element.offsetHeight || rect.height);
    if (!width || !height) {
      reject(new Error('Element has zero dimensions'));
      return;
    }

    const clone = element.cloneNode(true);
    inlineComputedStyles(element, clone, false);
    clone.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    clone.style.margin = '0';

    const serializedHtml = new XMLSerializer().serializeToString(clone);
    const svgMarkup = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
        <foreignObject x="0" y="0" width="100%" height="100%">
          ${serializedHtml}
        </foreignObject>
      </svg>
    `.trim();

    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width * scale;
        canvas.height = height * scale;
        const ctx = canvas.getContext('2d');
        if (backgroundColor) {
          ctx.fillStyle = backgroundColor;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, width, height);
        const pngDataUrl = canvas.toDataURL('image/png');
        resolve(pngDataUrl);
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('SVG foreignObject image failed to load'));
    img.src = dataUrl;
  });

const renderViaSanitizedHtml2Canvas = async (element, { scale = 2, backgroundColor = '#FFFFFF' }) => {
  const uniqueId = `export-target-${Date.now()}`;
  const prevId = element.getAttribute('data-export-id');
  element.setAttribute('data-export-id', uniqueId);

  try {
    const canvas = await html2canvas(element, {
      scale,
      useCORS: true,
      allowTaint: true,
      backgroundColor,
      logging: false,
      onclone: (clonedDoc) => {
        const clonedTarget = clonedDoc.querySelector(`[data-export-id="${uniqueId}"]`);
        if (clonedTarget) {
          inlineComputedStyles(element, clonedTarget, true);
        }
        // Remove Tailwind v4 stylesheets so html2canvas doesn't crash parsing oklch()/color-mix()
        clonedDoc.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => node.remove());
      },
    });
    return canvas.toDataURL('image/png');
  } finally {
    if (prevId) {
      element.setAttribute('data-export-id', prevId);
    } else {
      element.removeAttribute('data-export-id');
    }
  }
};

export const exportElementAsPng = async (
  element,
  filename,
  { scale = 2, backgroundColor = '#FFFFFF' } = {}
) => {
  if (!element) throw new Error('Target element not found');

  let pngDataUrl;
  try {
    pngDataUrl = await renderViaForeignObject(element, { scale, backgroundColor });
  } catch (foreignErr) {
    console.warn('Primary SVG export fallback triggered:', foreignErr.message);
    pngDataUrl = await renderViaSanitizedHtml2Canvas(element, { scale, backgroundColor });
  }

  const link = document.createElement('a');
  link.download = filename;
  link.href = pngDataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return pngDataUrl;
};

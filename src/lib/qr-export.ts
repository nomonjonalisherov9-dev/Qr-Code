import type { ExportFormat, QRConfig } from "@/types/qr";
import { buildQRCodeStylingOptions, getRoundedLogoDataUrl } from "./qr-utils";

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function getFrameExtraSpace(config: QRConfig, scale: number) {
  const hasFrame = config.frameStyle !== "none";
  if (!hasFrame) {
    return { topExtra: 0, bottomExtra: 0, sideExtra: 0 };
  }
  switch (config.frameStyle) {
    case "bottom-banner":
    case "rounded-card":
    case "badge":
      return { topExtra: 0, bottomExtra: Math.round(62 * scale), sideExtra: 0 };
    case "top-banner":
      return { topExtra: Math.round(62 * scale), bottomExtra: 0, sideExtra: 0 };
    case "phone":
      return {
        topExtra: Math.round(42 * scale),
        bottomExtra: Math.round(66 * scale),
        sideExtra: Math.round(14 * scale),
      };
    case "corner-brackets":
      return {
        topExtra: Math.round(18 * scale),
        bottomExtra: Math.round(52 * scale),
        sideExtra: Math.round(18 * scale),
      };
    case "minimal-border":
      return {
        topExtra: Math.round(10 * scale),
        bottomExtra: Math.round(46 * scale),
        sideExtra: Math.round(10 * scale),
      };
    default:
      return { topExtra: 0, bottomExtra: 0, sideExtra: 0 };
  }
}

/**
 * Pure HTML5 Canvas 2D compositor — NO html2canvas!
 * Produces razor-sharp 512px / 1024px / 2048px / 4096px output.
 */
export async function renderCompositeCanvas(
  config: QRConfig,
  encodedData: string,
  logoDataUrl: string | null,
  customBgImageUrl: string | null,
  targetSize: number,
  forceOpaqueForJpg = false
): Promise<HTMLCanvasElement> {
  const { default: QRCodeStyling } = await import("qr-code-styling");

  const baseRef = 360;
  const scale = targetSize / baseRef;
  const pad = Math.round(config.cardPadding * scale);
  const { topExtra, bottomExtra, sideExtra } = getFrameExtraSpace(config, scale);

  const qrDrawSize = Math.max(128, targetSize - (pad + sideExtra) * 2);
  const canvasW = targetSize;
  const canvasH = qrDrawSize + pad * 2 + topExtra + bottomExtra;

  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  // JPG does not support transparency — fill solid white base
  if (forceOpaqueForJpg) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvasW, canvasH);
  }

  const cardRadius = Math.round(config.cardRadius * scale);

  // Clip card region
  ctx.save();
  drawRoundedRectPath(ctx, 0, 0, canvasW, canvasH, cardRadius);
  ctx.clip();

  // Background fill
  const bgOpacity = Math.max(0, Math.min(1, config.cardBgOpacity / 100));
  ctx.save();
  ctx.globalAlpha = bgOpacity;

  if (config.cardBgType === "transparent") {
    if (forceOpaqueForJpg) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvasW, canvasH);
    }
  } else if (config.cardBgType === "image" && customBgImageUrl) {
    try {
      const bgImg = await loadImage(customBgImageUrl);
      const coverScale = Math.max(canvasW / bgImg.width, canvasH / bgImg.height);
      const bw = bgImg.width * coverScale;
      const bh = bgImg.height * coverScale;
      ctx.drawImage(bgImg, (canvasW - bw) / 2, (canvasH - bh) / 2, bw, bh);
    } catch {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvasW, canvasH);
    }
  } else if (config.cardBgType === "linear") {
    const angleRad = ((config.cardBgAngle - 90) * Math.PI) / 180;
    const cx = canvasW / 2;
    const cy = canvasH / 2;
    const diag = Math.hypot(canvasW, canvasH) / 2;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(angleRad) * diag,
      cy - Math.sin(angleRad) * diag,
      cx + Math.cos(angleRad) * diag,
      cy + Math.sin(angleRad) * diag
    );
    grad.addColorStop(0, config.cardBgColor || "#FFFFFF");
    if (config.cardBgColor3) {
      grad.addColorStop(0.5, config.cardBgColor2 || config.cardBgColor);
      grad.addColorStop(1, config.cardBgColor3);
    } else {
      grad.addColorStop(1, config.cardBgColor2 || config.cardBgColor);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);
  } else if (config.cardBgType === "radial") {
    const grad = ctx.createRadialGradient(
      canvasW * 0.3,
      canvasH * 0.25,
      canvasW * 0.05,
      canvasW * 0.5,
      canvasH * 0.5,
      Math.max(canvasW, canvasH) * 0.85
    );
    grad.addColorStop(0, config.cardBgColor || "#FFFFFF");
    grad.addColorStop(1, config.cardBgColor2 || config.cardBgColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);
  } else {
    ctx.fillStyle = config.cardBgColor || "#FFFFFF";
    ctx.fillRect(0, 0, canvasW, canvasH);
  }

  // Optional subtle studio grain
  if (config.cardBgGrain && config.cardBgType !== "transparent") {
    ctx.fillStyle = "rgba(15, 20, 18, 0.035)";
    const step = Math.max(4, Math.round(5 * scale));
    for (let y = 0; y < canvasH; y += step) {
      for (let x = (y % (step * 2) === 0 ? 0 : step / 2); x < canvasW; x += step) {
        ctx.fillRect(x, y, Math.max(1, scale * 0.8), Math.max(1, scale * 0.8));
      }
    }
  }

  ctx.restore();

  // Generate QR as high-res SVG -> draw onto Canvas 2D
  const preparedLogo = logoDataUrl
    ? await getRoundedLogoDataUrl(logoDataUrl, config.logoRadius)
    : null;
  const qrOptions = buildQRCodeStylingOptions(config, encodedData, preparedLogo, qrDrawSize);
  const qrInstance = new QRCodeStyling(qrOptions);
  const rawSvg = await qrInstance.getRawData("svg");
  if (rawSvg) {
    const svgBlob =
      rawSvg instanceof Blob
        ? rawSvg
        : new Blob([rawSvg as unknown as BlobPart], { type: "image/svg+xml" });
    const svgUrl = URL.createObjectURL(svgBlob);
    try {
      const qrImg = await loadImage(svgUrl);
      const qrX = pad + sideExtra;
      const qrY = pad + topExtra;
      ctx.drawImage(qrImg, qrX, qrY, qrDrawSize, qrDrawSize);
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  }

  // Draw Frame Decorations & Caption
  const fontSize = Math.round(config.frameTextSize * scale);
  const caption = (config.frameText || "").trim();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${fontSize}px Manrope, -apple-system, BlinkMacSystemFont, sans-serif`;

  if (config.frameStyle === "bottom-banner") {
    const bannerH = bottomExtra;
    ctx.fillStyle = config.frameColor;
    ctx.fillRect(0, canvasH - bannerH, canvasW, bannerH);
    if (caption) {
      ctx.fillStyle = config.frameTextColor;
      ctx.fillText(caption, canvasW / 2, canvasH - bannerH / 2);
    }
  } else if (config.frameStyle === "top-banner") {
    const bannerH = topExtra;
    ctx.fillStyle = config.frameColor;
    ctx.fillRect(0, 0, canvasW, bannerH);
    if (caption) {
      ctx.fillStyle = config.frameTextColor;
      ctx.fillText(caption, canvasW / 2, bannerH / 2);
    }
  } else if (config.frameStyle === "rounded-card") {
    const pillW = Math.min(canvasW - pad * 1.4, Math.max(canvasW * 0.62, ctx.measureText(caption).width + 44 * scale));
    const pillH = Math.round(40 * scale);
    const pillX = (canvasW - pillW) / 2;
    const pillY = canvasH - bottomExtra + Math.round(10 * scale);
    ctx.fillStyle = config.frameColor;
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();
    if (caption) {
      ctx.fillStyle = config.frameTextColor;
      ctx.fillText(caption, canvasW / 2, pillY + pillH / 2);
    }
    // Outer frame border
    ctx.strokeStyle = config.frameColor;
    ctx.lineWidth = Math.max(2, Math.round(3 * scale));
    drawRoundedRectPath(
      ctx,
      ctx.lineWidth / 2,
      ctx.lineWidth / 2,
      canvasW - ctx.lineWidth,
      canvasH - ctx.lineWidth,
      cardRadius
    );
    ctx.stroke();
  } else if (config.frameStyle === "phone") {
    // Phone bezel border
    const borderW = Math.max(4, Math.round(6 * scale));
    ctx.strokeStyle = config.frameColor;
    ctx.lineWidth = borderW;
    drawRoundedRectPath(
      ctx,
      borderW / 2,
      borderW / 2,
      canvasW - borderW,
      canvasH - borderW,
      Math.max(cardRadius, Math.round(28 * scale))
    );
    ctx.stroke();
    // Dynamic island notch
    const notchW = Math.round(76 * scale);
    const notchH = Math.round(14 * scale);
    ctx.fillStyle = config.frameColor;
    drawRoundedRectPath(ctx, (canvasW - notchW) / 2, Math.round(16 * scale), notchW, notchH, notchH / 2);
    ctx.fill();
    // Bottom pill
    const pillW = canvasW - pad * 2;
    const pillH = Math.round(40 * scale);
    const pillY = canvasH - bottomExtra + Math.round(8 * scale);
    drawRoundedRectPath(ctx, pad, pillY, pillW, pillH, Math.round(12 * scale));
    ctx.fill();
    if (caption) {
      ctx.fillStyle = config.frameTextColor;
      ctx.fillText(caption, canvasW / 2, pillY + pillH / 2);
    }
  } else if (config.frameStyle === "badge") {
    // Dashed receipt / ticket divider + badge
    const divY = canvasH - bottomExtra + Math.round(4 * scale);
    ctx.save();
    ctx.strokeStyle = config.frameColor;
    ctx.globalAlpha = 0.35;
    ctx.setLineDash([Math.round(6 * scale), Math.round(6 * scale)]);
    ctx.lineWidth = Math.max(1.5, Math.round(2 * scale));
    ctx.beginPath();
    ctx.moveTo(pad, divY);
    ctx.lineTo(canvasW - pad, divY);
    ctx.stroke();
    ctx.restore();

    const badgeW = Math.min(canvasW - pad * 2, Math.max(canvasW * 0.56, ctx.measureText(caption).width + 38 * scale));
    const badgeH = Math.round(36 * scale);
    const badgeY = canvasH - bottomExtra + Math.round(16 * scale);
    ctx.fillStyle = config.frameColor;
    drawRoundedRectPath(ctx, (canvasW - badgeW) / 2, badgeY, badgeW, badgeH, Math.round(10 * scale));
    ctx.fill();
    if (caption) {
      ctx.fillStyle = config.frameTextColor;
      ctx.fillText(caption, canvasW / 2, badgeY + badgeH / 2);
    }
  } else if (config.frameStyle === "corner-brackets") {
    const bLen = Math.round(28 * scale);
    const bOff = Math.round(16 * scale);
    const qrBottom = pad + topExtra + qrDrawSize;
    ctx.strokeStyle = config.frameColor;
    ctx.lineWidth = Math.max(3, Math.round(4 * scale));
    ctx.lineCap = "round";

    const corners: Array<[number, number, number, number]> = [
      [bOff, bOff, 1, 1],
      [canvasW - bOff, bOff, -1, 1],
      [bOff, qrBottom + Math.round(8 * scale), 1, -1],
      [canvasW - bOff, qrBottom + Math.round(8 * scale), -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * bLen);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * bLen, cy);
      ctx.stroke();
    }
    if (caption) {
      ctx.fillStyle = config.frameTextColor;
      ctx.fillText(caption, canvasW / 2, canvasH - bottomExtra / 2 + Math.round(4 * scale));
    }
  } else if (config.frameStyle === "minimal-border") {
    const lw = Math.max(1.5, Math.round(2 * scale));
    ctx.strokeStyle = config.frameColor;
    ctx.lineWidth = lw;
    drawRoundedRectPath(
      ctx,
      Math.round(8 * scale),
      Math.round(8 * scale),
      canvasW - Math.round(16 * scale),
      canvasH - Math.round(16 * scale),
      Math.max(4, cardRadius - Math.round(6 * scale))
    );
    ctx.stroke();
    if (caption) {
      ctx.fillStyle = config.frameTextColor;
      ctx.fillText(caption, canvasW / 2, canvasH - bottomExtra / 2);
    }
  }

  ctx.restore();
  return canvas;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Pure Vector SVG Export (background + frame + QR vector nodes)
 */
export async function exportCompositeSVG(
  config: QRConfig,
  encodedData: string,
  logoDataUrl: string | null
): Promise<Blob> {
  const { default: QRCodeStyling } = await import("qr-code-styling");

  const baseSize = 512;
  const scale = baseSize / 360;
  const pad = Math.round(config.cardPadding * scale);
  const { topExtra, bottomExtra, sideExtra } = getFrameExtraSpace(config, scale);
  const qrSize = Math.max(160, baseSize - (pad + sideExtra) * 2);
  const totalW = baseSize;
  const totalH = qrSize + pad * 2 + topExtra + bottomExtra;
  const r = Math.round(config.cardRadius * scale);

  const preparedLogo = logoDataUrl
    ? await getRoundedLogoDataUrl(logoDataUrl, config.logoRadius)
    : null;
  const qrOptions = buildQRCodeStylingOptions(config, encodedData, preparedLogo, qrSize);
  const qrInstance = new QRCodeStyling(qrOptions);
  const rawSvg = await qrInstance.getRawData("svg");
  let innerSvgText = "";
  if (rawSvg) {
    innerSvgText =
      rawSvg instanceof Blob
        ? await rawSvg.text()
        : new TextDecoder().decode(rawSvg as unknown as ArrayBuffer);
  }
  // Extract inner content of <svg ...>...</svg>
  const match = innerSvgText.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  const qrInner = match ? match[1] : innerSvgText;

  let bgDef = "";
  let bgFill = "none";
  if (config.cardBgType === "solid") {
    bgFill = config.cardBgColor || "#FFFFFF";
  } else if (config.cardBgType === "linear") {
    bgDef = `<linearGradient id="cardBgGrad" gradientTransform="rotate(${config.cardBgAngle})">
      <stop offset="0%" stop-color="${config.cardBgColor}" />
      ${config.cardBgColor3 ? `<stop offset="50%" stop-color="${config.cardBgColor2}" /><stop offset="100%" stop-color="${config.cardBgColor3}" />` : `<stop offset="100%" stop-color="${config.cardBgColor2}" />`}
    </linearGradient>`;
    bgFill = "url(#cardBgGrad)";
  } else if (config.cardBgType === "radial") {
    bgDef = `<radialGradient id="cardBgGrad" cx="30%" cy="25%" r="80%">
      <stop offset="0%" stop-color="${config.cardBgColor}" />
      <stop offset="100%" stop-color="${config.cardBgColor2}" />
    </radialGradient>`;
    bgFill = "url(#cardBgGrad)";
  }

  const caption = escapeXml((config.frameText || "").trim());
  const fontSize = Math.round(config.frameTextSize * scale);
  let frameSvg = "";

  if (config.frameStyle === "bottom-banner") {
    frameSvg = `
      <rect x="0" y="${totalH - bottomExtra}" width="${totalW}" height="${bottomExtra}" fill="${config.frameColor}" />
      <text x="${totalW / 2}" y="${totalH - bottomExtra / 2}" text-anchor="middle" dominant-baseline="central" font-family="Manrope, sans-serif" font-weight="700" font-size="${fontSize}" fill="${config.frameTextColor}">${caption}</text>
    `;
  } else if (config.frameStyle === "top-banner") {
    frameSvg = `
      <rect x="0" y="0" width="${totalW}" height="${topExtra}" fill="${config.frameColor}" />
      <text x="${totalW / 2}" y="${topExtra / 2}" text-anchor="middle" dominant-baseline="central" font-family="Manrope, sans-serif" font-weight="700" font-size="${fontSize}" fill="${config.frameTextColor}">${caption}</text>
    `;
  } else if (config.frameStyle === "rounded-card" || config.frameStyle === "badge" || config.frameStyle === "phone") {
    const pillW = Math.round(totalW * 0.66);
    const pillH = Math.round(38 * scale);
    const pillX = (totalW - pillW) / 2;
    const pillY = totalH - bottomExtra + Math.round(11 * scale);
    frameSvg = `
      <rect x="2" y="2" width="${totalW - 4}" height="${totalH - 4}" rx="${r}" fill="none" stroke="${config.frameColor}" stroke-width="${config.frameStyle === "phone" ? 6 : 3}" />
      <rect x="${pillX}" y="${pillY}" width="${pillW}" height="${pillH}" rx="${pillH / 2}" fill="${config.frameColor}" />
      <text x="${totalW / 2}" y="${pillY + pillH / 2}" text-anchor="middle" dominant-baseline="central" font-family="Manrope, sans-serif" font-weight="700" font-size="${fontSize}" fill="${config.frameTextColor}">${caption}</text>
    `;
  } else if (config.frameStyle === "minimal-border" || config.frameStyle === "corner-brackets") {
    frameSvg = `
      <rect x="10" y="10" width="${totalW - 20}" height="${totalH - 20}" rx="${Math.max(4, r - 6)}" fill="none" stroke="${config.frameColor}" stroke-width="2.5" />
      <text x="${totalW / 2}" y="${totalH - bottomExtra / 2}" text-anchor="middle" dominant-baseline="central" font-family="Manrope, sans-serif" font-weight="700" font-size="${fontSize}" fill="${config.frameTextColor}">${caption}</text>
    `;
  }

  const finalSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <defs>
    ${bgDef}
    <clipPath id="cardClip"><rect x="0" y="0" width="${totalW}" height="${totalH}" rx="${r}" /></clipPath>
  </defs>
  <g clip-path="url(#cardClip)">
    ${bgFill !== "none" ? `<rect x="0" y="0" width="${totalW}" height="${totalH}" fill="${bgFill}" fill-opacity="${config.cardBgOpacity / 100}" />` : ""}
    <g transform="translate(${pad + sideExtra}, ${pad + topExtra})">
      ${qrInner}
    </g>
    ${frameSvg}
  </g>
</svg>`;

  return new Blob([finalSvg], { type: "image/svg+xml;charset=utf-8" });
}

export async function exportQRFile(
  config: QRConfig,
  encodedData: string,
  logoDataUrl: string | null,
  customBgImageUrl: string | null,
  format: ExportFormat,
  size: number,
  filenameBase = "qrcraft-code"
): Promise<Blob> {
  if (format === "svg") {
    const blob = await exportCompositeSVG(config, encodedData, logoDataUrl);
    downloadBlob(blob, `${filenameBase}.svg`);
    return blob;
  }

  const canvas = await renderCompositeCanvas(
    config,
    encodedData,
    logoDataUrl,
    customBgImageUrl,
    size,
    format === "jpg"
  );

  const mime =
    format === "jpg"
      ? "image/jpeg"
      : format === "webp"
        ? "image/webp"
        : "image/png";

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Export failed"))),
      mime,
      format === "png" ? undefined : 0.94
    );
  });

  downloadBlob(blob, `${filenameBase}.${format}`);
  return blob;
}

export async function generateQRBlobForBulk(
  config: QRConfig,
  encodedData: string,
  logoDataUrl: string | null,
  customBgImageUrl: string | null,
  format: "png" | "svg",
  size = 1024
): Promise<Blob> {
  if (format === "svg") {
    return exportCompositeSVG(config, encodedData, logoDataUrl);
  }
  const canvas = await renderCompositeCanvas(
    config,
    encodedData,
    logoDataUrl,
    customBgImageUrl,
    size,
    false
  );
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Blob failed"))),
      "image/png"
    );
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

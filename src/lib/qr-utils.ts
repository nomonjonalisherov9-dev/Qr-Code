import type {
  QRConfig,
  QRContentData,
  QRContentType,
  StudioBackground,
} from "@/types/qr";

function escapeWifi(val: string): string {
  return val.replace(/([\\;,:"])/g, "\\$1");
}

function formatIcalDate(localDateTime: string): string {
  if (!localDateTime) return "";
  const d = new Date(localDateTime);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
    d.getUTCHours()
  )}${pad(d.getUTCMinutes())}00Z`;
}

export function encodeQRPayload(type: QRContentType, data: QRContentData): string {
  switch (type) {
    case "url": {
      const raw = data.url.trim();
      if (!raw) return "https://qrcraft.studio";
      if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(raw)) return raw;
      return `https://${raw}`;
    }
    case "text":
      return data.text.trim() || "QRCraft Studio";
    case "wifi": {
      const ssid = escapeWifi(data.wifiSsid.trim() || "MyWiFi");
      const enc = data.wifiEncryption || "WPA";
      const pass = enc === "nopass" ? "" : escapeWifi(data.wifiPassword);
      const hidden = data.wifiHidden ? "true" : "false";
      return `WIFI:T:${enc};S:${ssid};P:${pass};H:${hidden};;`;
    }
    case "vcard": {
      const fn = `${data.vcardFirstName.trim()} ${data.vcardLastName.trim()}`.trim() || "QRCraft User";
      const lines = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:${data.vcardLastName.trim()};${data.vcardFirstName.trim()};;;`,
        `FN:${fn}`,
      ];
      if (data.vcardOrg.trim()) lines.push(`ORG:${data.vcardOrg.trim()}`);
      if (data.vcardTitle.trim()) lines.push(`TITLE:${data.vcardTitle.trim()}`);
      if (data.vcardPhone.trim()) lines.push(`TEL;TYPE=CELL:${data.vcardPhone.trim()}`);
      if (data.vcardEmail.trim()) lines.push(`EMAIL:${data.vcardEmail.trim()}`);
      if (data.vcardWebsite.trim()) lines.push(`URL:${data.vcardWebsite.trim()}`);
      if (data.vcardAddress.trim()) lines.push(`ADR:;;${data.vcardAddress.trim()};;;;`);
      lines.push("END:VCARD");
      return lines.join("\n");
    }
    case "telegram": {
      const raw = data.telegramUsername.trim();
      if (!raw) return "https://t.me/nomonjon_alisherov";
      if (/^https?:\/\//i.test(raw)) return raw;
      return `https://t.me/${raw.replace(/^@/, "")}`;
    }
    case "instagram": {
      const raw = data.instagramUsername.trim();
      if (!raw) return "https://instagram.com";
      if (/^https?:\/\//i.test(raw)) return raw;
      return `https://instagram.com/${raw.replace(/^@/, "")}`;
    }
    case "whatsapp": {
      const digits = data.whatsappPhone.replace(/[^\d]/g, "") || "998901234567";
      const msg = data.whatsappMessage.trim();
      return msg
        ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/${digits}`;
    }
    case "phone": {
      const num = data.phoneNumber.trim() || "+998901234567";
      return `tel:${num.replace(/\s+/g, "")}`;
    }
    case "email": {
      const to = data.emailTo.trim() || "hello@qrcraft.studio";
      const params: string[] = [];
      if (data.emailSubject.trim()) {
        params.push(`subject=${encodeURIComponent(data.emailSubject.trim())}`);
      }
      if (data.emailBody.trim()) {
        params.push(`body=${encodeURIComponent(data.emailBody.trim())}`);
      }
      return params.length ? `mailto:${to}?${params.join("&")}` : `mailto:${to}`;
    }
    case "sms": {
      const phone = data.smsPhone.trim() || "+998901234567";
      const body = data.smsMessage.trim();
      return `SMSTO:${phone}:${body}`;
    }
    case "geo": {
      const lat = data.geoLat.trim() || "41.2995";
      const lng = data.geoLng.trim() || "69.2401";
      return `geo:${lat},${lng}`;
    }
    case "event": {
      const title = data.eventTitle.trim() || "QRCraft Event";
      const start = formatIcalDate(data.eventStart) || "20260101T100000Z";
      const end = formatIcalDate(data.eventEnd) || start;
      const lines = [
        "BEGIN:VEVENT",
        `SUMMARY:${title}`,
        `DTSTART:${start}`,
        `DTEND:${end}`,
      ];
      if (data.eventLocation.trim()) lines.push(`LOCATION:${data.eventLocation.trim()}`);
      if (data.eventDescription.trim()) lines.push(`DESCRIPTION:${data.eventDescription.trim()}`);
      lines.push("END:VEVENT");
      return lines.join("\n");
    }
    default:
      return "https://qrcraft.studio";
  }
}

export function hexToRgb(hex: string): [number, number, number] | null {
  if (!hex || hex === "transparent") return null;
  let clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function relativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const rgb1 = hexToRgb(hex1);
  const rgb2 = hexToRgb(hex2);
  if (!rgb1 || !rgb2) return 21;
  const l1 = relativeLuminance(rgb1);
  const l2 = relativeLuminance(rgb2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export interface ContrastAssessment {
  ratio: number;
  level: "excellent" | "medium" | "poor";
}

export function assessQRContrast(config: QRConfig): ContrastAssessment {
  const effectiveBg =
    config.cardBgType === "transparent" || config.cardBgType === "image"
      ? "#FFFFFF"
      : config.cardBgColor;

  let ratio = getContrastRatio(config.fgColor, effectiveBg);
  if (config.fgType !== "solid") {
    const ratio2 = getContrastRatio(config.fgColor2, effectiveBg);
    ratio = Math.min(ratio, ratio2);
  }
  if (config.cardBgType === "linear" || config.cardBgType === "radial") {
    const ratioBg2 = getContrastRatio(config.fgColor, config.cardBgColor2);
    ratio = Math.min(ratio, ratioBg2);
  }

  const level: ContrastAssessment["level"] =
    ratio >= 4.5 ? "excellent" : ratio >= 3.0 ? "medium" : "poor";

  return { ratio, level };
}

export function computeFixedFgColor(bgHex: string): string {
  const rgb = hexToRgb(bgHex);
  if (!rgb) return "#0F1412";
  const lum = relativeLuminance(rgb);
  return lum > 0.35 ? "#0F1412" : "#F2F5F3";
}

export function getCardBackgroundCss(
  config: QRConfig,
  customBgImageUrl: string | null
): string {
  if (config.cardBgType === "transparent") return "transparent";
  if (config.cardBgType === "image" && customBgImageUrl) {
    return `url("${customBgImageUrl}") center/cover no-repeat`;
  }
  if (config.cardBgType === "linear") {
    if (config.cardBgColor3) {
      return `linear-gradient(${config.cardBgAngle}deg, ${config.cardBgColor} 0%, ${config.cardBgColor2} 50%, ${config.cardBgColor3} 100%)`;
    }
    return `linear-gradient(${config.cardBgAngle}deg, ${config.cardBgColor} 0%, ${config.cardBgColor2} 100%)`;
  }
  if (config.cardBgType === "radial") {
    return `radial-gradient(circle at 30% 25%, ${config.cardBgColor} 0%, ${config.cardBgColor2} 100%)`;
  }
  return config.cardBgColor || "#FFFFFF";
}

export function getAmbientColor(config: QRConfig): string {
  if (config.cardBgType === "transparent" || config.cardBgColor === "#FFFFFF") {
    return config.fgColor;
  }
  if (config.fgType !== "solid") return config.fgColor2;
  return config.cardBgColor2 && config.cardBgType !== "solid"
    ? config.cardBgColor2
    : config.fgColor;
}

export function applyStudioBackgroundToConfig(
  bg: StudioBackground,
  prev: QRConfig
): QRConfig {
  const next: QRConfig = {
    ...prev,
    cardBgId: bg.id,
    cardBgType: bg.type,
    cardBgColor: bg.color1,
    cardBgColor2: bg.color2 ?? bg.color1,
    cardBgColor3: bg.color3,
    cardBgAngle: bg.angle ?? 135,
    cardBgCss: bg.cssValue,
    cardBgGrain: Boolean(bg.grain),
  };

  // Automatically ensure readable contrast when switching between light and dark studio surfaces
  const assessment = assessQRContrast(next);
  if (assessment.ratio < 3.2) {
    next.fgColor = bg.recommendedFg;
    if (next.fgType !== "solid") {
      next.fgColor2 = bg.recommendedFg;
    }
    if (next.useCustomCornerColors) {
      next.cornerSquareColor = bg.recommendedFg;
      next.cornerDotColor = bg.recommendedFg;
    }
  }
  return next;
}

export function getRoundedLogoDataUrl(
  srcDataUrl: string,
  radiusPercent: number
): Promise<string> {
  if (radiusPercent <= 0) return Promise.resolve(srcDataUrl);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(srcDataUrl);
        return;
      }
      const r = (Math.min(radiusPercent, 50) / 100) * size;
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(size - r, 0);
      ctx.quadraticCurveTo(size, 0, size, r);
      ctx.lineTo(size, size - r);
      ctx.quadraticCurveTo(size, size, size - r, size);
      ctx.lineTo(r, size);
      ctx.quadraticCurveTo(0, size, 0, size - r);
      ctx.lineTo(0, r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.closePath();
      ctx.clip();

      // Cover crop
      const scale = Math.max(size / img.width, size / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(srcDataUrl);
    img.src = srcDataUrl;
  });
}

export function buildQRCodeStylingOptions(
  config: QRConfig,
  encodedData: string,
  logoDataUrl: string | null,
  pixelSize = 320
) {
  const rad = ((config.fgGradientAngle % 360) * Math.PI) / 180;
  const fgGradient =
    config.fgType === "solid"
      ? undefined
      : {
          type: config.fgType as "linear" | "radial",
          rotation: rad,
          colorStops: [
            { offset: 0, color: config.fgColor },
            { offset: 1, color: config.fgColor2 },
          ],
        };

  return {
    width: pixelSize,
    height: pixelSize,
    type: "svg" as const,
    data: encodedData,
    margin: Math.round((config.margin / 1024) * pixelSize),
    qrOptions: {
      errorCorrectionLevel: config.errorCorrection,
    },
    image: logoDataUrl ?? undefined,
    imageOptions: {
      hideBackgroundDots: config.hideBackgroundDots,
      imageSize: config.logoSize,
      margin: Math.round((config.logoMargin / 320) * pixelSize),
      crossOrigin: "anonymous",
    },
    dotsOptions: {
      type: config.dotType,
      color: config.fgColor,
      gradient: fgGradient,
    },
    cornersSquareOptions: {
      type: config.cornerSquareType,
      color: config.useCustomCornerColors ? config.cornerSquareColor : config.fgColor,
      gradient: config.useCustomCornerColors ? undefined : fgGradient,
    },
    cornersDotOptions: {
      type: config.cornerDotType,
      color: config.useCustomCornerColors ? config.cornerDotColor : config.fgColor,
      gradient: config.useCustomCornerColors ? undefined : fgGradient,
    },
    backgroundOptions: {
      color: "transparent",
    },
  };
}

export type QRContentType =
  | "url"
  | "text"
  | "wifi"
  | "vcard"
  | "telegram"
  | "instagram"
  | "whatsapp"
  | "phone"
  | "email"
  | "sms"
  | "geo"
  | "event";

export type DotStyle =
  | "square"
  | "rounded"
  | "dots"
  | "classy"
  | "classy-rounded"
  | "extra-rounded";

export type CornerSquareStyle = "square" | "dot" | "extra-rounded";
export type CornerDotStyle = "square" | "dot";
export type ErrorCorrectionLevel = "L" | "M" | "Q" | "H";
export type ColorMode = "solid" | "linear" | "radial";
export type CardBgMode = "solid" | "linear" | "radial" | "transparent" | "image";

export type FrameStyle =
  | "none"
  | "bottom-banner"
  | "top-banner"
  | "rounded-card"
  | "phone"
  | "badge"
  | "corner-brackets"
  | "minimal-border";

export type ExportFormat = "png" | "svg" | "jpg" | "webp";
export type ExportSize = 512 | 1024 | 2048 | 4096;

export interface QRContentData {
  url: string;
  text: string;
  wifiSsid: string;
  wifiPassword: string;
  wifiEncryption: "WPA" | "WEP" | "nopass";
  wifiHidden: boolean;
  vcardFirstName: string;
  vcardLastName: string;
  vcardPhone: string;
  vcardEmail: string;
  vcardOrg: string;
  vcardTitle: string;
  vcardWebsite: string;
  vcardAddress: string;
  telegramUsername: string;
  instagramUsername: string;
  whatsappPhone: string;
  whatsappMessage: string;
  phoneNumber: string;
  emailTo: string;
  emailSubject: string;
  emailBody: string;
  smsPhone: string;
  smsMessage: string;
  geoLat: string;
  geoLng: string;
  eventTitle: string;
  eventLocation: string;
  eventStart: string;
  eventEnd: string;
  eventDescription: string;
}

export interface QRConfig {
  contentType: QRContentType;
  contentData: QRContentData;
  // Foreground
  fgType: ColorMode;
  fgColor: string;
  fgColor2: string;
  fgGradientAngle: number;
  // Corners
  useCustomCornerColors: boolean;
  cornerSquareColor: string;
  cornerDotColor: string;
  // Shape & Precision
  dotType: DotStyle;
  cornerSquareType: CornerSquareStyle;
  cornerDotType: CornerDotStyle;
  size: number;
  margin: number;
  errorCorrection: ErrorCorrectionLevel;
  // Card Background
  cardBgId: string;
  cardBgType: CardBgMode;
  cardBgColor: string;
  cardBgColor2: string;
  cardBgColor3?: string;
  cardBgAngle: number;
  cardBgCss?: string;
  cardBgGrain?: boolean;
  cardBgOpacity: number;
  cardPadding: number;
  cardRadius: number;
  cardShadow: number;
  // Logo (preset id only — uploaded image stays in memory only)
  logoPresetId: string | null;
  logoSize: number;
  logoMargin: number;
  logoRadius: number;
  hideBackgroundDots: boolean;
  // Frame
  frameStyle: FrameStyle;
  frameText: string;
  frameTextSize: number;
  frameColor: string;
  frameTextColor: string;
  // Visual stage preference
  ambientGlow: boolean;
}

export interface QRHistoryItem {
  id: string;
  createdAt: string;
  label: string;
  contentType: QRContentType;
  encodedPreview: string;
  config: QRConfig;
}

export interface StudioBackground {
  id: string;
  name: string;
  category: "minimal" | "gradient" | "dark" | "warm" | "cool" | "texture";
  type: "solid" | "linear" | "radial" | "transparent";
  color1: string;
  color2?: string;
  color3?: string;
  angle?: number;
  cssValue: string;
  grain?: boolean;
  isDarkSurface: boolean;
  recommendedFg: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface QRTemplateItem {
  id: string;
  name: string;
  description: string;
  category: "business" | "cafe" | "wifi" | "telegram" | "social" | "minimal";
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  config: Partial<QRConfig>;
}

export interface ColorPalette {
  id: string;
  name: string;
  fgType: ColorMode;
  fgColor: string;
  fgColor2: string;
  fgAngle: number;
  cornerSquareColor: string;
  cornerDotColor: string;
  bgColor: string;
  bgColor2?: string;
  bgType: "solid" | "linear";
  bgAngle?: number;
}

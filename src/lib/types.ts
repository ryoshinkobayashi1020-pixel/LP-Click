export type DestinationType = "line" | "affiliate" | "other";

export const DESTINATION_TYPE_LABELS: Record<DestinationType, string> = {
  line: "公式LINE",
  affiliate: "アフィリエイト",
  other: "その他アプリ",
};

export type ProductCategory = "recruitment" | "lead_gen" | "install";

export const PRODUCT_CATEGORY_LABELS: Record<ProductCategory, string> = {
  recruitment: "求人",
  lead_gen: "集客",
  install: "インストール",
};

export type AdPlatform = "tiktok" | "instagram" | "facebook" | "google" | "other";

export const AD_PLATFORM_LABELS: Record<AdPlatform, string> = {
  tiktok: "TikTok広告",
  instagram: "インスタ広告",
  facebook: "フェイスブック広告",
  google: "Google広告",
  other: "その他",
};

export type Product = {
  id: string;
  name: string;
  memo: string;
  category: ProductCategory;
  createdAt: string; // ISO
  updatedAt: string; // ISO
};

export type ProductInput = {
  name: string;
  memo: string;
  category: ProductCategory;
};

export type LP = {
  id: string;
  productId: string;
  name: string;
  memo: string;
  lpUrl: string;
  destinationType: DestinationType;
  destinationUrl: string;
  adPlatform: AdPlatform;
  adPlatformOther: string;
  published: boolean;
  createdAt: string; // ISO
  updatedAt: string; // ISO
};

export type AccessLog = {
  id: string;
  lpId: string;
  timestamp: string; // ISO
};

export type ClickLog = {
  id: string;
  lpId: string;
  timestamp: string; // ISO
};

export type LPInput = {
  productId: string;
  name: string;
  memo: string;
  lpUrl: string;
  destinationType: DestinationType;
  destinationUrl: string;
  adPlatform: AdPlatform;
  adPlatformOther: string;
  published: boolean;
  sourceUrls: RouteUrlInput[];
  waypoints: WaypointInput[];
  destinationUrls: RouteUrlInput[];
};

export type RouteUrlInput = {
  label: string;
  url: string;
};

export type SourceUrl = RouteUrlInput & {
  id: string;
  lpId: string;
  position: number;
  createdAt: string;
  updatedAt: string;
};

export type DestinationUrl = RouteUrlInput & {
  id: string;
  lpId: string;
  position: number;
  createdAt: string;
  updatedAt: string;
};

export type Waypoint = {
  id: string;
  lpId: string;
  position: number;
  label: string;
  url: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
};

export type WaypointInput = {
  label: string;
  url: string;
};

export type WaypointLog = {
  id: string;
  waypointId: string;
  timestamp: string; // ISO
};

export type SourceUrlLog = {
  id: string;
  sourceUrlId: string;
  timestamp: string;
};

export type DestinationUrlLog = {
  id: string;
  destinationUrlId: string;
  timestamp: string;
};

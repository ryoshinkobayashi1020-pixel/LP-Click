export type DestinationType = "line" | "affiliate" | "other";

export const DESTINATION_TYPE_LABELS: Record<DestinationType, string> = {
  line: "公式LINE",
  affiliate: "アフィリエイト",
  other: "その他アプリ",
};

export type Product = {
  id: string;
  name: string;
  memo: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
};

export type ProductInput = {
  name: string;
  memo: string;
};

export type LP = {
  id: string;
  productId: string;
  name: string;
  memo: string;
  lpUrl: string;
  destinationType: DestinationType;
  destinationUrl: string;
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
  published: boolean;
};

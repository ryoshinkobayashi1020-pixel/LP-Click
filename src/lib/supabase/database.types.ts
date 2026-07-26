export type DestinationType = "line" | "affiliate" | "other";

export type Database = {
  public: {
    Tables: {
      companies: {
        Row: {
          id: string;
          name: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["companies"]["Insert"]>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          company_id: string;
          created_at: string;
        };
        Insert: {
          id: string;
          company_id: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "profiles_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          memo: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id?: string;
          name: string;
          memo?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["products"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "products_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      lps: {
        Row: {
          id: string;
          product_id: string;
          name: string;
          memo: string;
          lp_url: string;
          destination_type: DestinationType;
          destination_url: string;
          published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          name: string;
          memo?: string;
          lp_url: string;
          destination_type?: DestinationType;
          destination_url: string;
          published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["lps"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "lps_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      access_logs: {
        Row: { id: string; lp_id: string; occurred_at: string };
        Insert: { id?: string; lp_id: string; occurred_at?: string };
        Update: Partial<Database["public"]["Tables"]["access_logs"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "access_logs_lp_id_fkey";
            columns: ["lp_id"];
            isOneToOne: false;
            referencedRelation: "lps";
            referencedColumns: ["id"];
          },
        ];
      };
      click_logs: {
        Row: { id: string; lp_id: string; occurred_at: string };
        Insert: { id?: string; lp_id: string; occurred_at?: string };
        Update: Partial<Database["public"]["Tables"]["click_logs"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "click_logs_lp_id_fkey";
            columns: ["lp_id"];
            isOneToOne: false;
            referencedRelation: "lps";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
};

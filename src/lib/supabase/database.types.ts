
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "cafeterias": {
                  Row: {
                    "accepts_card": boolean,"created_at": string,"customer_langs": (string)[],"default_staff_lang": string,"delivery_minutes_max": number,"delivery_minutes_min": number,"id": string,"is_open": boolean,"logo_url": string | null,"name": string,"phone": string | null,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepts_card"?: boolean,"created_at"?: string,"customer_langs"?: (string)[],"default_staff_lang"?: string,"delivery_minutes_max"?: number,"delivery_minutes_min"?: number,"id"?: string,"is_open"?: boolean,"logo_url"?: string | null,"name": string,"phone"?: string | null,"slug": string
                  }
                  Update: {
                    "accepts_card"?: boolean,"created_at"?: string,"customer_langs"?: (string)[],"default_staff_lang"?: string,"delivery_minutes_max"?: number,"delivery_minutes_min"?: number,"id"?: string,"is_open"?: boolean,"logo_url"?: string | null,"name"?: string,"phone"?: string | null,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"customers": {
                  Row: {
                    "area": string | null,"building_flat": string | null,"cafeteria_id": string,"created_at": string,"id": string,"lat": number | null,"lng": number | null,"name": string | null,"phone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area"?: string | null,"building_flat"?: string | null,"cafeteria_id": string,"created_at"?: string,"id"?: string,"lat"?: number | null,"lng"?: number | null,"name"?: string | null,"phone": string,"updated_at"?: string
                  }
                  Update: {
                    "area"?: string | null,"building_flat"?: string | null,"cafeteria_id"?: string,"created_at"?: string,"id"?: string,"lat"?: number | null,"lng"?: number | null,"name"?: string | null,"phone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_cafeteria_id_fkey"
      columns: ["cafeteria_id"]
isOneToOne: false
      referencedRelation: "cafeterias"
      referencedColumns: ["id"]
    }
                  ]
                },"day_closings": {
                  Row: {
                    "cafeteria_id": string,"closed_at": string,"order_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cafeteria_id": string,"closed_at"?: string,"order_date": string
                  }
                  Update: {
                    "cafeteria_id"?: string,"closed_at"?: string,"order_date"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "day_closings_cafeteria_id_fkey"
      columns: ["cafeteria_id"]
isOneToOne: false
      referencedRelation: "cafeterias"
      referencedColumns: ["id"]
    }
                  ]
                },"menu_items": {
                  Row: {
                    "cafeteria_id": string,"category": NonNullable<Json>,"created_at": string,"id": string,"is_available": boolean,"name": NonNullable<Json>,"photo_url": string | null,"price_aed": number,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "cafeteria_id": string,"category": NonNullable<Json>,"created_at"?: string,"id"?: string,"is_available"?: boolean,"name": NonNullable<Json>,"photo_url"?: string | null,"price_aed": number,"sort_order"?: number
                  }
                  Update: {
                    "cafeteria_id"?: string,"category"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"is_available"?: boolean,"name"?: NonNullable<Json>,"photo_url"?: string | null,"price_aed"?: number,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "menu_items_cafeteria_id_fkey"
      columns: ["cafeteria_id"]
isOneToOne: false
      referencedRelation: "cafeterias"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "id": number,"menu_item_id": string | null,"name": NonNullable<Json>,"order_id": string,"qty": number,"unit_price_aed": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"menu_item_id"?: string | null,"name": NonNullable<Json>,"order_id": string,"qty": number,"unit_price_aed": number
                  }
                  Update: {
                    "id"?: never,"menu_item_id"?: string | null,"name"?: NonNullable<Json>,"order_id"?: string,"qty"?: number,"unit_price_aed"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_menu_item_id_fkey"
      columns: ["menu_item_id"]
isOneToOne: false
      referencedRelation: "menu_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "accepted_at": string | null,"area": string | null,"building_flat": string,"cafeteria_id": string,"cancelled_at": string | null,"created_at": string,"customer_id": string | null,"customer_name": string | null,"customer_phone": string,"delivered_at": string | null,"id": string,"lat": number | null,"lng": number | null,"order_date": string,"out_for_delivery_at": string | null,"payment": string,"rejected_at": string | null,"short_number": number,"source": Database["public"]['Enums']["order_source"],"status": Database["public"]['Enums']["order_status"],"token": string,"total_aed": number
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"area"?: string | null,"building_flat": string,"cafeteria_id": string,"cancelled_at"?: string | null,"created_at"?: string,"customer_id"?: string | null,"customer_name"?: string | null,"customer_phone": string,"delivered_at"?: string | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"order_date": string,"out_for_delivery_at"?: string | null,"payment"?: string,"rejected_at"?: string | null,"short_number": number,"source": Database["public"]['Enums']["order_source"],"status"?: Database["public"]['Enums']["order_status"],"token"?: string,"total_aed": number
                  }
                  Update: {
                    "accepted_at"?: string | null,"area"?: string | null,"building_flat"?: string,"cafeteria_id"?: string,"cancelled_at"?: string | null,"created_at"?: string,"customer_id"?: string | null,"customer_name"?: string | null,"customer_phone"?: string,"delivered_at"?: string | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"order_date"?: string,"out_for_delivery_at"?: string | null,"payment"?: string,"rejected_at"?: string | null,"short_number"?: number,"source"?: Database["public"]['Enums']["order_source"],"status"?: Database["public"]['Enums']["order_status"],"token"?: string,"total_aed"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_cafeteria_id_fkey"
      columns: ["cafeteria_id"]
isOneToOne: false
      referencedRelation: "cafeterias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"staff_users": {
                  Row: {
                    "cafeteria_id": string,"created_at": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cafeteria_id": string,"created_at"?: string,"role"?: string,"user_id": string
                  }
                  Update: {
                    "cafeteria_id"?: string,"created_at"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_users_cafeteria_id_fkey"
      columns: ["cafeteria_id"]
isOneToOne: false
      referencedRelation: "cafeterias"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "close_day":
{ Args: { "p_date": string }; Returns: undefined
                           },
"create_own_cafeteria":
{ Args: { "p_accepts_card": boolean,"p_name": string,"p_phone": string,"p_slug": string,"p_staff_lang": string }; Returns: string
                           },
"create_phone_order":
{ Args: { "p_area"?: string,"p_building_flat": string,"p_items": Json,"p_name"?: string,"p_payment"?: string,"p_phone": string }; Returns: Json
                           },
"daily_order_counts":
{ Args: { "p_cafeteria_id": string,"p_days"?: number }; Returns: {
              "link": number,"order_date": string,"phone": number,"rejected": number
            }[]
                           },
"day_records":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "cancelled": number,"card_aed": number,"cash_aed": number,"closed_at": string,"delivered": number,"late_orders": number,"link": number,"open": number,"order_date": string,"phone": number,"rejected": number
            }[]
                           },
"get_order_by_token":
{ Args: { "p_token": string }; Returns: Json
                           },
"lookup_customer":
{ Args: { "p_phone": string }; Returns: Json
                           },
"place_order":
{ Args: { "p_area"?: string,"p_building_flat": string,"p_items": Json,"p_lat"?: number,"p_lng"?: number,"p_name": string,"p_payment"?: string,"p_phone": string,"p_slug": string }; Returns: Json
                           }
          }
          Enums: {
            "order_source": "link"|"phone","order_status": "new"|"accepted"|"rejected"|"out_for_delivery"|"delivered"|"cancelled"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "order_source": ["link", "phone"],"order_status": ["new", "accepted", "rejected", "out_for_delivery", "delivered", "cancelled"]
          }
        }
} as const

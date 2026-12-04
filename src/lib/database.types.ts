
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "blocks": {
                  Row: {
                    "blocked_id": string,"blocker_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_id": string,"blocker_id"?: string,"created_at"?: string
                  }
                  Update: {
                    "blocked_id"?: string,"blocker_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blocks_blocked_id_fkey"
      columns: ["blocked_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blocks_blocker_id_fkey"
      columns: ["blocker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"book_tags": {
                  Row: {
                    "book_id": string,"source": string,"tag_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "book_id": string,"source": string,"tag_id": number
                  }
                  Update: {
                    "book_id"?: string,"source"?: string,"tag_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "book_tags_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "book_tags_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id"]
    }
                  ]
                },"books": {
                  Row: {
                    "authors": (string)[],"cover_edition_key": string | null,"cover_id": number | null,"created_at": string,"description": string | null,"first_published_year": number | null,"id": string,"ol_work_id": string | null,"search_vector": unknown,"source_fetched_at": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "authors"?: (string)[],"cover_edition_key"?: string | null,"cover_id"?: number | null,"created_at"?: string,"description"?: string | null,"first_published_year"?: number | null,"id"?: string,"ol_work_id"?: string | null,"search_vector"?: unknown,"source_fetched_at"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "authors"?: (string)[],"cover_edition_key"?: string | null,"cover_id"?: number | null,"created_at"?: string,"description"?: string | null,"first_published_year"?: number | null,"id"?: string,"ol_work_id"?: string | null,"search_vector"?: unknown,"source_fetched_at"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"comments": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"id": string,"post_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body": string,"created_at"?: string,"id"?: string,"post_id": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"post_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    }
                  ]
                },"follows": {
                  Row: {
                    "created_at": string,"followee_id": string,"follower_id": string,"responded_at": string | null,"status": Database["public"]['Enums']["follow_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"followee_id": string,"follower_id"?: string,"responded_at"?: string | null,"status"?: Database["public"]['Enums']["follow_status"]
                  }
                  Update: {
                    "created_at"?: string,"followee_id"?: string,"follower_id"?: string,"responded_at"?: string | null,"status"?: Database["public"]['Enums']["follow_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "follows_followee_id_fkey"
      columns: ["followee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "follows_follower_id_fkey"
      columns: ["follower_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"post_likes": {
                  Row: {
                    "created_at": string,"post_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"post_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"post_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_likes_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"posts": {
                  Row: {
                    "author_id": string,"body": string | null,"book_id": string,"comment_count": number,"created_at": string,"id": string,"like_count": number,"post_type": Database["public"]['Enums']["post_type"],"progress_percent": number | null,"rating": number | null,"update_type": Database["public"]['Enums']["reading_update_type"] | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"body"?: string | null,"book_id": string,"comment_count"?: number,"created_at"?: string,"id"?: string,"like_count"?: number,"post_type": Database["public"]['Enums']["post_type"],"progress_percent"?: number | null,"rating"?: number | null,"update_type"?: Database["public"]['Enums']["reading_update_type"] | null,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string | null,"book_id"?: string,"comment_count"?: number,"created_at"?: string,"id"?: string,"like_count"?: number,"post_type"?: Database["public"]['Enums']["post_type"],"progress_percent"?: number | null,"rating"?: number | null,"update_type"?: Database["public"]['Enums']["reading_update_type"] | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "age_confirmed_at": string,"avatar_path": string | null,"bio": string | null,"created_at": string,"display_name": string,"id": string,"onboarding_completed_at": string | null,"updated_at": string,"username": string,"visibility": Database["public"]['Enums']["profile_visibility"]
                  }
                  ComputedFields: never
                  Insert: {
                    "age_confirmed_at": string,"avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"display_name": string,"id": string,"onboarding_completed_at"?: string | null,"updated_at"?: string,"username": string,"visibility"?: Database["public"]['Enums']["profile_visibility"]
                  }
                  Update: {
                    "age_confirmed_at"?: string,"avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"display_name"?: string,"id"?: string,"onboarding_completed_at"?: string | null,"updated_at"?: string,"username"?: string,"visibility"?: Database["public"]['Enums']["profile_visibility"]
                  }
                  Relationships: [
                    
                  ]
                },"quiz_answers": {
                  Row: {
                    "answered_at": string,"option_id": number,"question_id": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answered_at"?: string,"option_id": number,"question_id": number,"user_id": string
                  }
                  Update: {
                    "answered_at"?: string,"option_id"?: number,"question_id"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "quiz_answers_option_id_question_id_fkey"
      columns: ["option_id","question_id"]
isOneToOne: false
      referencedRelation: "quiz_options"
      referencedColumns: ["id","question_id"]
    },{
      foreignKeyName: "quiz_answers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"quiz_option_tags": {
                  Row: {
                    "option_id": number,"tag_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "option_id": number,"tag_id": number
                  }
                  Update: {
                    "option_id"?: number,"tag_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "quiz_option_tags_option_id_fkey"
      columns: ["option_id"]
isOneToOne: false
      referencedRelation: "quiz_options"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quiz_option_tags_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id"]
    }
                  ]
                },"quiz_options": {
                  Row: {
                    "id": number,"image_url": string | null,"label": string,"position": number,"question_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"image_url"?: string | null,"label": string,"position"?: number,"question_id": number
                  }
                  Update: {
                    "id"?: never,"image_url"?: string | null,"label"?: string,"position"?: number,"question_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "quiz_options_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "quiz_questions"
      referencedColumns: ["id"]
    }
                  ]
                },"quiz_questions": {
                  Row: {
                    "answer_type": Database["public"]['Enums']["answer_type"],"category": Database["public"]['Enums']["quiz_category"],"group_no": number,"id": number,"is_active": boolean,"max_selections": number | null,"min_selections": number,"position": number,"prompt": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer_type": Database["public"]['Enums']["answer_type"],"category": Database["public"]['Enums']["quiz_category"],"group_no"?: number,"id"?: never,"is_active"?: boolean,"max_selections"?: number | null,"min_selections"?: number,"position"?: number,"prompt": string
                  }
                  Update: {
                    "answer_type"?: Database["public"]['Enums']["answer_type"],"category"?: Database["public"]['Enums']["quiz_category"],"group_no"?: number,"id"?: never,"is_active"?: boolean,"max_selections"?: number | null,"min_selections"?: number,"position"?: number,"prompt"?: string
                  }
                  Relationships: [
                    
                  ]
                },"recommendations": {
                  Row: {
                    "book_id": string,"generated_at": string,"matched_tag_ids": (number)[],"score": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "book_id": string,"generated_at"?: string,"matched_tag_ids"?: (number)[],"score": number,"user_id": string
                  }
                  Update: {
                    "book_id"?: string,"generated_at"?: string,"matched_tag_ids"?: (number)[],"score"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recommendations_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recommendations_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"shelf_entries": {
                  Row: {
                    "added_at": string,"book_id": string,"status": Database["public"]['Enums']["shelf_status"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at"?: string,"book_id": string,"status": Database["public"]['Enums']["shelf_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "added_at"?: string,"book_id"?: string,"status"?: Database["public"]['Enums']["shelf_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shelf_entries_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shelf_entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"tags": {
                  Row: {
                    "id": number,"is_active": boolean,"name": string,"slug": string,"tag_type": Database["public"]['Enums']["tag_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"is_active"?: boolean,"name": string,"slug": string,"tag_type": Database["public"]['Enums']["tag_type"]
                  }
                  Update: {
                    "id"?: never,"is_active"?: boolean,"name"?: string,"slug"?: string,"tag_type"?: Database["public"]['Enums']["tag_type"]
                  }
                  Relationships: [
                    
                  ]
                },"user_preferences": {
                  Row: {
                    "is_manual": boolean,"quiz_weight": number,"tag_id": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "is_manual"?: boolean,"quiz_weight"?: number,"tag_id": number,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "is_manual"?: boolean,"quiz_weight"?: number,"tag_id"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_preferences_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_preferences_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "book_rating_stats":
{ Args: { "p_book_ids": (string)[] }; Returns: {
              "book_id": string,"rating_average": number,"rating_count": number
            }[]
                           },
"get_blocked_users":
{ Args: Record<PropertyKey, never>; Returns: {
              "avatar_path": string,"blocked_at": string,"blocked_user_id": string,"display_name": string,"username": string
            }[]
                           },
"get_comments":
{ Args: { "p_after_created_at"?: string,"p_after_id"?: string,"p_limit"?: number,"p_post_id": string }; Returns: {
              "author_avatar_path": string,"author_display_name": string,"author_username": string,"body": string,"can_delete": boolean,"comment_id": string,"created_at": string,"is_own": boolean,"updated_at": string
            }[]
                           },
"get_feed":
{ Args: { "p_before_created_at"?: string,"p_before_id"?: string,"p_limit"?: number }; Returns: {
              "author_avatar_path": string,"author_display_name": string,"author_username": string,"body": string,"book_authors": (string)[],"book_id": string,"book_title": string,"comment_count": number,"created_at": string,"like_count": number,"liked_by_me": boolean,"post_id": string,"post_type": Database["public"]['Enums']["post_type"],"progress_percent": number,"rating": number,"update_type": Database["public"]['Enums']["reading_update_type"],"updated_at": string
            }[]
                           },
"get_follow_list":
{ Args: { "p_after_username"?: string,"p_limit"?: number,"p_list_kind": string,"p_username": string }; Returns: {
              "avatar_path": string,"display_name": string,"username": string
            }[]
                           },
"get_profile_card":
{ Args: { "p_username": string }; Returns: {
              "avatar_path": string,"display_name": string,"follower_count": number,"following_count": number,"is_private": boolean,"is_self": boolean,"user_id": string,"username": string,"viewer_follow_status": Database["public"]['Enums']["follow_status"]
            }[]
                           },
"is_username_available":
{ Args: { "p_username": string }; Returns: boolean
                           },
"refresh_recommendations":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"submit_quiz":
{ Args: { "p_option_ids": (number)[] }; Returns: undefined
                           },
"suggest_readers":
{ Args: { "p_limit"?: number }; Returns: {
              "avatar_path": string,"display_name": string,"shared_count": number,"shared_tags": (string)[],"username": string
            }[]
                           }
          }
          Enums: {
            "answer_type": "single_choice"|"multi_choice","follow_status": "pending"|"accepted","post_type": "review"|"reading_update","profile_visibility": "public"|"private","quiz_category": "direct"|"fun","reading_update_type": "started"|"progress"|"finished","shelf_status": "want_to_read"|"currently_reading"|"read","tag_type": "genre"|"theme"|"reading_style"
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
  "public": {
          Enums: {
            "answer_type": ["single_choice", "multi_choice"],"follow_status": ["pending", "accepted"],"post_type": ["review", "reading_update"],"profile_visibility": ["public", "private"],"quiz_category": ["direct", "fun"],"reading_update_type": ["started", "progress", "finished"],"shelf_status": ["want_to_read", "currently_reading", "read"],"tag_type": ["genre", "theme", "reading_style"]
          }
        }
} as const

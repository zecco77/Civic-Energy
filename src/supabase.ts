import { createClient } from '@supabase/supabase-js';

const supabaseUrl = "https://kxxfaocwbjjgatijrvqj.supabase.co";
const supabaseAnonKey = "sb_publishable_bctXqXYVJ_djRYNZFdTlHQ_zm6BdxtI";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

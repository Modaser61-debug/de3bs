import { createClient } from '@supabase/supabase-js';

// Modern publishable key — safe in frontend code; all writes are strictly gated by Postgres RLS.
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://cnqvzlrrvaravfqmcbwr.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_KFxvjrRNZeCRg6w4RQTnag_buTbcnip';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export const MEDIA_BUCKET = 'de3bs-media';

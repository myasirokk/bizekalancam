import { createClient } from '@supabase/supabase-js';
export const db = () => createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
  global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) },
});

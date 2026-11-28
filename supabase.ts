import { createClient } from '@supabase/supabase-js';

// Supabase layihəsinin ünvanı və açıq (anon) açarı.
// Anon açar saytda görünə bilər; təhlükəsizliyi bazadakı qaydalar (RLS) təmin edir.
export const SUPABASE_URL = 'https://memxocilmetsxzmzjdbc.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_KK6z4xT0WO4vVyaQM-sR3Q_lGyoi8Yo';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

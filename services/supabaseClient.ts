
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../constants';
import { Database } from '../types';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('Supabase URL and Key must be provided in constants.ts');
}

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY);
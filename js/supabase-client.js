// ===== SUPABASE CLIENT INITIALIZATION =====

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://ztciieafcfqfuvlorxcm.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_Y0gMZKXakOWADT4JCYxG1w_mbumVa56'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Helper function to handle Supabase errors
export const handleSupabaseError = (error) => {
    console.error('Supabase Error:', error.message)
    return error.message
}

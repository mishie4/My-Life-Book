import { createClient } from '@supabase/supabase-js'

// ✅ Replace these with your actual Supabase project details
const supabaseUrl = 'https://nbtycidzguqrggzppfwj.supabase.com'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5idHljaWR6Z3VxcmdnenBwZndqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwNjY3NTUsImV4cCI6MjA3NzY0Mjc1NX0.0daks89p3YKwqRNaPaWoZ3FOVzhHgMoZR5K9rbwlx18'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

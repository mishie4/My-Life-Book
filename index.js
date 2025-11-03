import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
dotenv.config()

// Connect to Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
)

async function testConnection() {
  // Try to fetch from a table named 'test_table'
  const { data, error } = await supabase.from('test_table').select('*')
  if (error) {
    console.error('Error:', error.message)
  } else {
    console.log('Data:', data)
  }
}

testConnection()
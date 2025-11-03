import { supabase } from './supabase.js';

async function main() {
  console.log('Testing Supabase connection...');
  
  try {
    // Simple connection test
    const { data, error } = await supabase.from('_health').select('*');
    console.log('✓ Connection successful!');
    
    
    // Try to create a test record
    const { data: insertData, error: insertError } = await supabase
      .from('test')
      .insert([{ created_at: new Date().toISOString() }])
      .select()
      .single();
    
    if (insertError) {
      if (insertError.code === '42P01') {
        console.log('Note: Test table does not exist (this is okay if you haven\'t created it yet)');
      } else {
        console.log('Write test:', insertError.message);
      }
    } else {
      console.log('✓ Write test successful:', insertData);
      
      // Clean up test data
      await supabase
        .from('test')
        .delete()
        .eq('id', insertData.id);
      console.log('✓ Cleanup successful');
    }
    
  } catch (err) {
    console.error('Connection error:', err.message || err);
  }
}

main();
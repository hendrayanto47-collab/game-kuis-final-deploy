import { createClient } from '@supabase/supabase-js';

// --- GANTI DENGAN KUNCI ANDA YANG ASLI ---
// Project URL Anda (misal: 'https://xyz123.supabase.co')
const supabaseUrl = 'URL_ANDA_DARI_SUPABASE'; 
// Kunci 'anon' 'public' Anda (misal: 'eyJhbGciOiJIUzI1NiI...')
const supabaseKey = 'KUNCI_ANON_ANDA_DARI_SUPABASE'; 
// --- BATAS ---

// Kode ini membuat klien Supabase dan mengekspornya
export const supabase = createClient(supabaseUrl, supabaseKey);
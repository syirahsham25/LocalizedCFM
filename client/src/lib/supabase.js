import { createClient } from '@supabase/supabase-js'

// Read what an email link put in the address BEFORE Supabase clears it
const hash = new URLSearchParams(window.location.hash.slice(1))
export const linkError = hash.get('error_description')
if (hash.get('type') === 'recovery') sessionStorage.setItem('recovery', '1')
export const isRecovery = () => sessionStorage.getItem('recovery') === '1'
export const endRecovery = () => sessionStorage.removeItem('recovery')

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)
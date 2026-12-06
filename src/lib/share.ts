import { supabase } from './supabase';

/** Holt den öffentlichen Link eines Programms und kopiert ihn in die Zwischenablage. */
export async function shareProgram(id: string, name: string): Promise<'copied' | 'error'> {
  const { data, error } = await supabase.rpc('program_share_token', { p_program: id });
  if (error || !data) { window.alert('Link konnte nicht erstellt werden.'); return 'error'; }
  const link = `${window.location.origin}/w/${data}`;
  try {
    await navigator.clipboard.writeText(link);
  } catch {
    window.prompt('Link kopieren:', link);
  }
  return 'copied';
}

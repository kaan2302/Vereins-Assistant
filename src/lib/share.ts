import { supabase } from './supabase';

/** Holt den öffentlichen Link eines Programms und teilt ihn (Handy) oder kopiert ihn (Computer). */
export async function shareProgram(id: string, name: string): Promise<'shared' | 'copied' | 'error'> {
  const { data, error } = await supabase.rpc('program_share_token', { p_program: id });
  if (error || !data) { window.alert('Link konnte nicht erstellt werden.'); return 'error'; }
  const link = `${window.location.origin}/w/${data}`;
  try {
    if (navigator.share) { await navigator.share({ title: name, text: `${name}:`, url: link }); return 'shared'; }
    await navigator.clipboard.writeText(link);
    return 'copied';
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') return 'error';
    window.prompt('Link kopieren:', link);
    return 'copied';
  }
}

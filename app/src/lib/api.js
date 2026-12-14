// Datalaget: alle kall mot Supabase går gjennom denne filen.
// I demo-modus brukes en egen modul med eksempeldata i minnet i stedet.
import { DEMO, SUPABASE_URL, SUPABASE_ANON_KEY, STORAGE_BUCKET, SIGNED_URL_SECONDS, TUS_CHUNK_SIZE, RESUMABLE_THRESHOLD } from './config.js';

let apiPromise = null;
export function getApi() {
  if (!apiPromise) apiPromise = DEMO ? import('./mock.js').then((m) => m.createMockApi()) : createSupabaseApi();
  return apiPromise;
}

async function createSupabaseApi() {
  const { createClient } = await import('@supabase/supabase-js');
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const check = ({ data, error }) => { if (error) throw error; return data; };

  return {
    demo: false,

    async getSession() {
      const { data } = await sb.auth.getSession();
      return data.session?.user || null;
    },
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((event, session) => cb(event, session?.user || null));
      return () => data.subscription.unsubscribe();
    },
    async signIn(email, password) {
      check(await sb.auth.signInWithPassword({ email, password }));
    },
    async signUp(email, password, displayName) {
      const data = check(await sb.auth.signUp({ email, password, options: { data: { display_name: displayName } } }));
      return { needsConfirm: !!(data.user && !data.session) };
    },
    async sendMagicLink(email) {
      check(await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } }));
    },
    async resetPassword(email) {
      check(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }));
    },
    async signOut() { await sb.auth.signOut(); },

    async getMembership(userId) {
      const rows = check(await sb.from('family_members').select('*, families(*)').eq('user_id', userId).limit(1));
      if (!rows?.length) return null;
      return { member: rows[0], family: rows[0].families };
    },
    async createFamily(user, displayName, familyName) {
      const family = check(await sb.from('families').insert({ name: familyName, created_by: user.id }).select().single());
      const member = check(await sb.from('family_members').insert({ family_id: family.id, user_id: user.id, display_name: displayName, role: 'admin' }).select().single());
      return { family, member };
    },
    async joinFamily(user, displayName, code) {
      const { data: family, error } = await sb.from('families').select('*').eq('invite_code', code).maybeSingle();
      if (error || !family) throw new Error('Fant ingen familie med denne koden. Sjekk at koden er skrevet riktig.');
      const member = check(await sb.from('family_members').insert({ family_id: family.id, user_id: user.id, display_name: displayName, role: 'member' }).select().single());
      return { family, member };
    },

    async listEntries(familyId) {
      return check(await sb.from('entries').select('*').eq('family_id', familyId).order('entry_date', { ascending: false })) || [];
    },
    async listRecipes(familyId) {
      return check(await sb.from('recipes').select('*').eq('family_id', familyId).order('created_at', { ascending: false })) || [];
    },
    async signUrls(paths) {
      const out = new Map();
      if (!paths.length) return out;
      // I bolker på 100, så én stor forespørsel ikke stopper alt
      for (let i = 0; i < paths.length; i += 100) {
        const { data } = await sb.storage.from(STORAGE_BUCKET).createSignedUrls(paths.slice(i, i + 100), SIGNED_URL_SECONDS);
        for (const it of data || []) if (it.signedUrl) out.set(it.path, it.signedUrl);
      }
      return out;
    },

    async insertEntry(row) { check(await sb.from('entries').insert(row)); },
    async updateEntry(id, patch) { check(await sb.from('entries').update(patch).eq('id', id)); },
    async deleteEntry(id) { check(await sb.from('entries').delete().eq('id', id)); },

    async uploadFile(path, file, contentType, onProgress) {
      if (file.size > RESUMABLE_THRESHOLD) {
        const tus = await import('tus-js-client');
        const { data } = await sb.auth.getSession();
        if (!data.session) throw new Error('logget ut');
        const projectRef = new URL(SUPABASE_URL).hostname.split('.')[0];
        await new Promise((resolve, reject) => {
          const up = new tus.Upload(file, {
            endpoint: `https://${projectRef}.storage.supabase.co/storage/v1/upload/resumable`,
            retryDelays: [0, 3000, 5000, 10000, 20000],
            headers: { authorization: `Bearer ${data.session.access_token}`, 'x-upsert': 'false' },
            uploadDataDuringCreation: true,
            removeFingerprintOnSuccess: true,
            metadata: { bucketName: STORAGE_BUCKET, objectName: path, contentType, cacheControl: '3600' },
            chunkSize: TUS_CHUNK_SIZE,
            onError: reject,
            onProgress: (sent) => onProgress?.(sent),
            onSuccess: () => resolve()
          });
          up.findPreviousUploads().then((prev) => { if (prev.length) up.resumeFromPreviousUpload(prev[0]); up.start(); });
        });
      } else {
        check(await sb.storage.from(STORAGE_BUCKET).upload(path, file, { contentType }));
        onProgress?.(file.size);
      }
    },
    async removeFiles(paths) {
      if (paths.length) await sb.storage.from(STORAGE_BUCKET).remove(paths);
    },

    async insertRecipe(row) { check(await sb.from('recipes').insert(row)); },
    async updateRecipe(id, patch) { check(await sb.from('recipes').update(patch).eq('id', id)); },
    async deleteRecipe(id) { check(await sb.from('recipes').delete().eq('id', id)); },
    async scanRecipe(imageBase64) {
      const { data, error } = await sb.functions.invoke('scan-recipe', { body: { imageBase64, mimeType: 'image/jpeg' } });
      if (error) throw new Error(error.message || 'Kunne ikke kontakte oppskriftsskanneren.');
      if (data?.error) throw new Error(data.error);
      return data?.recipe || {};
    },

    subscribe(familyId, { onEntries, onRecipes }) {
      const ch = sb.channel('family-changes-' + familyId)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'entries', filter: 'family_id=eq.' + familyId }, () => onEntries())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'recipes', filter: 'family_id=eq.' + familyId }, () => onRecipes())
        .subscribe();
      return () => sb.removeChannel(ch);
    }
  };
}

// Eksempeldata for demo-modus og testing. Ingenting her når den ekte databasen.
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const uid = () => Math.random().toString(36).slice(2, 10);

const palette = [['#e9b384', '#a64f2f'], ['#a8c9a0', '#3f6b4a'], ['#c7b6e3', '#6e5591'], ['#f2d57e', '#b07d1a'], ['#9cc3d5', '#2f6680'], ['#e7a9b0', '#9b3d4b']];
function placeholder(i, label) {
  const [a, b] = palette[i % palette.length];
  const w = i % 3 === 0 ? 1200 : 900, h = i % 3 === 0 ? 900 : 1200;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><circle cx="${w * 0.7}" cy="${h * 0.3}" r="${Math.min(w, h) * 0.12}" fill="#fff" fill-opacity="0.5"/><path d="M0 ${h * 0.75} Q ${w * 0.3} ${h * 0.55} ${w * 0.6} ${h * 0.72} T ${w} ${h * 0.68} V ${h} H 0 Z" fill="#000" fill-opacity="0.18"/><text x="50%" y="88%" font-family="sans-serif" font-size="${Math.round(w / 18)}" fill="#fff" text-anchor="middle">${label}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

const texts = [
  'Liv sa «mamma, se!» og pekte på månen for første gang. Hun ble stående lenge ved vinduet og vinket til den.',
  'Første tur i barnevogna for Lara i snøen. Hun sov hele veien rundt Follebu kirke.',
  'Bakte boller sammen. Liv hadde mer mel i håret enn i bollene, men de ble kjempegode.',
  'Lara smilte for første gang mens Erik sang «Bæ bæ lille lam». Hele familien jublet.',
  'Middag hos mormor. Liv fikk være med og dekke på bordet og var veldig stolt.',
  'Regnværsdag. Vi bygde hytte av puter i stua og leste Petit Ours Brun tre ganger på rad.',
  'Liv har begynt å si «takk» helt av seg selv. Vi prøver å ikke se for overrasket ut.',
  'Tur til Lillehammer. Liv var mest opptatt av alle hundene vi møtte i gågata.',
  'Lara klarte å holde hodet oppe lenge på magen i dag. Sterk jente!',
  'Plukket blåbær i skogen bak huset. Liv spiste nok flere enn hun plukket.',
  'Første dag i barnehagen etter ferien. Liv løp rett inn uten å se seg tilbake.',
  'Lang frokost på søndag med vafler og jordbærsyltetøy.'
];
const tags = ['Felles', 'Liv', 'Lara'];
const authors = ['Erik', 'Mia'];
const places = [{ lat: 61.2205, lon: 10.2689, name: 'Follebu, Norge' }, { lat: 61.1153, lon: 10.4662, name: 'Lillehammer, Norge' }, null, null];

function seed() {
  const entries = [];
  const now = Date.now();
  for (let i = 0; i < 26; i++) {
    const d = new Date(now - i * 4.3 * 86400000 - (i % 5) * 3600000);
    const nMedia = i % 4 === 0 ? 3 : i % 3 === 0 ? 1 : i % 5 === 1 ? 2 : 0;
    const media = Array.from({ length: nMedia }, (_, k) => ({ path: `demo/${i}_${k}.jpg`, type: 'image/jpeg', name: `bilde_${k}.jpg` }));
    entries.push({
      id: uid(), family_id: 'demo-family', user_id: i % 2 ? 'u2' : 'u1',
      author_name: authors[i % 2], tag: tags[i % 3], text: texts[i % texts.length] + (i === 2 ? '\n\nVi satte dem i fryseren etterpå, så nå har vi boller til hele uka. Liv vil at vi skal bake igjen på lørdag, og da skal mormor være med.' : ''),
      media, location: places[i % 4], entry_date: d.toISOString(),
      edit_history: i === 1 ? [{ editedAt: new Date(now - 86400000).toISOString(), editedBy: 'Mia', previousText: 'Første tur i barnevogna for Lara.' }] : []
    });
  }
  const recipes = [
    { id: uid(), title: 'Mormors kanelsnurrer', category: 'Bakst', prep_time: '1 t 30 min', servings: '24 stk', source: 'Mormors kokebok', ingredients: ['500 g hvetemel', '50 g gjær', '5 dl melk', '100 g smør', '1 dl sukker', '1 ts kardemomme (5 ml)', 'Fyll: 100 g smør, 1 dl sukker, 2 ss kanel (30 ml)'], steps: ['Smelt smøret og lunk melken.', 'Rør gjæren ut i melkeblandingen.', 'Bland inn mel, sukker og kardemomme, og elt deigen godt i 10 min.', 'La deigen heve i 45 min.', 'Kjevle ut, smør på fyllet og rull sammen.', 'Skjær i skiver, la etterheve 20 min.', 'Stek midt i ovnen på 220 grader i 10–12 min.'], notes: 'Pensle med egg før steking for blank overflate.', is_favorite: true, author_name: 'Mia', created_at: new Date(now - 9 * 86400000).toISOString(), image_path: null },
    { id: uid(), title: 'Fiskesuppe for hele familien', category: 'Middag', prep_time: '40 min', servings: '4 porsjoner', source: 'NRK Mat', ingredients: ['400 g torsk', '200 g laks', '2 gulrøtter', '1 purre', '1 l fiskekraft', '2 dl matfløte', '1 ss smør (15 ml)'], steps: ['Kutt alle grønnsakene først.', 'Fres purre og gulrot i smør.', 'Tilsett kraft og la det småkoke i 10 min.', 'Ha i fløte og fisk i terninger, og la trekke i 5 min.'], notes: null, is_favorite: false, author_name: 'Erik', created_at: new Date(now - 20 * 86400000).toISOString(), image_path: null },
    { id: uid(), title: 'Havregrøt med eple', category: 'Frokost & Lunsj', prep_time: '10 min', servings: '2 porsjoner', source: null, ingredients: ['2 dl havregryn', '4 dl melk', '1 eple', '1 ts kanel (5 ml)'], steps: ['Kok opp melk og havregryn under omrøring.', 'Riv eplet og rør det inn sammen med kanel.'], notes: 'Liv liker den med litt rosiner.', is_favorite: true, author_name: 'Erik', created_at: new Date(now - 30 * 86400000).toISOString(), image_path: null }
  ];
  const persons = [
    { id: 'p-erik', family_id: 'demo-family', name: 'Erik', relation: 'meg', birth_date: null, birth_precision: 'month', color: 'felles', portion: 1, user_id: 'u1', sort_order: 1, archived: false },
    { id: 'p-mia', family_id: 'demo-family', name: 'Mia', relation: 'partner', birth_date: null, birth_precision: 'month', color: 'blue', portion: 1, user_id: 'u2', sort_order: 2, archived: false },
    { id: 'p-liv', family_id: 'demo-family', name: 'Liv', relation: 'barn', birth_date: '2024-03-01', birth_precision: 'month', color: 'liv', portion: 0.5, user_id: null, sort_order: 10, archived: false },
    { id: 'p-lara', family_id: 'demo-family', name: 'Lara', relation: 'barn', birth_date: '2026-01-01', birth_precision: 'month', color: 'lara', portion: 0.3, user_id: null, sort_order: 11, archived: false }
  ];
  entries.forEach((e, i) => { e.person_ids = e.tag === 'Liv' ? ['p-liv'] : e.tag === 'Lara' ? ['p-lara'] : i === 3 ? ['p-liv', 'p-lara'] : []; });
  return { entries, recipes, persons };
}

export function createMockApi() {
  const db = seed();
  let user = { id: 'u1', email: 'erik@eksempel.no', user_metadata: { display_name: 'Erik' } };
  const family = { id: 'demo-family', name: 'Familien Duhamel', invite_code: 'DEMO42' };
  const member = { id: 'm1', family_id: family.id, user_id: 'u1', display_name: 'Erik', role: 'admin' };
  const members = [member, { id: 'm2', family_id: family.id, user_id: 'u2', display_name: 'Mia', role: 'member', joined_at: '2025-05-02T10:00:00Z' }];
  let invitations = [];
  const files = new Map();
  let authCb = null;
  const listeners = new Set();
  const notify = (kind) => listeners.forEach((l) => (kind === 'e' ? l.onEntries() : l.onRecipes()));

  return {
    demo: true,
    async getSession() { await wait(150); return user; },
    onAuthChange(cb) { authCb = cb; return () => (authCb = null); },
    async signIn() { await wait(); user = { id: 'u1', email: 'erik@eksempel.no' }; authCb?.('SIGNED_IN', user); },
    async signUp() { await wait(); return { needsConfirm: true }; },
    async sendMagicLink() { await wait(); },
    async resetPassword() { await wait(); },
    async signOut() { user = null; authCb?.('SIGNED_OUT', null); },
    async getMembership() { await wait(100); return { member, family }; },
    async createFamily() { return { member, family }; },
    async joinFamily() { return { member, family }; },
    async listEntries() { await wait(500); return db.entries.map((e) => ({ ...e, media: e.media.map((m) => ({ ...m })) })).sort((a, b) => b.entry_date.localeCompare(a.entry_date)); },
    // ?demo&gammeldb etterligner databasen før migreringen
    async listPersons() { await wait(150); return new URLSearchParams(location.search).has('gammeldb') ? null : db.persons.map((p) => ({ ...p })); },
    async insertPerson(row) { await wait(); const p = { ...row, id: uid(), archived: false, sort_order: row.sort_order ?? 20 }; db.persons.push(p); listeners.forEach((l) => l.onPersons?.()); return p; },
    async updatePerson(id, patch) { await wait(); Object.assign(db.persons.find((p) => p.id === id) || {}, patch); listeners.forEach((l) => l.onPersons?.()); },
    async listMembers() { await wait(100); return members.map((m) => ({ ...m })); },
    async updateMember(id, patch) { await wait(); Object.assign(members.find((m) => m.id === id) || {}, patch); },
    async removeMember(id) { await wait(); const i = members.findIndex((m) => m.id === id); if (i >= 0) members.splice(i, 1); },
    async listInvitations() { return invitations.map((i) => ({ ...i })); },
    async createInvitation(_f, personId) { await wait(); const inv = { id: uid(), person_id: personId, role: 'member', token: uid() + uid() + uid(), expires_at: new Date(Date.now() + 14 * 864e5).toISOString(), created_at: new Date().toISOString() }; invitations.unshift(inv); return inv; },
    async deleteInvitation(id) { invitations = invitations.filter((i) => i.id !== id); },
    async acceptInvitation() { await wait(); return { member, family }; },
    async newInviteCode() { await wait(); family.invite_code = uid().slice(0, 8).toUpperCase(); return family.invite_code; },
    async listRecipes() { await wait(300); return db.recipes.map((r) => ({ ...r })); },
    async signUrls(paths) {
      const out = new Map();
      paths.forEach((p) => {
        if (files.has(p)) out.set(p, files.get(p));
        else { const n = parseInt(p.replace(/\D/g, ''), 10) || 0; out.set(p, placeholder(n, '')); }
      });
      return out;
    },
    async insertEntry(row) { await wait(); db.entries.push({ ...row, id: uid() }); notify('e'); },
    async updateEntry(id, patch) { await wait(); Object.assign(db.entries.find((e) => e.id === id) || {}, patch); notify('e'); },
    async deleteEntry(id) { await wait(); db.entries = db.entries.filter((e) => e.id !== id); notify('e'); },
    async uploadFile(path, file, _t, onProgress) {
      for (let i = 1; i <= 4; i++) { await wait(150); onProgress?.((file.size * i) / 4); }
      files.set(path, URL.createObjectURL(file));
    },
    async removeFiles() {},
    async insertRecipe(row) { await wait(); db.recipes.unshift({ ...row, id: uid(), created_at: new Date().toISOString() }); notify('r'); },
    async updateRecipe(id, patch) { await wait(150); Object.assign(db.recipes.find((r) => r.id === id) || {}, patch); notify('r'); },
    async deleteRecipe(id) { await wait(); db.recipes = db.recipes.filter((r) => r.id !== id); notify('r'); },
    async scanRecipe() {
      await wait(1200);
      return { title: 'Pannekaker', category: 'Middag', prep_time: '30 min', servings: '4 porsjoner', source: 'Skannet', ingredients: ['3 dl hvetemel', '6 dl melk', '3 egg', '1/2 ts salt (2,5 ml)'], steps: ['Visp mel og halvparten av melken klumpfritt.', 'Visp inn resten av melken, egg og salt.', 'La røren svelle i 30 min, og stek tynne pannekaker.'] };
    },
    subscribe(_f, l) { listeners.add(l); return () => listeners.delete(l); }
  };
}

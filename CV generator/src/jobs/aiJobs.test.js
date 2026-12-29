/** @jest-environment node */
import vm from 'vm';
import { fetchAdWithAI, tailorWithAI, searchJobsWithAI } from './aiJobs';

const cv = {
  personal: { firstName: 'Eva', lastName: 'Malá', title: 'Účetní', email: 'eva@example.com', phone: '777123', address: 'Brno', photo: 'data:x', summary: 'Praxe 5 let.' },
  experience: [], education: [], skills: [{ id: 1, name: 'Excel', level: 90 }], courses: [],
};

// Jest 27 do testů nepouští síťové objekty z Node, SDK je ale potřebuje
['Headers', 'Request', 'Response', 'ReadableStream', 'AbortController', 'FormData', 'Blob', 'File', 'TextEncoder', 'TextDecoder'].forEach((name) => { global[name] = vm.runInThisContext(name); });

// Skutečné SDK, jen síť je nahrazená připravenými odpověďmi
let sent;
const reply = (...responses) => {
  sent = [];
  global.fetch = jest.fn(async (url, init) => {
    sent.push(JSON.parse(init.body));
    const r = responses.shift();
    return new Response(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: 'end_turn', usage: {}, ...r }), { status: r.status || 200, headers: { 'content-type': 'application/json' } });
  });
};
const json = (value) => ({ content: [{ type: 'text', text: JSON.stringify(value) }] });
const originalFetch = global.fetch;
afterEach(() => { global.fetch = originalFetch; });

test('načtení inzerátu vrátí text stránky, chyba nástroje vrátí null', async () => {
  const block = (content) => ({ content: [{ type: 'web_fetch_tool_result', tool_use_id: 't', content }] });
  reply(block({ type: 'web_fetch_result', url: 'https://a.cz', content: { type: 'document', title: 'Účetní', source: { type: 'text', media_type: 'text/plain', data: 'Hledáme' } } }));
  await expect(fetchAdWithAI({ apiKey: 'k', url: 'https://a.cz' })).resolves.toEqual({ title: 'Účetní', company: '', text: 'Hledáme' });
  reply(block({ type: 'web_fetch_tool_result_error', error_code: 'url_not_accessible' }));
  await expect(fetchAdWithAI({ apiKey: 'k', url: 'https://a.cz' })).resolves.toBeNull();
});

test('přizpůsobení neposílá osobní údaje a po úpravě nikdy není hůř', async () => {
  reply(json({ requirements: [{ name: 'Excel', importance: 'must', before: 'full', after: 'missing' }], title: 'Účetní', summary: 'x', experience: [], skillOrder: [0], addSkills: [] }));
  const plan = await tailorWithAI({ apiKey: 'k', data: cv, adText: 'Excel nutný' });
  expect(plan.requirements[0].after).toBe('full');
  expect(sent[0].tools).toBeUndefined();
  expect(sent[0].output_config.format.type).toBe('json_schema');
  expect(JSON.stringify(sent)).not.toMatch(/Eva|Malá|example\.com|777123|data:x/);
});

test('odmítnutí a neplatný klíč dají srozumitelnou hlášku', async () => {
  reply({ content: [], stop_reason: 'refusal' });
  await expect(tailorWithAI({ apiKey: 'k', data: cv, adText: 'x' })).rejects.toThrow('odmítl');
  reply({ status: 401, type: 'error', error: { type: 'authentication_error', message: 'invalid' } });
  await expect(tailorWithAI({ apiKey: 'k', data: cv, adText: 'x' })).rejects.toThrow('API klíč je neplatný');
});

test('hledání pokračuje po pauze, životopis do něj nejde a odkazy jsou jen z výsledků', async () => {
  const hit = (url, title) => ({ type: 'web_search_result', url, title, encrypted_content: 'e', page_age: null });
  reply(
    { content: [{ type: 'web_search_tool_result', tool_use_id: 't', content: [hit('https://a.cz/1', 'A'), hit('javascript:alert(1)', 'zlý')] }], stop_reason: 'pause_turn' },
    { content: [{ type: 'web_search_tool_result', tool_use_id: 'u', content: [hit('https://a.cz/1', 'A'), hit('https://b.cz/2', 'B')] }, { type: 'text', text: 'poznámky' }] },
    json({ jobs: [1, 1, 9].map((source) => ({ source, title: 'B', company: '', location: '', note: '', requirements: [] })) }),
  );
  const jobs = await searchJobsWithAI({ apiKey: 'k', data: cv, keywords: 'účetní', area: 'Brno' });
  expect(jobs.map((j) => j.url)).toEqual(['https://b.cz/2']);
  expect(sent).toHaveLength(3);
  expect(sent[1].messages).toHaveLength(2);
  expect(JSON.stringify(sent.slice(0, 2))).not.toMatch(/Praxe 5 let|Excel/);
  expect(sent[2].messages[0].content).not.toContain('javascript:');
});

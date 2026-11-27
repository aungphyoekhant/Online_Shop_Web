import assert from 'node:assert/strict';
import { build } from 'esbuild';

const memory = new Map();
globalThis.localStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, value),
};
const result = await build({ entryPoints: ['src/data/mock-store.ts'], tsconfig: 'tsconfig.app.json', bundle: true, write: false, format: 'esm', platform: 'node', define: { 'import.meta.env.BASE_URL': '"/"' } });
const store = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);
memory.set('stuffsus.demo.addresses', '[]');
const input = { label: 'Work', recipientName: 'Test Customer', phone: '+95 9123456789', addressLine1: '10 Example Road', city: 'Yangon' };
const first = store.addAddress({ ...input, addressLine2: 'Apartment 2' });
assert.equal(first.isDefault, true);
const second = store.addAddress({ ...input, label: 'Home', isDefault: true });
assert.equal(store.getAddresses().filter((item) => item.isDefault).length, 1);
assert.equal(store.getAddresses().find((item) => item.isDefault).id, second.id);
store.updateAddress(first.id, { ...input, city: 'Mandalay', isDefault: true });
assert.equal(store.getAddresses().find((item) => item.isDefault).city, 'Mandalay');
assert.equal(store.getAddresses().find((item) => item.id === first.id).addressLine2, 'Apartment 2');
store.removeAddress(first.id);
assert.equal(store.getAddresses()[0].id, second.id);
assert.equal(store.getAddresses()[0].isDefault, true);
const before = memory.get('stuffsus.demo.addresses');
assert.throws(() => store.addAddress({ ...input, phone: 'bad' }));
assert.throws(() => store.updateAddress('missing', input), /not found/);
assert.equal(memory.get('stuffsus.demo.addresses'), before);
store.updateProfile({ displayName: '  Test Customer  ', email: 'test@example.com' });
assert.equal(store.getCurrentUser().displayName, 'Test Customer');
assert.equal(store.getCurrentUser().id, 'demo-user');
assert.throws(() => store.updateProfile({ displayName: 'X', email: 'invalid' }));
assert.equal(store.getCurrentUser().email, 'test@example.com');
assert.equal(JSON.parse(memory.get('stuffsus.demo.profile')).displayName, 'Test Customer');
store.removeAddress(second.id);
assert.deepEqual(store.getAddresses(), []);
localStorage.setItem = () => { throw new Error('Storage unavailable'); };
assert.throws(() => store.updateProfile({ displayName: 'Another Customer', email: 'other@example.com' }), /Storage unavailable/);
console.log('Account checks passed: profile persistence, validation, address CRUD, single default, default reassignment, and storage errors.');

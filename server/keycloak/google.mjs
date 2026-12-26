// Used by google.sh.
import { admin, fields, google, helper, keep } from './setup.mjs';
const { GOOGLE_ID: clientId, GOOGLE_SECRET: clientSecret, SIGN_IN_URL: url = 'http://localhost:8080', KC_BOOTSTRAP_ADMIN_USERNAME: username, KC_BOOTSTRAP_ADMIN_PASSWORD: password, OWNER_EMAIL: email, OWNER_NAME: name, SIGN_IN_SECRET: secret } = process.env;
const stop = why => { console.error(why); process.exit(1); };
if (!clientId || !clientSecret) stop('Put GOOGLE_ID and GOOGLE_SECRET in local/google.env first.'); if (!username || !password) stop('The admin name and password are missing.');
try {
  const call = await admin({ url, realm: 'chess', username, password }); await fields(call);
  const had = await google(call, { alias: 'google', providerId: 'google', displayName: 'Google', enabled: true, trustEmail: true, storeToken: false, linkOnly: false, firstBrokerLoginFlowAlias: 'first broker login', config: { clientId, clientSecret, defaultScope: 'openid email profile', syncMode: 'FORCE', useJwksUrl: 'true' } }); console.log(had ? 'Google sign-in is updated.' : 'Google sign-in is on.');
  if (secret) await helper(call, secret); if (email && name) console.log(await keep(call, { email, username: name }) === 'yours' ? `@${name} is the owner's.` : `@${name} is held until the owner signs in. Run this again after that.`);
} catch (e) { stop(e.message); }

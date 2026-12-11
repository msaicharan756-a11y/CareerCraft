const { createClient } = require("@supabase/supabase-js");

const url = process.env.SUPABASE_URL;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;

if (!url || !publishableKey) {
  throw new Error("Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY before starting the API.");
}

const authClient = createClient(url, publishableKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

function createUserClient(token) {
  return createClient(url, publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    },
    global: {
      headers: { Authorization: `Bearer ${token}` }
    }
  });
}

module.exports = { authClient, createUserClient };

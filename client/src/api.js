import { createClient } from "@supabase/supabase-js";

const API = import.meta.env.VITE_API_URL || "/api";
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = supabaseUrl && supabasePublishableKey
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null;

function getSupabase() {
  if (!supabase) {
    throw new Error("Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in client/.env.");
  }
  return supabase;
}

export function normalizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.user_metadata?.name || user.email?.split("@")[0] || "",
    email: user.email || ""
  };
}

export async function signIn(credentials) {
  const { data, error } = await getSupabase().auth.signInWithPassword({
    email: credentials.email.trim().toLowerCase(),
    password: credentials.password
  });
  if (error) throw new Error(error.message);
  return { user: normalizeUser(data.user) };
}

export async function signUp(credentials) {
  const { data, error } = await getSupabase().auth.signUp({
    email: credentials.email.trim().toLowerCase(),
    password: credentials.password,
    options: {
      data: { name: credentials.name.trim() },
      emailRedirectTo: window.location.origin
    }
  });
  if (error) throw new Error(error.message);
  return {
    user: normalizeUser(data.user),
    requiresEmailConfirmation: !data.session
  };
}

export async function signOut() {
  const { error } = await getSupabase().auth.signOut();
  if (error) throw new Error(error.message);
}

export async function request(path, options = {}) {
  const client = getSupabase();
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw new Error(sessionError.message);
  const token = sessionData.session?.access_token;
  if (!token) throw new Error("Your session has expired. Please sign in again.");

  let response;
  try {
    response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
      }
    });
  } catch {
    throw new Error("Cannot reach CareerCraft API. Check that the backend is running and VITE_API_URL is correct.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status}).`);
  return data;
}

# Champzz Global branded auth emails

Supabase dashboard (project champzz) → Authentication:

1. **Emails → SMTP Settings** → enable custom SMTP
   - Sender email: `hello@zebraish.com` (any address on a domain verified in Resend)
   - **Sender name: `Champzz Global`** (this replaces "Supabase Auth" in inboxes)
   - Host `smtp.resend.com` · Port `465` · Username `resend` · Password: a Resend API key (sending access)
2. **Emails → Templates** (paste the whole file into the body box)
   - Confirm signup → subject `Confirm your Champzz account` → `confirm-signup.html`
   - Reset password → subject `Reset your Champzz password` → `reset-password.html`
   - Notifications → Password changed (turn it on) → subject `Your Champzz password was changed` → `password-changed.html`
3. **URL Configuration** → Site URL `https://champzz.vercel.app` (your domain later), add `https://champzz.vercel.app/**` to Redirect URLs.

Links use `token_hash` so they work on any device, not just the browser that signed up.
Custom SMTP also lifts Supabase's built-in limit of a few emails per hour.

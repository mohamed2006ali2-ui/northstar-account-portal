# Northstar Account Portal

A static GitHub Pages front end with Supabase Auth, a private admin dashboard, and server-side login-attempt logging.

## Included
- `index.html`: sign-in and sign-up
- `dashboard.html`: authenticated member page
- `admin.html`: administrator-only dashboard
- `supabase/schema.sql`: database tables, trigger, and Row Level Security
- `supabase/functions/login/index.ts`: server-side password sign-in and attempt logging

## 1. Create a Supabase project
1. Create a project at https://supabase.com/
2. Open **Project Settings -> API**.
3. Copy the **Project URL** and **anon/public key**.
4. Put those two values in `assets/config.js`.
5. Do not put the `service_role` key in any browser file or GitHub repository.

## 2. Set up the database
1. Open Supabase **SQL Editor**.
2. Run all of `supabase/schema.sql`.

## 3. Deploy the login Edge Function
Install the Supabase CLI and sign in, then from this project folder run:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
supabase functions deploy login
```

Get the service-role key from Supabase Project Settings -> API. Use it only as an Edge Function secret. Never commit it or paste it into `assets/config.js`.

## 4. Create your first admin
1. Sign up through the website using your own email.
2. In Supabase SQL Editor, run:

```sql
select id, email from auth.users where email = 'YOUR_EMAIL';
```

3. Copy the UUID returned, then run:

```sql
insert into public.user_roles (user_id, role)
values ('PASTE-YOUR-UUID-HERE', 'admin')
on conflict (user_id) do update set role = 'admin';
```

4. Sign in again and open `admin.html`.

Admin status is stored in the database, not in a URL or browser variable. RLS protects the admin data.

## 5. Publish on GitHub Pages
1. Create a GitHub repository.
2. Upload the project files and folders (not the ZIP alone).
3. In **Settings -> Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
4. Wait for deployment and open the published URL.

## Important notes
- GitHub Pages is static hosting; Supabase provides authentication and database services.
- Failed sign-in attempts are logged by the Edge Function. Successful sign-ins are also logged there.
- Passwords are never written to `login_attempts`.
- Supabase email confirmation may need to be enabled/configured in Authentication settings.
- For a public production site, configure an appropriate Supabase Auth rate limit, CAPTCHA/bot protection, and your allowed redirect URLs.
- The admin dashboard shows the latest 100 login attempts and latest 100 profiles.
- This starter does not collect IP addresses or device fingerprints.


## Existing Supabase project compatibility
This archive has been aligned with the database schema created in the setup conversation: `profiles.role` is the admin source of truth and `login_attempts.failure_reason` stores failure details. Run `supabase/migration_existing_database.sql` in the Supabase SQL Editor before deploying. The login Edge Function is configured with `verify_jwt = false` because users must be able to sign in before they have a session. Deploy the function with the Supabase CLI and set its server-side secrets (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) in the function environment. Never put the service-role key in this project or GitHub.

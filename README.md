# NAS Command Center — Deployment Guide (Supabase + GitHub + Vercel)

## Step 1: Set Up Supabase (Free Tier — ~2 minutes)
1. Go to https://supabase.com/dashboard and create a new project (e.g. `nas-command-center`).
2. In the left menu, open **SQL Editor → New Query**, paste the entire contents of `supabase/schema.sql`, and click **Run**.
3. Create your private login account:
   - Go to **Authentication → Users → Add User → Create new user**.
   - Enter your email (e.g. `info@newagesolution.co.za`) and a strong password, check **Auto Confirm User**, and click **Create user**.
   - *(Recommended)* Go to **Authentication → Sign In / Providers → Email** and turn **OFF** "Allow new users to sign up" so only you can log in.
4. Grab your API keys:
   - Go to **Project Settings → API** (or **Data API**).
   - Copy your **Project URL** (`https://xxxxx.supabase.co`) and your **`anon` public key**.

## Step 2: Push to Your Personal GitHub (~1 minute)
1. Create a new **Private** repository on GitHub (e.g. `nas-command-center`) — do NOT initialize with a README.
2. In PowerShell inside this folder (`nas-dashboard`), run:
   ```powershell
   git remote add origin https://github.com/YOUR_USERNAME/nas-command-center.git
   git branch -M main
   git push -u origin main
   ```

## Step 3: Deploy on Vercel (~1 minute)
1. Go to https://vercel.com/new and import your `nas-command-center` GitHub repo.
2. Under **Environment Variables**, add:
   - `SUPABASE_URL` = your Supabase Project URL
   - `SUPABASE_ANON_KEY` = your Supabase `anon` public key
3. Leave Framework Preset as **Other** and click **Deploy**.
4. Open your live Vercel URL, sign in with your Supabase email & password, and upload your 4 NAS PDFs + sales decks into the **Document Center**!

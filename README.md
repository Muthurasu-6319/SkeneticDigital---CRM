# Advanced CRM Dashboard - Setup Instructions

This document provides the necessary steps to set up the Supabase backend for the Advanced CRM Dashboard application.

## 1. Supabase Project Setup

If you haven't already, create a new project on [Supabase](https://supabase.com/).

Navigate to your project's dashboard. You will need your Project URL and `anon` key to configure the frontend application in `supabaseClient.ts`.

## 2. Run the Database Setup SQL

The application requires three tables: `profiles`, `tasks`, and `messages`. The `supabase_setup.sql` file included in this project contains all the necessary SQL commands to create these tables, enable Row Level Security (RLS), and set up a trigger to automatically create a profile for new users.

1.  Navigate to the **SQL Editor** in your Supabase project dashboard.
2.  Click on **New query**.
3.  Open the `supabase_setup.sql` file from the project, and copy its entire content.
4.  Paste the content into the SQL Editor.
5.  Click **Run**.

This script will fully prepare your database schema and enable realtime functionality for the Tasks and Team Chat pages.

## 3. Deploy the Edge Function for User Creation

For security reasons, creating new users with full permissions is handled by a Supabase Edge Function, which can run with admin privileges on the server side.

1.  **Install the Supabase CLI** if you haven't already. Follow the instructions [here](https://supabase.com/docs/guides/cli/getting-started).

2.  **Link your local project to your Supabase project:**
    ```bash
    supabase login
    supabase link --project-ref <your-project-id>
    ```

3.  **Create the Edge Function:**
    Create a new Edge Function named `create-user`.
    ```bash
    supabase functions new create-user
    ```
    This will create a new folder `supabase/functions/create-user/`.

4.  **Replace the content:**
    Copy the code from the provided `create_user_edge_function.ts` file and use it to replace the content of `supabase/functions/create-user/index.ts`.

5.  **Set Environment Variables for the Function:**
    The function needs access to your project's URL and `service_role` key to act as an admin. Set these as secrets for your function. **DO NOT** hardcode them in your function code.
    ```bash
    supabase secrets set SUPABASE_URL=<your-project-url>
    supabase secrets set SUPABASE_SERVICE_ROLE_KEY=<your-project-service-role-key>
    ```
    You can find these keys in your Supabase project's **Settings > API** page.

6.  **Deploy the function:**
    ```bash
    supabase functions deploy
    ```
    Or deploy a specific function:
    ```bash
    supabase functions deploy create-user
    ```

## 4. Run the Application

Once the database and the edge function are set up, you can run the frontend application. It should now be able to fetch data and create new users correctly.
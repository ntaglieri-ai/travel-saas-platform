\getenv auth_pass AUTH_PASS
\getenv rest_pass REST_PASS
create role anon nologin;
create role authenticated nologin;
create role authenticator noinherit login password :'rest_pass';
grant authenticated, anon to authenticator;
create role auth_local login password :'auth_pass';
create schema auth authorization auth_local;
alter role auth_local set search_path to auth;
create extension if not exists pgcrypto;
create function auth.uid() returns uuid language sql stable as $$
 select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid
$$;
grant usage on schema auth to authenticated;

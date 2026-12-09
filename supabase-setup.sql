BEGIN;

-- Script SQL à exécuter dans Supabase -> SQL Editor
-- Crée les tables du module Carte Fidélité

CREATE TABLE IF NOT EXISTS loyalty_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  stamps_required INTEGER NOT NULL DEFAULT 10,
  birthday_message TEXT NOT NULL DEFAULT 'Joyeux anniversaire {prenom} ! Toute notre équipe vous souhaite une merveilleuse journée. Passez nous voir pour célébrer !',
  auto_approve BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO loyalty_settings (id, stamps_required, birthday_message, auto_approve)
VALUES (
  'default',
  10,
  'Joyeux anniversaire {prenom} ! Toute notre équipe vous souhaite une merveilleuse journée. Passez nous voir pour célébrer !',
  true
)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS loyalty_clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  birth_date DATE NOT NULL,
  phone TEXT,
  email TEXT,
  qr_token TEXT NOT NULL UNIQUE,
  stamps_count INTEGER NOT NULL DEFAULT 0,
  gifts_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending')),
  last_birthday_sent_year INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_loyalty_clients_qr_token ON loyalty_clients(qr_token);
CREATE INDEX IF NOT EXISTS idx_loyalty_clients_status ON loyalty_clients(status);
CREATE INDEX IF NOT EXISTS idx_loyalty_clients_birth_date ON loyalty_clients(birth_date);

CREATE TABLE IF NOT EXISTS loyalty_stamps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES loyalty_clients(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'stamp' CHECK (type IN ('stamp', 'gift_redeemed')),
  added_by TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_loyalty_stamps_client_id ON loyalty_stamps(client_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_stamps_created_at ON loyalty_stamps(created_at DESC);

CREATE TABLE IF NOT EXISTS loyalty_push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES loyalty_clients(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  keys_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.loyalty_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE public.loyalty_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_stamps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_admins ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.loyalty_settings, public.loyalty_clients, public.loyalty_stamps,
  public.loyalty_push_subscriptions, public.loyalty_admins FROM anon, authenticated;
GRANT ALL ON public.loyalty_settings, public.loyalty_clients, public.loyalty_stamps,
  public.loyalty_push_subscriptions, public.loyalty_admins TO service_role;

CREATE OR REPLACE FUNCTION public.apply_loyalty_stamp(
  target_id uuid, stamp_action text, staff text, stamp_note text
) RETURNS public.loyalty_clients
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  customer public.loyalty_clients;
  required_stamps integer;
  event_type text;
BEGIN
  SELECT * INTO customer FROM public.loyalty_clients WHERE id = target_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE SQLSTATE 'PT404' USING MESSAGE = 'Client introuvable.';
  END IF;
  IF customer.status <> 'active' THEN
    RAISE SQLSTATE 'PT400' USING MESSAGE = 'La carte doit etre active.';
  END IF;

  CASE stamp_action
    WHEN 'add_stamp' THEN
      customer.stamps_count := customer.stamps_count + 1;
      event_type := 'stamp';
    WHEN 'remove_stamp' THEN
      customer.stamps_count := greatest(0, customer.stamps_count - 1);
    WHEN 'redeem_gift' THEN
      SELECT stamps_required INTO required_stamps FROM public.loyalty_settings WHERE id = 'default' FOR SHARE;
      required_stamps := coalesce(required_stamps, 10);
      IF customer.stamps_count < required_stamps THEN
        RAISE SQLSTATE 'PT400' USING MESSAGE = format('Il faut %s tampons pour valider un cadeau.', required_stamps);
      END IF;
      customer.stamps_count := customer.stamps_count - required_stamps;
      customer.gifts_count := customer.gifts_count + 1;
      event_type := 'gift_redeemed';
    ELSE
      RAISE SQLSTATE 'PT400' USING MESSAGE = 'Action invalide.';
  END CASE;

  UPDATE public.loyalty_clients
  SET stamps_count = customer.stamps_count, gifts_count = customer.gifts_count, updated_at = now()
  WHERE id = target_id RETURNING * INTO customer;

  IF event_type IS NOT NULL THEN
    INSERT INTO public.loyalty_stamps (client_id, type, added_by, note)
    VALUES (target_id, event_type, staff, stamp_note);
  END IF;
  RETURN customer;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.apply_loyalty_stamp(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_loyalty_stamp(uuid, text, text, text) TO service_role;

COMMIT;

-- Run separately after creating the user in Authentication > Users.
-- Replace the example address with the administrative account address.
-- INSERT INTO public.loyalty_admins (user_id)
-- SELECT id FROM auth.users WHERE lower(email) = lower('admin@example.com')
-- ON CONFLICT DO NOTHING;

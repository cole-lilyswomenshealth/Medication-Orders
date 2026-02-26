-- Create trigger to automatically set ordered_by_provider to false for declined transactions
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/tagyiafmmagmzgeyindt/editor

CREATE OR REPLACE FUNCTION set_declined_ordered_by_provider()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'Declined' THEN
    NEW.ordered_by_provider = false;
    NEW.ordered_by_provider_at = NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auto_set_declined_ordered_by_provider
  BEFORE INSERT OR UPDATE ON transactions
  FOR EACH ROW
  EXECUTE FUNCTION set_declined_ordered_by_provider();

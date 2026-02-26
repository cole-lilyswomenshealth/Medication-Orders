-- Create settings table for global configuration
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default commission rate of 10%
INSERT INTO settings (key, value)
VALUES ('commission_rate', '0.10')
ON CONFLICT (key) DO NOTHING;

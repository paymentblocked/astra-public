-- Link click tracking for link products (type url_media)
-- Stores a click event each time a visitor follows a link product's redirect

CREATE TABLE link_clicks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  clicked_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for efficient product click counts
CREATE INDEX idx_link_clicks_product_id ON link_clicks(product_id);

-- RLS policies
ALTER TABLE link_clicks ENABLE ROW LEVEL SECURITY;

-- Anyone can insert clicks (public tracking)
CREATE POLICY "Anyone can insert link clicks"
  ON link_clicks FOR INSERT
  WITH CHECK (true);

-- Owners can view their product clicks
CREATE POLICY "Owners can view link clicks"
  ON link_clicks FOR SELECT
  USING (
    product_id IN (
      SELECT id FROM products WHERE user_id = auth.uid()
    )
  );

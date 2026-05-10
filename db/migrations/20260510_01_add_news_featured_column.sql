-- Add isFeatured column to news table to support featured news section on homepage
ALTER TABLE news
ADD COLUMN is_featured integer DEFAULT 0 NOT NULL;

-- Add index for featured news queries (homepage featured section)
CREATE INDEX news_featured_idx ON news(is_featured, is_published, published_at DESC);

-- Add index for featured + published queries
CREATE INDEX news_featured_published_idx ON news(is_featured, is_published) WHERE is_featured = 1 AND is_published = 1;

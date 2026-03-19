ALTER TABLE currency_display_preferences 
DROP CONSTRAINT IF EXISTS currency_display_preferences_currency_check;

ALTER TABLE currency_display_preferences
ADD CONSTRAINT currency_display_preferences_currency_check 
CHECK (preferred_currency ~ '^[A-Z]{3}$');

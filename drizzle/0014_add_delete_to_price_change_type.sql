-- Add 'delete' value to the price_change_type enum for hard-delete audit trail
ALTER TYPE "price_change_type" ADD VALUE IF NOT EXISTS 'delete';

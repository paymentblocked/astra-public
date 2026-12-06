-- Customers Page Enhancement Migration
-- Adds phone column and authenticated INSERT policy for manual contact creation

-- ============================================================================
-- ADD PHONE COLUMN TO CUSTOMERS TABLE
-- ============================================================================

ALTER TABLE customers ADD COLUMN IF NOT EXISTS phone TEXT;

-- ============================================================================
-- ADD INSERT POLICY FOR AUTHENTICATED USERS
-- ============================================================================

-- Allow authenticated users to insert customers for their own store
-- (Existing policy only allows service_role for webhook-based inserts)
CREATE POLICY "Users can insert own customers"
  ON customers FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- ============================================================================
-- SUMMARY
-- ============================================================================
-- Columns added: phone
-- Policies added: 1 (INSERT for authenticated users)

-- Add approval system to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_approved BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES auth.users(id);

-- Create index for faster approval status queries
CREATE INDEX IF NOT EXISTS idx_profiles_approval_status ON public.profiles(is_approved);

-- Update RLS policies to handle approval status
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Add policy for admins to view all profiles
CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles admin_profile 
      WHERE admin_profile.id = auth.uid() 
      AND admin_profile.department = 'admin'
    )
  );

-- Add policy for admins to update approval status
CREATE POLICY "Admins can update approval status"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles admin_profile 
      WHERE admin_profile.id = auth.uid() 
      AND admin_profile.department = 'admin'
    )
  );

-- Function to approve a user
CREATE OR REPLACE FUNCTION public.approve_user(user_id_to_approve UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if current user is admin
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND department = 'admin'
  ) THEN
    RETURN FALSE;
  END IF;

  -- Update user approval status
  UPDATE public.profiles 
  SET 
    is_approved = TRUE,
    approved_at = NOW(),
    approved_by = auth.uid()
  WHERE id = user_id_to_approve;

  RETURN FOUND;
END;
$$;

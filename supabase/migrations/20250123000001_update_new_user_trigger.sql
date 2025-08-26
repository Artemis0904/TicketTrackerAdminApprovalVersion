-- Update the handle_new_user function to set is_approved to false
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  dept_text text;
  mapped_dept public.app_department;
BEGIN
  dept_text := lower(NEW.raw_user_meta_data ->> 'department');
  mapped_dept := CASE
    WHEN dept_text IN ('regional manager','regional_manager') THEN 'regional_manager'::public.app_department
    WHEN dept_text IN ('store manager','store_manager') THEN 'store_manager'::public.app_department
    WHEN dept_text = 'admin' THEN 'admin'::public.app_department
    ELSE 'engineer'::public.app_department
  END;

  INSERT INTO public.profiles (id, username, email, mobile, department, zone, is_approved)
  VALUES (
    NEW.id,
    coalesce(NEW.raw_user_meta_data ->> 'username', split_part(NEW.email, '@', 1)),
    NEW.email,
    NEW.raw_user_meta_data ->> 'mobile',
    mapped_dept,
    NEW.raw_user_meta_data ->> 'zone',
    FALSE -- All new users start as unapproved
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

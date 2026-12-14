CREATE OR REPLACE FUNCTION public.cleanup_user_storage()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  -- Storage refuses direct deletes from its tables, which made this trigger abort
  -- every account deletion. The delete-account function removes the member's files
  -- through the Storage API before the account is removed.
  RETURN OLD;
END;
$function$;
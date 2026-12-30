-- Start MangaPulse with a clean user base.
-- Deleting auth users cascades to profiles, follows, collections and volumes.
delete from auth.users;

-- Stage: workout session photo (one image attached on finish).
-- Public bucket by user decision: anyone with the URL can view the photo;
-- writing stays owner-only via RLS. A future "private profile" toggle will gate reads.

alter table public.workouts
  add column if not exists photo_path text;

insert into storage.buckets (id, name, public)
values ('workout-photos', 'workout-photos', true)
on conflict (id) do nothing;

-- Owner-only writes to the bucket (public read needs no policy).
create policy "workout_photos_owner_insert"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'workout-photos' and owner = auth.uid());

create policy "workout_photos_owner_update"
  on storage.objects for update to authenticated
  using (bucket_id = 'workout-photos' and owner = auth.uid())
  with check (bucket_id = 'workout-photos' and owner = auth.uid());

create policy "workout_photos_owner_delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'workout-photos' and owner = auth.uid());
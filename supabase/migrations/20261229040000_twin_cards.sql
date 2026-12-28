insert into storage.buckets (id, name, public) values ('twin-cards', 'twin-cards', false) on conflict (id) do nothing;
drop policy if exists "own twin card" on storage.objects;
create policy "own twin card" on storage.objects for all to authenticated
  using (bucket_id = 'twin-cards' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'twin-cards' and (storage.foldername(name))[1] = auth.uid()::text);

create or replace function public.search_published_sets(
  search_text text default '', selected_tags text[] default '{}',
  before_created_at timestamptz default null, before_id uuid default null,
  page_size integer default 37
)
returns table(
  id uuid, title text, description text, publisher_name text,
  publisher_username text, publisher_is_dev boolean, tags text[],
  allow_copying boolean, card_count integer, created_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  -- Keep explicit web-search operators. For ordinary input require every
  -- keyword, in any order, and allow unfinished words as the user types.
  with keywords as (
    select string_agg(quote_literal(word) || ':*', ' & ') as prefixes
    from regexp_split_to_table(lower(search_text), '[^[:alnum:]]+') as word
    where word <> ''
      and search_text !~* '("|(^|[[:space:]])(-|or[[:space:]]))'
  )
  select s.id, s.title, s.description, s.publisher_name, s.publisher_username,
    s.publisher_is_dev, s.tags, s.allow_copying, s.card_count, s.created_at
  from public.published_sets s
  where (coalesce(btrim(search_text), '') = '' or
         s.search_document @@ websearch_to_tsquery('simple', search_text) or
         s.search_document @@ (select to_tsquery('simple', prefixes) from keywords))
    and (coalesce(cardinality(selected_tags), 0) = 0 or s.tags @> selected_tags)
    and (before_created_at is null or (s.created_at, s.id) < (before_created_at, before_id))
  order by s.created_at desc, s.id desc
  limit greatest(1, least(coalesce(page_size, 37), 73));
$$;
revoke all on function public.search_published_sets(text, text[], timestamptz, uuid, integer) from public;
grant execute on function public.search_published_sets(text, text[], timestamptz, uuid, integer)
  to anon, authenticated;

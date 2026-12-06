create table public.books (
    gutenberg_id integer primary key,
    title text not null,
    source_url text not null,
    book_text text not null,
    created_at timestamptz not null default now(),

    constraint valid_gutenberg_id
        check (gutenberg_id > 0),

    constraint nonempty_book_text
        check (length(trim(book_text)) > 0)
);

alter table public.books enable row level security;

revoke all on table public.books
from anon, authenticated;

grant select, insert, update on table public.books
to service_role;

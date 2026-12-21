-- Reprise d'un coup (21/12/2026) : à exécuter une fois dans Supabase › SQL Editor

alter table public.games add column if not exists takeback_offer text check (takeback_offer in ('w','b'));
alter table public.games add column if not exists takebacks int not null default 0;

create or replace function public.play_move(p_id uuid, p_uci text, p_ply int, p_fen text,
                                            p_end text default null, p_result text default null)
returns public.games language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g games; side text; el int; rem int;
begin
  select * into g from games where id = p_id for update;
  if not found then raise exception 'Partie introuvable'; end if;
  if g.status <> 'active' then raise exception 'La partie est terminée'; end if;
  side := case when cardinality(g.moves) % 2 = 0 then 'w' else 'b' end;
  if (side = 'w' and g.white is distinct from me) or (side = 'b' and g.black is distinct from me) then
    raise exception 'Ce n''est pas votre tour';
  end if;
  if p_ply <> cardinality(g.moves) then raise exception 'Position désynchronisée'; end if;
  if p_uci !~ '^[a-h][1-8][a-h][1-8][qrbn]?$' then raise exception 'Coup invalide'; end if;

  if cardinality(g.moves) >= 2 and g.initial_ms > 0 then   -- pas de pendule sans limite de temps
    el := (extract(epoch from (now() - g.last_move_at)) * 1000)::int;
    rem := case when side = 'w' then g.white_ms else g.black_ms end - el;
    if rem <= 0 then
      if side = 'w' then g.white_ms := 0; else g.black_ms := 0; end if;
      return _finish(g, case when _cannot_mate(g.fen, case when side = 'w' then 'b' else 'w' end) then '1/2-1/2'
                             when side = 'w' then '0-1' else '1-0' end, 'timeout');
    end if;
    rem := rem + g.increment_ms;
    if side = 'w' then g.white_ms := rem; else g.black_ms := rem; end if;
  end if;

  update games set moves = array_append(moves, p_uci), fen = p_fen,
         white_ms = g.white_ms, black_ms = g.black_ms, last_move_at = now(),
         draw_offer = case when draw_offer = side then side else null end,
         takeback_offer = null
   where id = g.id returning * into g;

  if p_end in ('checkmate','stalemate','repetition','insufficient','fifty') then
    if p_end = 'checkmate' then
      g := _finish(g, case when side = 'w' then '1-0' else '0-1' end, p_end);
    else
      g := _finish(g, '1/2-1/2', p_end);
    end if;
  end if;
  return g;
end $$;

create or replace function public._finish(g public.games, p_result text, p_term text)
returns public.games language plpgsql security definer set search_path = public as $$
declare
  wd int := 0; bd int := 0;
  ea float; sa float;
  wg int; bg int;
begin
  if g.rated and g.mode = 'online' and g.white is not null and g.black is not null
     and cardinality(g.moves) >= 2 then
    select games into wg from profiles where id = g.white;
    select games into bg from profiles where id = g.black;
    ea := 1.0 / (1 + power(10, (coalesce(g.black_rating,1500) - coalesce(g.white_rating,1500)) / 400.0));
    sa := case p_result when '1-0' then 1 when '0-1' then 0 else 0.5 end;
    wd := round((case when wg < 30 then 40 else 20 end) * (sa - ea));
    bd := round((case when bg < 30 then 40 else 20 end) * ((1 - sa) - (1 - ea)));
    update profiles set rating = rating + wd, games = games + 1,
      wins = wins + (sa = 1)::int, losses = losses + (sa = 0)::int, draws = draws + (sa = 0.5)::int
      where id = g.white;
    update profiles set rating = rating + bd, games = games + 1,
      wins = wins + (sa = 0)::int, losses = losses + (sa = 1)::int, draws = draws + (sa = 0.5)::int
      where id = g.black;
  end if;
  update games set status = 'finished', result = p_result, termination = p_term, ended_at = now(),
    white_diff = wd, black_diff = bd, draw_offer = null, takeback_offer = null,
    white_ms = g.white_ms, black_ms = g.black_ms
  where id = g.id returning * into g;
  return g;
end $$;

create or replace function public.offer_takeback(p_id uuid)
returns public.games language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g games; mine text;
begin
  select * into g from games where id = p_id for update;
  if not found or g.status <> 'active' then raise exception 'Action impossible'; end if;
  mine := case when g.white = me then 'w' when g.black = me then 'b' end;
  if mine is null then raise exception 'Action impossible'; end if;
  if cardinality(g.moves) < (case when mine = 'w' then 1 else 2 end) then raise exception 'Aucun coup à reprendre'; end if;
  update games set takeback_offer = mine where id = g.id returning * into g;
  return g;
end $$;

create or replace function public.answer_takeback(p_id uuid, p_accept boolean, p_ply int default null, p_fen text default null)
returns public.games language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g games; mine text; n int; tomove text;
begin
  select * into g from games where id = p_id for update;
  if not found or g.status <> 'active' then raise exception 'Action impossible'; end if;
  mine := case when g.white = me then 'w' when g.black = me then 'b' end;
  if mine is null or g.takeback_offer is null or g.takeback_offer = mine then raise exception 'Aucune demande en attente'; end if;
  if not p_accept then
    update games set takeback_offer = null where id = g.id returning * into g;
    return g;
  end if;
  tomove := case when cardinality(g.moves) % 2 = 0 then 'w' else 'b' end;
  n := case when tomove = g.takeback_offer then 2 else 1 end;
  if p_ply is distinct from cardinality(g.moves) - n or p_fen is null then raise exception 'Position désynchronisée'; end if;
  update games set moves = moves[1:cardinality(moves) - n], fen = p_fen, last_move_at = now(),
         takeback_offer = null, draw_offer = null, takebacks = takebacks + 1
   where id = g.id returning * into g;
  return g;
end $$;

create or replace function public.claim_timeout(p_id uuid)
returns public.games language plpgsql security definer set search_path = public as $$
declare g games; side text; el int;
begin
  select * into g from games where id = p_id for update;
  if not found or g.status <> 'active' then return g; end if;
  if g.initial_ms = 0 then return g; end if;   -- sans limite de temps : ni chute, ni annulation automatique
  side := case when cardinality(g.moves) % 2 = 0 then 'w' else 'b' end;
  el := (extract(epoch from (now() - g.last_move_at)) * 1000)::int;
  if cardinality(g.moves) < 2 then
    if el > 30000 and g.takebacks = 0 then   -- pas d'annulation automatique après une reprise
      update games set status = 'aborted', termination = 'aborted', ended_at = now()
       where id = g.id returning * into g;
    end if;
    return g;
  end if;
  if (case when side = 'w' then g.white_ms else g.black_ms end) - el <= 0 then
    if side = 'w' then g.white_ms := 0; else g.black_ms := 0; end if;
    return _finish(g, case when _cannot_mate(g.fen, case when side = 'w' then 'b' else 'w' end) then '1/2-1/2'
                           when side = 'w' then '0-1' else '1-0' end, 'timeout');
  end if;
  return g;
end $$;

revoke execute on function public._finish(public.games, text, text) from public, anon, authenticated;

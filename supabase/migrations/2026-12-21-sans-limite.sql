-- Parties sans limite de temps (21/12/2026) : à exécuter une fois dans Supabase › SQL Editor

create or replace function public.create_game(p_initial int, p_increment int, p_color text default 'random',
                                              p_open boolean default false, p_rated boolean default true)
returns public.games language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g games; c text;
begin
  if me is null then raise exception 'Connexion requise'; end if;
  -- 0 + 0 = partie sans limite de temps
  if not (p_initial = 0 and p_increment = 0)
     and (p_initial < 15000 or p_initial > 10800000 or p_increment < 0 or p_increment > 180000) then
    raise exception 'Cadence invalide';
  end if;
  c := case when p_color in ('w','b') then p_color when random() < 0.5 then 'w' else 'b' end;
  insert into games (code, creator, white, black, is_open, rated, initial_ms, increment_ms, white_ms, black_ms)
  values (_code(), me, case when c = 'w' then me end, case when c = 'b' then me end,
          p_open, p_rated, p_initial, p_increment, p_initial, p_initial)
  returning * into g;
  return g;
end $$;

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
         draw_offer = case when draw_offer = side then side else null end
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
    if el > 30000 then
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

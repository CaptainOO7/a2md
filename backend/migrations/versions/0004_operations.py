"""Single local checksum lane. All mutations serialize on one transaction lock."""

import sqlalchemy as sa
from alembic import op

revision = "0004"
down_revision = "0003"


def routine(signature, returns, body, role):
    # Only static migration text and a role derived from the two allowed database names.
    name = signature.split("(")[0]
    op.execute(f"""
        CREATE FUNCTION public.{signature} RETURNS {returns}
        LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp
        AS $fn$
        {body}
        $fn$
    """)
    op.execute(f"REVOKE ALL ON FUNCTION public.{name} FROM PUBLIC")
    op.execute(f"GRANT EXECUTE ON FUNCTION public.{name} TO {role}")


def upgrade():
    db = op.get_bind().scalar(sa.text("SELECT current_database()"))
    if db not in {"a2md_dev", "a2md_test"}:
        raise RuntimeError("Unexpected database")
    runtime, worker = db + "_runtime", db + "_worker"
    op.execute("""
      CREATE TABLE operations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        owner_id uuid NOT NULL REFERENCES workspaces(owner_id),
        kind text NOT NULL CHECK (kind='synthetic_checksum'),
        fixture text NOT NULL CHECK (fixture IN ('alpha','beta')),
        key_hash text NOT NULL CHECK (key_hash ~ '^[0-9a-f]{64}$'),
        fingerprint text NOT NULL CHECK (fingerprint ~ '^[0-9a-f]{64}$'),
        state text NOT NULL CHECK (state IN ('queued','running','succeeded','failed')),
        created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        completed_at timestamptz,
        result text CHECK (result ~ '^[0-9a-f]{64}$'),
        failure text CHECK (failure='claims_exhausted'),
        UNIQUE(owner_id,kind,key_hash), UNIQUE(id,owner_id),
        CHECK ((state IN ('succeeded','failed'))=(completed_at IS NOT NULL)),
        CHECK ((state='succeeded')=(result IS NOT NULL)),
        CHECK ((state='failed')=(failure IS NOT NULL))
      )
    """)
    op.execute("""
      CREATE TABLE work_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        operation_id uuid NOT NULL UNIQUE,
        owner_id uuid NOT NULL,
        available_at timestamptz NOT NULL DEFAULT clock_timestamp(),
        generation integer NOT NULL DEFAULT 0 CHECK (generation BETWEEN 0 AND 3),
        claim_id uuid, lease_until timestamptz, last_claim timestamptz,
        done boolean NOT NULL DEFAULT false,
        FOREIGN KEY (operation_id,owner_id) REFERENCES operations(id,owner_id),
        CHECK ((claim_id IS NULL)=(lease_until IS NULL)),
        CHECK (NOT done OR claim_id IS NULL)
      )
    """)
    op.execute("CREATE INDEX eligible ON work_items(available_at,owner_id) WHERE NOT done")
    op.execute("CREATE INDEX turns ON work_items(owner_id,last_claim)")
    op.execute(
        "CREATE UNIQUE INDEX active_owner ON work_items(owner_id) WHERE claim_id IS NOT NULL"
    )
    for table in ("operations", "work_items"):
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"REVOKE ALL ON {table} FROM PUBLIC")
    op.execute(f"GRANT SELECT ON operations TO {runtime}")
    op.execute(f"""CREATE POLICY own_status ON operations FOR SELECT TO {runtime}
        USING (owner_id::text=current_setting('a2md.owner_id',true))""")
    routine(
        "admit_checksum(p_fixture text,p_key text,p_hash text)",
        "TABLE(outcome integer, op_id uuid)",
        ADMIT,
        runtime,
    )
    routine(
        "claim_checksum(seconds integer)",
        "TABLE(item uuid, principal uuid, generation_no integer, ticket uuid)",
        CLAIM,
        worker,
    )
    routine(
        "advance_checksum(item uuid, gen integer, ticket uuid, action text, "
        "seconds integer, digest text)",
        "text",
        ADVANCE,
        worker,
    )


ADMIT = """
DECLARE
    who uuid := nullif(current_setting('a2md.owner_id',true),'')::uuid;
    prior public.operations%ROWTYPE;
    new_id uuid;
BEGIN
    PERFORM pg_advisory_xact_lock(602004);
    PERFORM 1 FROM public.owners WHERE id=who AND enabled FOR SHARE;
    IF NOT FOUND THEN RETURN QUERY SELECT 401,NULL::uuid; RETURN; END IF;
    IF NOT EXISTS (SELECT FROM public.workspaces WHERE owner_id=who) THEN
        RETURN QUERY SELECT 409,NULL::uuid; RETURN;
    END IF;
    SELECT * INTO prior FROM public.operations
      WHERE owner_id=who AND kind='synthetic_checksum' AND key_hash=p_key;
    IF FOUND THEN
        IF prior.fingerprint=p_hash AND prior.fixture=p_fixture THEN
            RETURN QUERY SELECT 200,prior.id;
        ELSE RETURN QUERY SELECT 409,NULL::uuid;
        END IF;
        RETURN;
    END IF;
    IF (SELECT count(*) FROM public.work_items WHERE NOT done)>=32 OR
       (SELECT count(*) FROM public.work_items WHERE NOT done AND owner_id=who)>=16 THEN
        RETURN QUERY SELECT 503,NULL::uuid; RETURN;
    END IF;
    INSERT INTO public.operations(owner_id,kind,fixture,key_hash,fingerprint,state)
      VALUES(who,'synthetic_checksum',p_fixture,p_key,p_hash,'queued') RETURNING id INTO new_id;
    INSERT INTO public.work_items(operation_id,owner_id) VALUES(new_id,who);
    RETURN QUERY SELECT 202,new_id;
END;
"""

CLAIM = """
DECLARE
    instant timestamptz;
    job public.work_items%ROWTYPE;
BEGIN
    IF seconds IS NULL OR seconds NOT BETWEEN 3 AND 60 THEN RETURN; END IF;
    PERFORM pg_advisory_xact_lock(602004);
    instant := clock_timestamp();
    WITH expired AS (
        UPDATE public.work_items SET claim_id=NULL,lease_until=NULL,done=(generation>=3)
        WHERE NOT done AND lease_until<=instant RETURNING operation_id,done
    )
    UPDATE public.operations o SET
      state=CASE WHEN e.done THEN 'failed' ELSE 'queued' END,
      completed_at=CASE WHEN e.done THEN instant END,
      failure=CASE WHEN e.done THEN 'claims_exhausted' END
    FROM expired e WHERE o.id=e.operation_id;
    IF (SELECT count(*) FROM public.work_items WHERE claim_id IS NOT NULL)>=2 THEN RETURN; END IF;

    -- Least recently served eligible owner, then FIFO within its ready work.
    SELECT w.* INTO job FROM public.work_items w
    WHERE NOT w.done AND w.available_at<=instant AND w.claim_id IS NULL
      AND NOT EXISTS (SELECT FROM public.work_items a
                      WHERE a.owner_id=w.owner_id AND a.claim_id IS NOT NULL)
    ORDER BY (SELECT max(t.last_claim) FROM public.work_items t WHERE t.owner_id=w.owner_id)
             NULLS FIRST, w.available_at,w.id
    LIMIT 1 FOR UPDATE;
    IF NOT FOUND THEN RETURN; END IF;
    UPDATE public.work_items SET claim_id=gen_random_uuid(), generation=generation+1,
      lease_until=clock_timestamp()+make_interval(secs=>seconds),last_claim=instant
      WHERE id=job.id RETURNING * INTO job;
    UPDATE public.operations SET state='running' WHERE id=job.operation_id;
    RETURN QUERY SELECT job.id,job.owner_id,job.generation,job.claim_id;
END;
"""

ADVANCE = """
DECLARE
    job public.work_items%ROWTYPE;
    input_name text;
    terminal boolean;
BEGIN
    PERFORM pg_advisory_xact_lock(602004);
    SELECT * INTO job FROM public.work_items WHERE id=item AND generation=gen
        AND claim_id=ticket AND NOT done FOR UPDATE;
    IF NOT FOUND OR job.lease_until<=clock_timestamp() THEN RETURN NULL; END IF;
    IF action='input' THEN
        SELECT fixture INTO input_name FROM public.operations
          WHERE id=job.operation_id AND owner_id=job.owner_id AND state='running';
        RETURN input_name;
    ELSIF action='renew' AND seconds BETWEEN 3 AND 60 THEN
        UPDATE public.work_items SET lease_until=clock_timestamp()+make_interval(secs=>seconds)
          WHERE id=item;
        RETURN 'renewed';
    ELSIF action='success' AND digest ~ '^[0-9a-f]{64}$' THEN
        terminal:=true;
    ELSIF action='failure' THEN
        terminal:=gen>=3;
    ELSE RETURN NULL;
    END IF;
    UPDATE public.work_items SET done=terminal,claim_id=NULL,lease_until=NULL,
      available_at=clock_timestamp()+make_interval(secs=>gen)
      WHERE id=item AND lease_until>clock_timestamp();
    IF NOT FOUND THEN RETURN NULL; END IF;
    UPDATE public.operations SET
      state=CASE WHEN action='success' THEN 'succeeded'
                 WHEN terminal THEN 'failed' ELSE 'queued' END,
      result=CASE WHEN action='success' THEN digest END,
      failure=CASE WHEN action='failure' AND terminal THEN 'claims_exhausted' END,
      completed_at=CASE WHEN terminal THEN clock_timestamp() END
      WHERE id=job.operation_id AND owner_id=job.owner_id AND state='running';
    IF NOT FOUND THEN RAISE EXCEPTION 'Inconsistent operation state'; END IF;
    RETURN 'accepted';
END;
"""


def downgrade():
    raise RuntimeError("Preserve acknowledged operations with a coordinated restore")

-- Keep answer feedback tables explicitly inaccessible to browser roles.
-- The Edge Function uses the service role; no client policy is required.
DROP POLICY IF EXISTS "deny client access" ON public.xyock_answer_votes;
CREATE POLICY "deny client access" ON public.xyock_answer_votes
  FOR ALL TO anon, authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS "deny client access" ON public.xyock_answer_reports;
CREATE POLICY "deny client access" ON public.xyock_answer_reports
  FOR ALL TO anon, authenticated
  USING (false)
  WITH CHECK (false);

-- The report rate-limit query filters by user_id and created_at.
CREATE INDEX IF NOT EXISTS xyock_answer_reports_user_created_idx
  ON public.xyock_answer_reports (user_id, created_at DESC);

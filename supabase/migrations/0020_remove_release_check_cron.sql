-- Stop any previously configured automatic release scans.
-- Legacy release and notification tables are removed by migration 0021.
select cron.unschedule(jobid)
from cron.job
where jobname like 'release-check%';

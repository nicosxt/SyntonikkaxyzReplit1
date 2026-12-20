---
name: vercel-deployments
description: "Load for Vercel deploys or failed-deployment diagnosis, not ordinary reads."
---

# Vercel deployments

Confirm the working directory, intended existing project, and any `.vercel/project.json` project/team association before linking. Never create a project or overwrite an unrelated link merely for preflight. Follow the platform's user confirmation requirements before deployment.

Deploy at most one project per batch. Before its write, obtain the required user confirmation. Make exactly one `vercel` invocation per fresh foreground Bash call. For deployment and recovery commands, do not use loops, command chaining, pipes, subshell scripts, `nohup`, `setsid`, `disown`, or background execution. Credentials in an earlier Bash process cannot be renewed or reused. If Bash returns a running command ID, poll that command to a terminal result before the next Vercel call; `yield_time_ms` is a polling window, not a command deadline.

After each deployment, verify its final status in a separate fresh credentialed call and record the completed project and deployment ID before starting the next project. Resume only unfinished projects.

For a failed or uncertain deployment:

- Correct a confirmed argument or identity error at most once. Do not retry an unchanged write, switch teams speculatively, or delete a conflicting resource.
- For a confirmed rate limit, allow at most two delayed retries per deployment and at most 120 seconds of cumulative retry wait. Honor a visible `Retry-After` in full; if it exceeds the remaining wait budget, stop and defer instead of retrying early. Without one, wait 30 seconds before each retry. Keep waits outside credentialed Bash calls.
- Treat timeout, cancellation, lost output, and ambiguous responses as uncertain writes. Before any retry, establish that the earlier work and its child processes have stopped and reconcile deployment status in a separate fresh credentialed call. If process state or deployment status remains uncertain, stop and report uncertainty rather than retrying. A tool timeout or cancellation alone does not prove descendant cleanup or that the remote deployment stopped. A JSON parse error alone proves neither throttling nor authentication failure.
- If the proxy session has clearly expired, stop the old work before one fresh credentialed attempt. Diagnose an upstream 403 against connection, team scope, and project access rather than assuming expiry. Stop on persistent access errors.

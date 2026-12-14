import { readFileSync } from "node:fs";

/*
 * Mirrors `githubOrigin()` of `@urnerys/playwright`, so that a build reports
 * the same origin whether the action or the reporter creates it.
 */
export function githubOrigin() {
  const { GITHUB_EVENT_NAME, GITHUB_SHA, GITHUB_HEAD_REF, GITHUB_REF_NAME, GITHUB_REF_TYPE } = process.env;
  const commit = GITHUB_SHA || undefined;

  switch (GITHUB_EVENT_NAME) {
    /* `GITHUB_REF_NAME` is the merge ref (e.g. `42/merge`), not the branch. */
    case "pull_request":
    case "pull_request_target": {
      const number = readEvent()?.pull_request?.number;
      return {
        commit,
        branch: GITHUB_HEAD_REF || undefined,
        changeRequest: typeof number === "number" ? String(number) : undefined,
      };
    }

    /*
     * GitHub runs these workflows on the default branch, whatever the dispatch
     * is about, so the branch only comes from a payload whose shape is known.
     */
    case "repository_dispatch": {
      return vercelDeploymentOrigin(readEvent()) ?? { commit };
    }

    default: {
      return { commit, branch: GITHUB_REF_TYPE === "branch" ? GITHUB_REF_NAME || undefined : undefined };
    }
  }
}

/* Payload schema: https://github.com/vercel/repository-dispatch/blob/main/packages/repository-dispatch/src/data/common.ts */
function vercelDeploymentOrigin(event) {
  const action = event?.action;
  if (typeof action !== "string" || !action.startsWith("vercel.deployment.")) {
    return undefined;
  }

  const { sha, ref } = event.client_payload?.git ?? {};
  return {
    commit: typeof sha === "string" && sha ? sha : undefined,
    branch: typeof ref === "string" ? ref.replace(/^refs\/heads\//, "") || undefined : undefined,
  };
}

function readEvent() {
  const { GITHUB_EVENT_PATH } = process.env;
  if (!GITHUB_EVENT_PATH) {
    return undefined;
  }

  try {
    return JSON.parse(readFileSync(GITHUB_EVENT_PATH, "utf8"));
  } catch (error) {
    console.log(`::warning::Failed to read the GitHub event from ${GITHUB_EVENT_PATH}: ${error.message}`);
    return undefined;
  }
}

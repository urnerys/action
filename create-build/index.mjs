import { exportVariable, getInput, run, setOutput } from "../lib/actions.mjs";
import { githubOrigin } from "../lib/github.mjs";
import { api, exchangeToken, projectName } from "../lib/urnerys.mjs";

/* The API rejects empty strings, so empty values count as not set. */
export function buildOrigin() {
  const github = githubOrigin();
  return {
    commit: getInput("commit") || github.commit,
    branch: getInput("branch") || process.env.URNERYS_BRANCH || github.branch || undefined,
    changeRequest: getInput("change-request") || process.env.URNERYS_CHANGE_REQUEST || github.changeRequest || undefined,
  };
}

export async function main() {
  const { GITHUB_RUN_ID, GITHUB_RUN_ATTEMPT } = process.env;
  if (!GITHUB_RUN_ID || !GITHUB_RUN_ATTEMPT) {
    throw new Error("GITHUB_RUN_ID and GITHUB_RUN_ATTEMPT are not set. This code must run as part of a GitHub Actions job.");
  }

  const id = `github-run-${GITHUB_RUN_ID}-${GITHUB_RUN_ATTEMPT}`;
  const project = encodeURIComponent(getInput("project") || projectName());

  await api("POST", `/projects/${project}/builds`, {
    token: await exchangeToken(),
    json: { id, build: { origin: buildOrigin() } },
  });

  setOutput("build", id);
  exportVariable("URNERYS_BUILD_ID", id);

  console.log(`Created build ${id}.`);
}

run(main, import.meta.url);

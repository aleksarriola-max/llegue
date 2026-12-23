# How the Amplify skill was used

The `aws-amplify` skill (version 3) was read from the official [agent-toolkit-for-aws](https://github.com/aws/agent-toolkit-for-aws) repository, commit `f9690fd57a34bd67f03950a49351a84fbedef9d7`, before the app was written.

| The skill says | What we did |
| --- | --- |
| New apps use Gen 3 and `amplify.jsonc` | [`amplify.jsonc`](../amplify.jsonc) |
| Set the output folder for the framework | `dist`, for Vite |
| A one-page app needs `spa_fallback`, never a `/*` route | `"spa_fallback": "/index.html"` |
| `exclude_files` isn't read, use `.amplifyignore` | [`.amplifyignore`](../.amplifyignore) |
| A static site can't set response headers | The content policy is a tag in [`index.html`](../index.html) |
| Run the build locally before deploying | `npm run build` |

## Still to do

- [x] The skill is installed in this repository, in [`.agents/skills/aws-amplify`](../.agents/skills/aws-amplify), and pinned in [`skills-lock.json`](../skills-lock.json): `npx skills add aws/agent-toolkit-for-aws --skill aws-amplify`, on December 23, 2026
- [ ] Install it with the AWS CLI too, on the computer that deploys, and keep a screenshot: `aws agent-toolkit add-skill --skill-name aws-amplify`
- [ ] First deploy: date, time taken and URL
- [ ] What went wrong, in one line each
- [ ] Cost shown on the Amplify usage page

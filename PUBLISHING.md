# Publishing

Nothing here has been run. Every command is for Taoufik to run, from his own terminal. Checked on 2026-12-10: the names `fitexercisedb` and `fitexercisedb-mcp` are free on npm, and `fitexercisedb` is free on PyPI. Re-check just before publishing (a name can be taken at any time).

Versions: `sdk/js` 0.1.0, `sdk/python` 0.1.0, `mcp` 0.2.0 (it gained two tools). Published versions cannot be overwritten or reused, so bump the version for every later release.

## What you need

| For | Needs |
|---|---|
| npm (`sdk/js`, `mcp`) | An account at https://www.npmjs.com with 2FA on (npm requires it to publish). The one-time password from your authenticator app is asked at publish. |
| PyPI (`sdk/python`) | An account at https://pypi.org with 2FA on (required), and an API token: Account settings, API tokens, scope "Entire account" for the first upload, then a token limited to the `fitexercisedb` project. Optional first run on https://test.pypi.org with its own account and token. |
| git push | Push access to https://github.com/jtaoufik/fitexercisedb-api (SSH key or `gh auth login`). |

Never paste a token or one-time code into a file. Use the prompt or an environment variable in your own shell.

## 0. Before anything

```bash
cd /Users/taoufikjabbari/Claude/apps/fitexercisedb-api
git status                       # clean, on the branch you mean to publish
grep -rIn "fed_live_[A-Za-z0-9]\{20,\}" . --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.venv   # must print nothing
```

## 1. JavaScript SDK (npm: `fitexercisedb`)

```bash
cd sdk/js
npm install
npm test                         # 15 tests pass
npm run build
npm pack --dry-run               # lists LICENSE, README.md, dist/*, package.json only
npm login                        # once; opens the browser
npm publish --access public      # asks for your 2FA one-time password
```

`prepublishOnly` rebuilds and re-runs the tests, so a broken build cannot go out. Check: `npm view fitexercisedb version`.

## 2. MCP server (npm: `fitexercisedb-mcp`)

```bash
cd ../../mcp
npm install
npm run build
npm pack --dry-run               # dist, README.md, LICENSE, package.json
npm publish --access public      # 2FA one-time password again
```

Check: `npx -y fitexercisedb-mcp` starts (it waits on stdin; stop it with Ctrl+C). Then the `npx` config in `mcp/README.md` works for everyone.

## 3. Python SDK (PyPI: `fitexercisedb`)

With `uv`:

```bash
cd ../sdk/python
uv build                         # writes dist/fitexercisedb-0.1.0.tar.gz and .whl
# optional dry run on TestPyPI:
uv publish --publish-url https://test.pypi.org/legacy/ --token "$TESTPYPI_TOKEN"
uv publish --token "$PYPI_TOKEN"
```

With `twine` instead:

```bash
cd ../sdk/python
python3 -m pip install --upgrade build twine
python3 -m build
python3 -m twine check dist/*
python3 -m twine upload dist/*   # username: __token__, password: your pypi- token
```

Put the token in the shell for that one command (`export PYPI_TOKEN=pypi-...`) and `unset PYPI_TOKEN` after. Check: `pip install fitexercisedb` in a clean virtualenv, then `python -c "import fitexercisedb"`.

## 4. git push

The work is on the local branch `refresh`. Nothing has been pushed.

```bash
cd /Users/taoufikjabbari/Claude/apps/fitexercisedb-api
git push origin refresh          # then open a pull request into main, or:
git checkout main && git merge --ff-only refresh && git push origin main
```

Tag the release once the packages are live:

```bash
git tag sdk-js-v0.1.0 && git tag sdk-python-v0.1.0 && git tag mcp-v0.2.0
git push origin --tags
```

## 5. After publishing

- Add the npm and PyPI links to the repository About box and to https://fitexercisedb.com/en/docs.
- The root README says "works once the packages are published". Once they are, delete those sentences in `README.md` and `mcp/README.md`.
- The plan facts in these files (daily limits Free 100, Starter 500, Pro 2,000, Scale unlimited; generate, progressions and joint-tags on Pro) and the no-key `/try/` demo describe the next deploy of the API. Publish this branch after that deploy, not before.

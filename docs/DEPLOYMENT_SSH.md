# SSH deployment runbook (GitHub Actions → kl-backend-vm)

How the `deploy` job in `.github/workflows/frontend-ci-cd.yml` reaches the
Azure VM, how to set up or rotate its key, and how to find out what is wrong
when it fails. No step here needs a private key or secret to be pasted into an
issue, a log or a chat.

## How the deploy job connects

1. **Set up and validate SSH key** writes `SSH_KEY` to `~/.ssh/deploy_key`. It
   removes Windows CR characters and stray indentation, decodes the key if it
   was stored base64-encoded, and runs `ssh-keygen -y` to prove that the key
   parses. It prints only the key's public fingerprint. It then checks that
   `SSH_KNOWN_HOSTS` has an entry for `SERVER_HOST` and writes one SSH profile
   (`~/.ssh/deploy_config`), which every later `ssh`/`scp` call uses.
2. **Test SSH authentication** logs in and checks that
   `~/keian-frontend/.env.production` exists. Nothing is copied before this
   step passes.
3. **Upload release to VM** copies `release.tgz` to
   `/tmp/keian-frontend-release.tgz`, then checks its SHA-256 on the VM.
4. **Deploy on VM** runs `scripts/deploy-vm.sh` over SSH (stage, switch,
   restart PM2, health check, automatic rollback). During staging, the script
   preserves the VM's existing `.env.production` values and enforces
   `API_INTERNAL_URL=http://127.0.0.1:8080` for the frontend-to-backend request.
5. **Check live site** requests `https://keianluxandor.in`.
6. **Remove SSH credentials** always runs.

Strict host-key checking stays on throughout.

## Reading a failure

| Step that fails | Message | Meaning |
| --- | --- | --- |
| Set up and validate SSH key | `SSH_KEY is not a usable private key: error in libcrypto` plus a `Cause:` line | The secret is not a parseable private key. The `Cause:` line names the problem (one-line paste, missing BEGIN/END lines, public key, `.ppk`, truncated). Authorization was **not** tested. |
| Set up and validate SSH key | `incorrect passphrase` | The key has a passphrase. Use a dedicated key without one. |
| Set up and validate SSH key | `SSH_KNOWN_HOSTS has no entry for SERVER_HOST` | The known-hosts line names a different host string than `SERVER_HOST` (for example a DNS name versus the IP). |
| Test SSH authentication | `The VM refused the key` | The key is valid, but the VM does not accept it for `SERVER_USER`. See "Install the public key". |
| Test SSH authentication | `host key does not match` | `SSH_KNOWN_HOSTS` is stale or wrong. Re-read the host key through Azure. Do not disable checking. |
| Test SSH authentication | `Could not reach port 22` | VM stopped, public IP changed, or the NSG blocks GitHub-hosted runners. |
| Upload release to VM | `subsystem request failed` | The VM's sshd has SFTP disabled, which OpenSSH 9 `scp` needs. Re-enable the `Subsystem sftp` line in `/etc/ssh/sshd_config`. |

The original failure (`Load key ".../deploy_key": error in libcrypto`
followed by `Permission denied (publickey)`) is the first row. The client
could not parse the key, so it offered no key, and the server then refused
the login. A valid key that is missing from `authorized_keys` produces only
`Permission denied (publickey)`, without the `Load key` line.

## 1. Create a dedicated deploy key

Use a key that exists only for this deployment, without a passphrase. On
Linux, macOS, WSL or Windows PowerShell (OpenSSH is built in):

```sh
ssh-keygen -t ed25519 -C "github-actions keian-frontend" -f kl_deploy_ed25519
# press Enter twice for an empty passphrase
ssh-keygen -y -f kl_deploy_ed25519 > /dev/null && echo "private key parses"
ssh-keygen -lf kl_deploy_ed25519.pub     # note this fingerprint
```

The private key is `kl_deploy_ed25519` and starts with
`-----BEGIN OPENSSH PRIVATE KEY-----`. The `.pub` file is the public half.

## 2. Install the public key on the VM

Use the Linux account that owns `~/keian-frontend` and runs PM2 under that
account. That account is `SERVER_USER`.

**Option A – Azure Cloud Shell (Bash).** This works even when SSH is broken,
because Azure runs the script as root through the VM agent. It appends the key
only if it is not already present and never replaces existing keys:

```sh
RG="<resource-group>"
U="<SERVER_USER>"
PUB='ssh-ed25519 AAAA...paste the single line of kl_deploy_ed25519.pub... github-actions keian-frontend'

az vm run-command invoke -g "$RG" -n kl-backend-vm --command-id RunShellScript \
  --query 'value[0].message' -o tsv \
  --scripts "u='$U'; k='restrict $PUB'
h=\$(getent passwd \"\$u\" | cut -d: -f6); g=\$(id -gn \"\$u\")
install -d -m 700 -o \"\$u\" -g \"\$g\" \"\$h/.ssh\"
touch \"\$h/.ssh/authorized_keys\"
grep -qxF \"\$k\" \"\$h/.ssh/authorized_keys\" || printf '%s\\n' \"\$k\" >> \"\$h/.ssh/authorized_keys\"
chown \"\$u:\$g\" \"\$h/.ssh/authorized_keys\"; chmod 600 \"\$h/.ssh/authorized_keys\"
ssh-keygen -lf \"\$h/.ssh/authorized_keys\""
```

**Option B – from an existing SSH session as that user:**

```sh
install -d -m 700 ~/.ssh
printf '%s\n' 'restrict ssh-ed25519 AAAA... github-actions keian-frontend' >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

`restrict` turns off port forwarding, agent forwarding and terminal
allocation for this key. It still allows `scp` and the `bash -s` deploy
command, which was tested against this workflow.

## 3. Read the VM's host key through a trusted channel

Read it through Azure, not with a first-contact `ssh-keyscan`:

```sh
az vm run-command invoke -g "$RG" -n kl-backend-vm --command-id RunShellScript \
  --query 'value[0].message' -o tsv \
  --scripts 'cat /etc/ssh/ssh_host_ed25519_key.pub; ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub'
```

Build one line that starts with **exactly** the value of `SERVER_HOST`:

```text
20.9.81.0 ssh-ed25519 AAAA...the key from the output above...
```

Save it as `kl_known_hosts`. Optional cross-check: the fingerprint from
`ssh-keyscan -t ed25519 20.9.81.0 | ssh-keygen -lf -` must match the
fingerprint Azure printed.

If `SERVER_HOST` is a DNS name rather than the IP, the line must start with
that DNS name. Give the VM a static public IP. If the IP changes, both
`SERVER_HOST` and this line must change.

## 4. Test from your own machine before touching GitHub

This uses the same files you are about to upload, with the same options CI
uses:

```sh
ssh -i kl_deploy_ed25519 -o IdentitiesOnly=yes -o BatchMode=yes \
    -o StrictHostKeyChecking=yes -o UserKnownHostsFile=kl_known_hosts \
    <SERVER_USER>@20.9.81.0 'id -un; test -f ~/keian-frontend/.env.production && echo app-ok'
```

The expected output is the user name and `app-ok`. If this fails, fix the
VM side first, because CI will fail the same way.

## 5. Store the secrets

Recommended scopes:

| Secret | Scope | Content |
| --- | --- | --- |
| `SSH_KEY` | `production` environment | Whole private key file, BEGIN and END lines included |
| `SSH_KNOWN_HOSTS` | `production` environment | The line from step 3 |
| `SERVER_HOST` | `production` environment | `20.9.81.0` (or the DNS name used in `SSH_KNOWN_HOSTS`) |
| `SERVER_USER` | `production` environment | The account from step 2 |
| `ENV_PRODUCTION` | **Repository** | Build-time variables (the `verify` job has no environment, so it cannot read environment secrets) |

Upload files directly instead of copying through the clipboard.

Bash:

```sh
R=KEIAN-LUXANDOR/E-Commerce-frontend
gh secret set SSH_KEY         --repo "$R" --env production < kl_deploy_ed25519
gh secret set SSH_KNOWN_HOSTS --repo "$R" --env production < kl_known_hosts
gh secret set SERVER_HOST     --repo "$R" --env production --body "20.9.81.0"
gh secret set SERVER_USER     --repo "$R" --env production --body "<SERVER_USER>"
```

PowerShell (which has no `<` redirection):

```powershell
$R = "KEIAN-LUXANDOR/E-Commerce-frontend"
Get-Content -Raw kl_deploy_ed25519 | gh secret set SSH_KEY --repo $R --env production
Get-Content -Raw kl_known_hosts    | gh secret set SSH_KNOWN_HOSTS --repo $R --env production
```

Then remove duplicates. An environment secret overrides a repository secret
with the same name, so an old copy at either level causes confusion:

```sh
gh secret list --repo "$R"                    # repository level
gh secret list --repo "$R" --env production   # environment level
gh secret delete SSH_KEY --repo "$R"          # only if it also exists at repository level
```

Finally, delete the local private key, or move it into a password manager. A
lost key is replaced by repeating steps 1, 2, 5 and 6.

In **Settings → Environments → production → Deployment branches and tags**,
choose **Selected branches and tags** and add `main`. Environment secrets are
then readable only by jobs running from `main`. This backs up the
workflow's own `main`-only condition.

## 6. Test the key in CI without deploying

**Actions → Frontend CI/CD → Run workflow**, branch **main**, tick **Only test
the SSH key and login to the VM**. The `deploy` job runs the validation and
login test and skips upload, deploy and the site check. Compare the printed
fingerprint with the output of step 2.

## 7. Checks on the VM

Run these as `SERVER_USER`, or with `sudo` where shown:

```sh
id; echo "$HOME"
stat -c '%a %U:%G %n' "$HOME" "$HOME/.ssh" "$HOME/.ssh/authorized_keys"
#   home: not group/world-writable (755 or 750) · .ssh: 700 · authorized_keys: 600 · owner = SERVER_USER
ssh-keygen -lf ~/.ssh/authorized_keys          # the CI fingerprint must be listed
sudo sshd -T | grep -Ei '^(pubkeyauthentication|authorizedkeysfile|strictmodes|allowusers|denyusers|subsystem)'
sudo grep -E 'sshd.*(Accepted|Failed|refused|Invalid|Authentication)' /var/log/auth.log | tail -n 20
```

## 8. End-to-end verification after a push to main

1. In the Actions run, every `deploy` step is green and the setup step shows
   the expected fingerprint.
2. On the VM:

   ```sh
   pm2 status keian-frontend
   cat ~/keian-frontend/.next/BUILD_ID
   ls -d ~/keian-frontend*            # live + -prev (+ any -failed-* kept for inspection)
   curl -sSI http://127.0.0.1:3000 | head -n 1
   ```

3. From anywhere: `curl -sSI https://keianluxandor.in | head -n 1`.
4. Push a commit to `setup-cicd` and open a pull request. In both runs,
   `verify` runs and `deploy` shows **skipped**.

Old `~/keian-frontend-failed-*` folders are kept for inspection after a
rollback. Remove them by hand once you have looked at them.

### Manual rollback

`deploy-vm.sh` rolls back on its own if the new version fails its health
check. To return to the previous version by hand, use moves only (nothing is
deleted):

```sh
mv ~/keian-frontend ~/keian-frontend-failed-manual-$(date +%s)
mv ~/keian-frontend-prev ~/keian-frontend
pm2 restart keian-frontend --update-env
```

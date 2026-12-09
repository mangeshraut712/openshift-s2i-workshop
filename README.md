# OpenShift S2I Workshop

A deliberately tiny PHP page used to show how Red Hat OpenShift builds and runs
code with **Source-to-Image (S2I)** — no Dockerfile required.

The app is one file, [`index.php`](index.php). It renders a supply list for the
GDG Pune OpenShift workshop. That is the point: the smaller the app, the easier
it is to see what the platform is doing to it.

## What S2I does

S2I takes your source code, injects it into a *builder image* that already
contains a language runtime, runs the builder's `assemble` script, and commits
the result as a new, runnable image. You get a container without writing a
Dockerfile.

```
 your source            builder image                 output image
+--------------+       +----------------------+      +----------------------+
| index.php    |  -->  | Apache + PHP 8.3     | -->  | Apache + PHP 8.3     |
| .s2i/        | inject| /usr/libexec/s2i/    |assemble| + your code         |
|   environment|       |   assemble, run      |commit | runs as user 1001    |
+--------------+       +----------------------+      | listens on :8080     |
                                                     +----------------------+
```

For PHP, two scripts inside the builder image do the work:

| Script | What it does |
| --- | --- |
| `/usr/libexec/s2i/assemble` | Copies your source into the image and installs anything `composer.json` asks for. |
| `/usr/libexec/s2i/run` | The default command of the finished image: configures Apache and PHP for the container's memory limit, then runs `httpd -D FOREGROUND`. |

Source: [sclorg/s2i-php-container README](https://github.com/sclorg/s2i-php-container).

## Prerequisites

- An OpenShift 4 cluster. The free option is the [Red Hat Developer Sandbox](https://developers.redhat.com/developer-sandbox)
  (30 days, needs a Red Hat account with a verified phone number).
- The `oc` CLI, [installed from the console](https://docs.redhat.com/en/documentation/openshift_container_platform/4/html/cli_tools/installing-the-openshift-cli#installing-openshift-cli)
  (`?` menu → **Command line tools**).
- A login token from the console: click your name → **Copy login command** → **Display Token**.

## Deploy it

The cluster picks the PHP builder on its own because the repository root has an
`index.php` — OpenShift detects `composer.json` or `index.php` as PHP
([language detection](https://docs.redhat.com/en/documentation/red_hat_openshift_service_on_aws/4/html/building_applications/creating-applications)).
Pin the version anyway, so a demo does not change when the default image moves:

```sh
oc new-app php:8.3~https://github.com/mangeshraut712/openshift-s2i-workshop.git
```

`oc new-app` creates three things: a `BuildConfig` (how to build), a
`DeploymentConfig` (how to run), and a `Service` (how to reach it). Watch the
build:

```sh
oc get builds
oc logs -f buildconfig/openshift-s2i-workshop   # see assemble copy your code
oc get pods                                      # 1/1 Running when done
```

Then expose it outside the cluster with a Route:

```sh
oc expose service/openshift-s2i-workshop
oc get route openshift-s2i-workshop
```

Open the `HOST/PORT` value. You should see the supply list.

### From the web console instead

**+Add** → **Import from Git** → paste the repository URL → the PHP builder is
pre-selected → **Create**. Then open **Routes** in the Topology view.

### Confirm it is really your code

Inside the running pod, prove the page is served from inside the container:

```sh
oc exec deploy/openshift-s2i-workshop -- curl -s 127.0.0.1:8080 | head -3
```

## Change the build with `.s2i/environment`

Variables in [`.s2i/environment`](.s2i/environment) are read at build time and
become environment variables in the finished image. The PHP builder turns them
into `php.ini` and `opcache.ini` settings. This repo sets:

| Variable | Value | Why |
| --- | --- | --- |
| `ERROR_REPORTING` | `E_ALL & ~E_NOTICE` | Show errors during a live demo. |
| `DISPLAY_ERRORS` | `ON` | Print them to the page. |
| `OPCACHE_REVALIDATE_FREQ` | `0` | Re-check scripts on every request, so an edit shows up at once. |

Others you can add: `PHP_MEMORY_LIMIT` (default `128M`), `DOCUMENTROOT` (set
`/public` for Laravel or Laminas), `SESSION_*`, `OPCACHE_MEMORY_CONSUMPTION`.
The full list is in the builder README linked above.

## Build the image locally (no cluster)

`s2i` can produce the same image on your own machine. You need
[`s2i`](https://github.com/openshift/source-to-image#installation) and `podman`
or `docker`:

```sh
s2i build https://github.com/mangeshraut712/openshift-s2i-workshop.git \
  registry.redhat.io/rhel9/php-83 openshift-s2i-workshop
podman run -p 8080:8080 openshift-s2i-workshop
```

Leave Podman running in that terminal. In a second terminal, check the page:

```sh
curl --fail http://localhost:8080/
```

Press **Ctrl+C** in the first terminal to stop the container.

`registry.redhat.io` requires a `podman login` with your Red Hat account. The
CentOS Stream equivalent, `quay.io/sclorg/php-83-c9s`, needs no login.

## What is verified, and what is not

Being precise about this matters more than a green badge:

- **Verified locally** — `index.php` renders correctly under PHP 8.3 with every
  item present and no raw PHP or error text leaking into the page. GitHub
  Actions repeats this check on every push (`.github/workflows/ci.yml`).
- **Not yet run on a cluster** — the `oc new-app` S2I build and the Route have
  not been executed against a live OpenShift instance from this repository.
  The commands follow the builder image's documented usage. Run them, and if
  anything differs, please open an issue.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `oc new-app` says no matching builder image | The cluster's samples were removed or renamed. | `oc get imagestreams -n openshift \| grep php`. If empty, import one: `oc new-build --docker-image=registry.redhat.io/rhel9/php-83 --name=php`. |
| Build pod stuck in `Pending` | Sandbox quota. | `oc describe pod build/…` to see the limit hit; delete unused deployments. |
| Route shows "Application is not available" | Pod is not `1/1 Running`. | `oc rollout status deploy/openshift-s2i-workshop`, then `oc logs deploy/…`. |
| Page shows raw PHP | A different builder was chosen. | Pin the image: `php:8.3~…` as shown above. |

## Repository layout

```
index.php              the whole application
.s2i/environment       build-time variables read by the S2I builder
.github/workflows/     CI: render the page in a PHP container
```

## License

[MIT](LICENSE)

## More reading

- [sclorg/s2i-php-container](https://github.com/sclorg/s2i-php-container) — the builder image this repo targets
- [openshift/source-to-image](https://github.com/openshift/source-to-image) — the S2I tool itself
- [Creating applications (OpenShift docs)](https://docs.redhat.com/en/documentation/openshift_container_platform/4.9/html/building_applications/creating-applications)

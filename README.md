#

[Axum]: https://github.com/tokio-rs/axum/
[SQLX]: https://github.com/launchbadge/sqlx/
[PostgreSQL]: https://www.postgresql.org/

### Code Tour

If you're familiar with SQL, I recommend starting in the `migrations/` directory, as that's what contains the SQL files
that define the schema of the PostgreSQL database, which is usually the first thing done when prototyping a new project.
The files there are filled with comments explaining the various decisions made while structuring the database,
as well as advice on good practices for schema architecture and how this compares to the Realworld spec.

Next, of course, is `main.rs` as the entrypoint for the application. It shows the typical boilerplate that goes
into spinning up a Rust backend application.

I then recommend going to `lib.rs` and recursively exploring the modules as they're defined.
Comments on the module definitions will guide you from there.

[`clap`]: https://github.com/clap-rs/clap/

## Setup

### Installing Rust and Cargo

Install Rust as described in [The Rust Programming Language, chapter 1](https://doc.rust-lang.org/book/ch01-01-installation.html).

This is the official Rust language manual and is freely available on doc.rust-lang.org.

The latest stable version is fine.

### Installing `sqlx-cli`

SQLx provides a command-line tool for creating and managing databases as well as migrations. It is published
on the Cargo crates registry as `sqlx-cli` and can be installed like so:

```shell
$ cargo install sqlx-cli --features postgres
```

### Running Postgres

By far the easiest way to run Postgres these days is using a container with [a pre-built image][docker-postgres].

The following command will start version 14 of Postgres (the latest at time of writing) using [Docker]
(this command should also work with [Podman], a daemonless FOSS alternative).

```shell
$ docker run -d --name postgres-16 -p 5432:5432 -e POSTGRES_PASSWORD={password} postgres:16
```

Set `{password}` to a password of your choosing.

Ensure the Postgres server is running:

```shell
$ docker ps
```

```shell
CONTAINER ID   IMAGE         COMMAND                  CREATED          STATUS          PORTS                                       NAMES
621eb8962016   postgres:16   "docker-entrypoint.s…"   30 seconds ago   Up 30 seconds   0.0.0.0:5432->5432/tcp, :::5432->5432/tcp   postgres-16
```

[docker-postgres]: https://hub.docker.com/_/postgres
[Docker]: https://www.docker.com/
[Podman]: https://podman.io/

### Configuring the Application

Configuring the backend application is done, preferentially, via environment variables. This is the easiest way
to pass sensitive configuration data like database credentials and HMAC keys in a deployment environment such as
[Kubernetes secrets].

To make working with environment variables easier during development, we can use [.env files] to avoid having
to define the variables every time.

Modify the `.env` file as described by the comments there.

[Kubernetes secrets]: https://kubernetes.io/docs/concepts/configuration/secret/
[.env files]: https://github.com/dotenv-rs/dotenv

### Setting Up the Application Database

With `sqlx-cli` installed and your `.env` file set up, you only need to run the following command to get the
Postgres database ready for use:

```
$ sqlx db setup
```

### Starting the Application

With everything else set up, all you should have to do at this point is:

```
$ cargo run
```


## Deployment

This repository contains three application components:

- **Frontend**
- **Backend**
- **PostgreSQL database**

The stack is:

- **Orchestrated locally** using **.NET Aspire**
- **Deployed to Azure Container Apps** using **.NET Aspire + Azure Developer CLI (`azd`)**
- **Provisioned using generated infrastructure files**, where the Bicep and related infrastructure files are produced from:

```bash
azd infra gen
```

This section covers how to:

- Run the full stack locally with Aspire
- Deploy the stack from a local machine into a specific Azure resource group
- Create, edit, or refresh GitHub Actions CI/CD workflows using azd

### Prerequisites

Before running or deploying the application, make sure the following tools are installed and authenticated as needed:

- .NET SDK v10+
- Docker
- Azure Developer CLI (azd)
- Azure CLI (az)
- Access to the target Azure subscription
- Access to the target GitHub repository for pipeline updates
- Aspire CLI v13+

You should also be logged in before deploying:

```bash
az login
azd auth login
```

---

### Running the Stack Locally (Aspire)

Use the Aspire AppHost project to run the frontend, backend, and PostgreSQL database together on your local machine.

#### Start the application

To run the aspire app navigate to the root of the repo in your terminal and run the following...

```bash
dotnet run --project ./src/aspire/aspire.AppHost
```

What this does

Running the AppHost starts and orchestrates the full local stack, including:

- the frontend service
- the backend service
- the PostgreSQL database
- any service discovery, wiring, or dependent resources configured in Aspire

#### Notes
- Make sure Docker is running before starting the stack
- Any required local configuration or secrets should be set before startup
- Aspire will display service endpoints in the console/dashboard output once the application is running

---

#### Deploy the stack Locally (Azure Container Apps)

Deployment to Azure is performed with azd using the generated infrastructure and the currently selected azd environment.

1. Create a new environment

```bash   
azd env new <ENV_NAME>
```

Example:

```bash   
azd env new development
```

2. Select the environment

```bash   
azd env select development
```

3. Set the Azure resource group name

Edit the environment file for the selected environment:

`.azure/development/.env`

Add the following entry:

`AZURE_RESOURCE_GROUP=<YOUR_RESOURCE_GROUP_NAME>`

Example:

`AZURE_RESOURCE_GROUP=myapp-dev-rg`

This value controls the name of the Azure resource group the stack will be deployed into.

4. Generate infrastructure files

If the infrastructure files have not yet been generated, run:

```bash   
azd infra gen
```

This creates the Bicep/infrastructure artifacts used during provisioning.

5. Deploy the application

```bash   
azd up
```

#### Quick Note:

During azd up, you will be prompted interactively to provide any required:

- infrastructure parameters
- application configuration values
- secrets needed for deployment

You should see the following kind of response:

![img.png](./docs/images/azd-up-cli.png)

And by clicking the link to the dashboard you can see your deployed services running:

![img.png](./docs/images/aspire-dash.png)

### Edit or Update GitHub Actions Workflows Using AZD

This repository also supports deployment from GitHub Actions. The pipeline is configured with:

```bash
azd pipeline config
```

This command uses the currently selected azd environment to configure the GitHub Actions workflow and related deployment settings.

**Configure the pipeline**

First, make sure the correct environment is selected:

```bash
azd env select <ENV_NAME>
```

Then run:

```bash
azd pipeline config
```

#### What azd pipeline config does

This command interactively configures the repository pipeline by:

1. reading values from the currently selected azd environment
2. setting up or updating GitHub Actions workflow configuration
3. configuring required deployment settings in GitHub
4. prompting for any values or credentials needed for the pipeline setup

#### When to run this again

Re-run azd pipeline config whenever you need to:

- update GitHub Actions workflow configuration
- switch the pipeline to use a different environment
- refresh pipeline settings after infrastructure or environment changes
- reconfigure secrets or deployment settings used by CI/CD

#### Important Note: 
```
Because azd pipeline config uses the currently selected environment, always confirm you have selected the correct environment before running it.
```

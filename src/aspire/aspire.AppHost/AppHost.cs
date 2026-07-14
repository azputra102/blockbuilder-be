using aspire.AppHost;

var builder = DistributedApplication.CreateBuilder(args);
var repoRoot = Path.GetFullPath(Path.Combine(builder.Environment.ContentRootPath, "..", "..", ".."));

#region platform

var username = builder.AddParameter("postgres-user", secret: true);
var password = builder.AddParameter("postgres-pass", secret: true);

var postgres = builder
    .AddAzurePostgresFlexibleServer("postgres-blockbuilder")
    .WithPasswordAuthentication(username, password)
    .RunAsContainer(container =>
    {
        container
            .WithDataVolume()
            .WithUserName(username)
            .WithPassword(password);
    });

var database = postgres
    .AddDatabase("block-builder");

#endregion

#region backend

var backendDocs = builder
    .AddContainer("blockbuilder-backend-docs", "blockbuilder-backend-docs")
    .WithHttpEndpoint(env: "PORT", targetPort: 8080)
    .WithExternalHttpEndpoints()
    .WithDockerfile("../../../", "./deploy/docs/Dockerfile");

var port = 8000;
var workingDirectory = Path.Combine(builder.AppHostDirectory, "../../../")
    .NormalizePathForCurrentPlatform();

var rust = builder
    .AddResource(new RustAppExecutableResource("blockbuilder-api", workingDirectory))
    .WithRustDefaults()
    .WithHttpEndpoint(env: "PORT", targetPort: port)
    .WithExternalHttpEndpoints()
    .WithReference(database)
    .WaitFor(database)
    .WithHttpHealthCheck("api/health_check")
    .WithEnvironment("HMAC_KEY", "iYR5Btq5QKJ7XS2kKoiSm4v7qpfAwxmgXPWc/alzY4Mxq5Qsn1sY6G0fket7Gc4F")
    .WithEnvironment("UPLOAD_DIR", "./assets")
    .WithEnvironment("APP_ENVIRONMENT", "Production")
    .WithEnvironment("APP_APPLICATION__PORT", port.ToString())
    .WithEnvironment("SQLX_OFFLINE", "True")
    .WithEnvironment("DATABASE_URL", database.Resource.UriExpression)
    .WithEnvironment("APP_DATABASE__HOST", database.Resource.GetConnectionProperty("Host"))
    .WithEnvironment("APP_DATABASE__PORT", database.Resource.GetConnectionProperty("Port"))
    .WithEnvironment("APP_DATABASE__USERNAME", username)
    .WithEnvironment("APP_DATABASE__PASSWORD", password)
    .WithEnvironment("APP_DATABASE__DATABASE_NAME", "block-builder")
    .WithEnvironment("APP_DATABASE__REQUIRE_SSL", "false")
    .WithArgs("run", "--release")
    .PublishAsDockerFile(x =>
    {
        x.WithDockerfile(contextPath: "../../../", dockerfilePath: "./deploy/webapi/Dockerfile");
    });



#endregion

#region frontend 

var npmToken = builder.AddParameter("npm-token", secret: true);

var frontendCtx = Path.Combine(repoRoot, "src", "frontend");

var frontendDocs = builder
    .AddContainer("blockbuilder-frontend-docs", "blockbuilder-frontend-docs")
    .WithHttpEndpoint(env: "PORT", targetPort: 8001)
    .WithExternalHttpEndpoints()
    .WithDockerfile(frontendCtx, "./deploy/docs/Dockerfile");

var frontend = builder
    .AddContainer("blockbuilder-frontend", "blockbuilder-frontend")
    .WithHttpEndpoint(env: "PORT", targetPort: 8080)
    .WithExternalHttpEndpoints()
    .WithReference(rust)
    .WaitFor(rust)
    .WithEnvironment("API_URL", rust.Resource.GetEndpoint("http"))
    .WithEnvironment("APP_ENVIRONMENT", "production")
    .WithEnvironment("NPM_TOKEN", npmToken)
    .WithDockerfile(contextPath: frontendCtx, dockerfilePath: "./deploy/Dockerfile")
    .WithBuildSecret("NPM_TOKEN", npmToken)
    .WithBuildArg("NEXT_PUBLIC_API_URL", "https://blockbuilder-api.delightfulcoast-ba8edfad.australiaeast.azurecontainerapps.io");

#endregion

builder.Build().Run();
using Aspire.Hosting.Azure;

namespace aspire.AppHost;

public static class ResourceExtensions
{
    public static ReferenceExpression BuildUri(this AzurePostgresFlexibleServerResource resource, string? databaseName = null)
    {
        var builder = new ReferenceExpressionBuilder();
        builder.AppendLiteral("postgresql://");
        var port = resource.GetConnectionProperty("Port");
        builder.Append($"{resource.UserName}");
        builder.AppendLiteral(":");
        builder.Append($"{resource.Password}");
        builder.AppendLiteral("@");
        builder.Append($"{resource.HostName}");
        builder.Append($"{port}");
        builder.AppendLiteral("/");
        builder.Append($"{databaseName}");
        
        return builder.Build();
    }
    
    public static ReferenceExpression UriExpression(this AzurePostgresFlexibleServerDatabaseResource resource) => resource.Parent.BuildUri(resource.DatabaseName);
}

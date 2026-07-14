namespace aspire.AppHost;

public static class Extensions
{
    public static string NormalizePathForCurrentPlatform(this string path)
    {
        if (string.IsNullOrWhiteSpace(path) == true)
        {
            return path;
        }

        // Fix slashes
        path = path.Replace('\\', Path.DirectorySeparatorChar).Replace('/', Path.DirectorySeparatorChar);

        return Path.GetFullPath(path);
    }
    
    public static IResourceBuilder<RustAppExecutableResource> WithRustDefaults(
        this IResourceBuilder<RustAppExecutableResource> builder) =>
        builder.WithOtlpExporter();
}
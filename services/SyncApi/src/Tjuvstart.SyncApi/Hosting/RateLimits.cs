using System.Globalization;
using System.Security.Claims;
using System.Threading.RateLimiting;
using Tjuvstart.SyncApi.Auth;

namespace Tjuvstart.SyncApi.Hosting;

/// <summary>
/// Request limits that keep one client from using up the free tiers the API runs on.
/// Clients are told when to come back through <c>Retry-After</c>.
/// </summary>
public static class RateLimits
{
    /// <summary>Policy for endpoints that need a signed-in learner: a budget per account.</summary>
    public const string Account = "account";

    /// <summary>Every request from one address, signed in or not.</summary>
    public const int RequestsPerAddressPerMinute = 300;

    /// <summary>Sign-in and refresh, per address.</summary>
    public const int AuthRequestsPerMinute = 20;

    /// <summary>Sync and account calls, per account. Background sync needs a handful per minute.</summary>
    public const int AccountRequestsPerMinute = 60;

    public static IServiceCollection AddSyncRateLimits(this IServiceCollection services) =>
        services.AddRateLimiter(limiter =>
        {
            limiter.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            limiter.OnRejected = (context, _) =>
            {
                if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
                {
                    context.HttpContext.Response.Headers.RetryAfter = ((int)Math.Ceiling(retryAfter.TotalSeconds)).ToString(CultureInfo.InvariantCulture);
                }

                return ValueTask.CompletedTask;
            };

            limiter.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(http =>
                PerMinute(ClientAddress(http), RequestsPerAddressPerMinute));

            limiter.AddPolicy(AuthSetup.AuthRateLimit, http => PerMinute(ClientAddress(http), AuthRequestsPerMinute));

            // Keyed by account rather than address, so a learner on a shared network (an office,
            // a school) is not limited by the people around them.
            limiter.AddPolicy(Account, http => PerMinute(
                http.User.FindFirstValue("sub") is { } accountId ? $"account:{accountId}" : ClientAddress(http),
                AccountRequestsPerMinute));
        });

    // Behind the hosting platform's proxy this is the client's address, from forwarded headers
    // (ASPNETCORE_FORWARDEDHEADERS_ENABLED in the Dockerfile).
    private static string ClientAddress(HttpContext http) => http.Connection.RemoteIpAddress?.ToString() ?? "unknown";

    private static RateLimitPartition<string> PerMinute(string key, int permits) =>
        RateLimitPartition.GetFixedWindowLimiter(key, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = permits,
            Window = TimeSpan.FromMinutes(1),
        });
}

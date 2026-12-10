using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Tjuvstart.SyncApi.Auth;
using Tjuvstart.SyncApi.Endpoints;
using Tjuvstart.SyncApi.Hosting;
using Tjuvstart.SyncApi.Sync;

namespace Tjuvstart.SyncApi.Tests;

public sealed class SecurityTests(PostgresFixture postgres) : ApiTest(postgres)
{
    [Fact]
    public async Task Responses_cannot_be_framed_sniffed_or_cached()
    {
        using var response = await Client.GetAsync(new Uri("/v1/info", UriKind.Relative));

        Assert.Equal("nosniff", Header(response, "X-Content-Type-Options"));
        Assert.Equal("DENY", Header(response, "X-Frame-Options"));
        Assert.Equal("default-src 'none'; frame-ancestors 'none'", Header(response, "Content-Security-Policy"));
        Assert.Equal("no-referrer", Header(response, "Referrer-Policy"));
        Assert.Equal("no-store", Header(response, "Cache-Control"));
    }

    [Fact]
    public async Task One_account_is_limited_without_affecting_another()
    {
        var (busy, _) = await Factory.SignInAsync("busy");
        var (calm, _) = await Factory.SignInAsync("calm");
        var account = new Uri("/v1/account", UriKind.Relative);

        for (var i = 0; i < RateLimits.AccountRequestsPerMinute; i++)
        {
            using var ok = await busy.GetAsync(account);
            Assert.Equal(HttpStatusCode.OK, ok.StatusCode);
        }

        using var limited = await busy.GetAsync(account);
        using var other = await calm.GetAsync(account);

        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
        Assert.True(limited.Headers.RetryAfter is not null);
        Assert.Equal(HttpStatusCode.OK, other.StatusCode);
        busy.Dispose();
        calm.Dispose();
    }

    [Fact]
    public async Task Sign_in_is_limited_per_address()
    {
        var request = new SignInRequest("google", "not-a-token");
        for (var i = 0; i < RateLimits.AuthRequestsPerMinute; i++)
        {
            using var rejected = await Client.PostAsJsonAsync(new Uri("/v1/auth/sign-in", UriKind.Relative), request);
            Assert.Equal(HttpStatusCode.Unauthorized, rejected.StatusCode);
        }

        using var limited = await Client.PostAsJsonAsync(new Uri("/v1/auth/sign-in", UriKind.Relative), request);

        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
    }

    [Fact]
    public async Task Expired_refresh_tokens_are_removed_on_the_next_sign_in()
    {
        await Factory.SignInAsync("learner");
        Factory.Clock.Advance(TimeSpan.FromDays(61));

        var (client, session) = await Factory.SignInAsync("learner");

        await using var db = Factory.CreateDbContext();
        Assert.Equal(1, await db.RefreshTokens.CountAsync(t => t.AccountId == session.AccountId));
        Assert.Equal(1, await db.RefreshTokens.CountAsync(t => t.TokenHash == SessionService.Hash(session.RefreshToken)));
        client.Dispose();
    }

    private static string Header(HttpResponseMessage response, string name) =>
        response.Headers.TryGetValues(name, out var values)
            ? Assert.Single(values)
            : Assert.Single(response.Content.Headers.GetValues(name));

    private static SyncChange Change(string collection, string key, object data) => new()
    {
        Collection = collection,
        Key = key,
        UpdatedAt = 1,
        Data = JsonSerializer.SerializeToElement(data),
    };

    private static Task<HttpResponseMessage> PushAsync(HttpClient client, params SyncChange[] changes) =>
        client.PostAsJsonAsync(new Uri("/v1/sync/push", UriKind.Relative), new PushRequest { Changes = changes });
}

/// <summary>Storage limit tests need their own API instance, configured before it starts.</summary>
[Collection(ApiTestGroup.Name)]
public sealed class StorageLimitTests(PostgresFixture postgres)
{
    [Fact]
    public async Task A_push_that_would_go_over_the_storage_limit_stores_nothing()
    {
        await using var factory = WithStorageLimit(100);
        var (learner, _) = await factory.SignInAsync("learner");
        using (var fits = await PushAsync(learner, Change("cards", "small", new { reps = 1 })))
        {
            fits.EnsureSuccessStatusCode();
        }

        using var tooMuch = await PushAsync(learner, Change("cards", "big", new { text = new string('x', 100) }));

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, tooMuch.StatusCode);
        var pull = await learner.GetFromJsonAsync<PullResponse>(new Uri("/v1/sync/pull", UriKind.Relative));
        Assert.Equal("small", Assert.Single(pull!.Changes).Key);
        learner.Dispose();
    }

    [Fact]
    public async Task Deletes_are_accepted_at_the_storage_limit()
    {
        await using var factory = WithStorageLimit(20);
        var (learner, _) = await factory.SignInAsync("learner");
        (await PushAsync(learner, Change("cards", "c1", new { reps = 1 }))).EnsureSuccessStatusCode();

        using var delete = await PushAsync(learner, new SyncChange { Collection = "cards", Key = "c1", UpdatedAt = 2, Deleted = true });

        Assert.Equal(HttpStatusCode.OK, delete.StatusCode);
        learner.Dispose();
    }

    private SyncApiFactory WithStorageLimit(long bytes)
    {
        var factory = new SyncApiFactory(postgres);
        factory.Settings["Sync:MaxBytesPerAccount"] = bytes.ToString(System.Globalization.CultureInfo.InvariantCulture);
        return factory;
    }

    private static SyncChange Change(string collection, string key, object data) => new()
    {
        Collection = collection,
        Key = key,
        UpdatedAt = 1,
        Data = JsonSerializer.SerializeToElement(data),
    };

    private static Task<HttpResponseMessage> PushAsync(HttpClient client, params SyncChange[] changes) =>
        client.PostAsJsonAsync(new Uri("/v1/sync/push", UriKind.Relative), new PushRequest { Changes = changes });
}

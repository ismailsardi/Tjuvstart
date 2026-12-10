using System.ComponentModel.DataAnnotations;

namespace Tjuvstart.SyncApi.Sync;

public sealed class SyncOptions
{
    public const string SectionName = "Sync";

    /// <summary>
    /// Most synced data one account may store, in bytes of JSON. A daily learner stores well under
    /// 1 MB a year; the limit keeps one account from filling the free-tier database for everyone.
    /// </summary>
    [Range(1, long.MaxValue)]
    public long MaxBytesPerAccount { get; set; } = 25 * 1024 * 1024;
}

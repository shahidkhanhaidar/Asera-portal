using AseraBackend.Models;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;

namespace AseraBackend.Data;

public class AseraDbContext(DbContextOptions<AseraDbContext> options, IDataProtectionProvider? dataProtection = null) : DbContext(options)
{
    private const string Encrypted = "enc:";
    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<CptCost> CptCosts => Set<CptCost>();
    public DbSet<TenantCptOverride> TenantCptOverrides => Set<TenantCptOverride>();
    public DbSet<ImpactRun> ImpactRuns => Set<ImpactRun>();
    public DbSet<Visit> Visits => Set<Visit>();
    public DbSet<User> Users => Set<User>();
    public DbSet<IcTenantProfile> IcTenantProfiles => Set<IcTenantProfile>();
    public DbSet<IcMonthlyMetric> IcMonthlyMetrics => Set<IcMonthlyMetric>();
    public DbSet<IcCodeStat> IcCodeStats => Set<IcCodeStat>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Tenant>(t =>
        {
            t.HasIndex(x => x.Name).IsUnique();
            t.HasIndex(x => x.Domain).IsUnique();
            t.HasIndex(x => x.SubscriptionNumber).IsUnique();
            t.Property(x => x.Name).HasMaxLength(60);
            t.Property(x => x.Domain).HasMaxLength(40);
            // The fax account password is encrypted before it is written. Older plain-text values still read fine
            // and are encrypted the next time the app starts.
            var protector = dataProtection?.CreateProtector("Tenant.FaxPassword");
            t.Property(x => x.FaxPassword).HasConversion(
                v => string.IsNullOrEmpty(v) || protector == null ? v : Encrypted + protector.Protect(v),
                v => string.IsNullOrEmpty(v) || protector == null || !v.StartsWith(Encrypted) ? v : protector.Unprotect(v.Substring(Encrypted.Length)));
            t.OwnsOne(x => x.Notifications, n =>
            {
                n.ToJson();
                n.OwnsMany(x => x.Reminders);
            });
        });

        b.Entity<CptCost>(c =>
        {
            c.HasKey(x => x.Code);
            c.Property(x => x.Code).HasMaxLength(10);
        });

        b.Entity<TenantCptOverride>(o =>
        {
            o.HasIndex(x => new { x.TenantId, x.CptCode }).IsUnique();
            o.HasOne(x => x.Tenant).WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<ImpactRun>(r => r.HasIndex(x => x.Status));
        b.Entity<User>(u => { u.HasIndex(x => x.Email).IsUnique(); u.Property(x => x.Email).HasMaxLength(254); });
        b.Entity<IcTenantProfile>(p =>
        {
            p.HasIndex(x => x.TenantId).IsUnique();
            p.HasOne(x => x.Tenant).WithMany().HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<IcMonthlyMetric>(m => m.HasIndex(x => new { x.TenantId, x.Month, x.StudyType }));
        b.Entity<IcCodeStat>(c => c.HasIndex(x => new { x.Category, x.Month, x.TenantId }));
        b.Entity<Visit>(v => v.HasIndex(x => new { x.TenantName, x.Date }));
    }
}

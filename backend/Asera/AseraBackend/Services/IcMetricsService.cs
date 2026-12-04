using AseraBackend.Data;
using AseraBackend.Models;
using Microsoft.EntityFrameworkCore;

namespace AseraBackend.Services;

public record IcTenantOption(int Id, string Name, string Segment, string Plan);
public record IcOptions(List<IcTenantOption> Tenants, List<string> Segments, List<string> StudyTypes, List<string> Periods);

public record PeriodInfo(string Label, string? PriorLabel);
public record IcKpis(
    int TenantsSubscribed, int? TenantsDelta, int Paid, int Pilot,
    double RevenueCaptured, double? RevenueDeltaPct, double DenialsReduction, double? DenialsDeltaPct,
    double AcceptanceRate, double? AcceptanceDelta, double RejectionRate, double? RejectionDelta,
    double Precision, double? PrecisionDelta, double Recall, double? RecallDelta);
public record Benchmark(int TenantId, string Tenant, double Acceptance, double Rejection, double Precision, double Recall);
public record PrecisionAlert(string Tenant, double Precision);
public record RevenuePoint(string Month, double Cap, double Den);
public record BreakdownRow(string Label, double Value);
public record BreakdownGroup(string Title, double Total, List<BreakdownRow> Rows);
public record CptPoint(string Month, double A, double S, double R, double M);
public record CptVariance(int Suggested, int Accepted, int Skipped, int Rejected, int SystemMissed);
public record IcdErrorRow(string Type, int Count, double Pct);
public record IcdVariance(int Validated, int Valid, int Errors, double ErrorRate, List<IcdErrorRow> Breakdown);
public record Variance(CptVariance Cpt, IcdVariance Icd);
public record HighVarianceRow(string Code, string Description, int Encounters, double RejectionRate, int SystemMissed);
public record ValidationCard(string Title, string Description, double Value, string Status);
public record TopRow(string Code, string Label, int Count, double Rate);
public record TopLists(List<TopRow> Missed, List<TopRow> Rejected, List<TopRow> Accepted, List<TopRow> Trimester,
    List<TopRow> Ocode, List<TopRow> Gestational, List<TopRow> Validated, List<TopRow> Fetus);
public record IcMetricsResult(
    PeriodInfo Period, IcKpis Kpis, List<Benchmark> Benchmarks, List<PrecisionAlert> Alerts, List<RevenuePoint> RevenueTrend,
    List<BreakdownGroup> RevenueBreakdown, List<CptPoint> CptTrend, Variance Variance, List<HighVarianceRow> HighVariance,
    List<ValidationCard> CptValidation, List<ValidationCard> IcdValidation, TopLists Top);

public class IcMetricsService(AseraDbContext db)
{
    public static readonly string[] StudyTypes = ["OB", "NST", "Pelvic Ultrasound", "MFM", "Fetal Echo", "MFM Consult"];
    public static readonly string[] Segments = ["North", "East", "South", "West", "Central", "Southwest"];

    private record Period(string Label, DateOnly From, DateOnly To, string? PriorLabel, DateOnly? PriorFrom, DateOnly? PriorTo);
    private static readonly Period[] Periods =
    [
        new("Q1 2025", new(2025, 1, 1), new(2025, 3, 1), "Q4 2024", new(2024, 10, 1), new(2024, 12, 1)),
        new("Q4 2024", new(2024, 10, 1), new(2024, 12, 1), "Q3 2024", new(2024, 7, 1), new(2024, 9, 1)),
        new("Q3 2024", new(2024, 7, 1), new(2024, 9, 1), "Q2 2024", new(2024, 4, 1), new(2024, 6, 1)),
        new("Last 6 Months", new(2024, 10, 1), new(2025, 3, 1), "prior 6 months", new(2024, 4, 1), new(2024, 9, 1)),
        new("Last 12 Months", new(2024, 4, 1), new(2025, 3, 1), null, null, null),
    ];
    public static readonly string[] PeriodLabels = Periods.Select(p => p.Label).ToArray();

    public async Task<IcOptions> Options()
    {
        var tenants = await db.IcTenantProfiles.AsNoTracking().Include(p => p.Tenant).OrderBy(p => p.Tenant!.Name)
            .Select(p => new IcTenantOption(p.TenantId, p.Tenant!.Name, p.Segment, p.Plan)).ToListAsync();
        return new IcOptions(tenants, [.. Segments], [.. StudyTypes], [.. PeriodLabels]);
    }

    public async Task<IcMetricsResult> Build(List<int> tenantIds, string periodLabel, string segment, List<string> studies)
    {
        var period = Periods.First(p => p.Label == periodLabel);
        var profiles = await db.IcTenantProfiles.AsNoTracking().Include(p => p.Tenant)
            .Where(p => tenantIds.Contains(p.TenantId) && (segment == "All Segments" || p.Segment == segment)).ToListAsync();
        var ids = profiles.Select(p => p.TenantId).ToList();
        var names = profiles.ToDictionary(p => p.TenantId, p => p.Tenant!.Name);

        var earliest = period.PriorFrom ?? period.From;
        var all = await db.IcMonthlyMetrics.AsNoTracking()
            .Where(m => ids.Contains(m.TenantId) && studies.Contains(m.StudyType) && m.Month >= earliest && m.Month <= period.To).ToListAsync();
        var cur = all.Where(m => m.Month >= period.From).ToList();
        var prior = period.PriorFrom is null ? null : all.Where(m => m.Month >= period.PriorFrom && m.Month <= period.PriorTo).ToList();

        var a = Agg(cur);
        var pa = prior is { Count: > 0 } ? Agg(prior) : null;

        var subscribed = profiles.Where(p => p.SubscribedFrom <= period.To).ToList();
        int? tenantsDelta = period.PriorTo is null ? null : subscribed.Count - profiles.Count(p => p.SubscribedFrom <= period.PriorTo);

        var kpis = new IcKpis(
            subscribed.Count, tenantsDelta, subscribed.Count(p => p.Plan == "Paid"), subscribed.Count(p => p.Plan == "Pilot"),
            (double)a.Revenue, PctChange(a.Revenue, pa?.Revenue), (double)a.Denials, PctChange(a.Denials, pa?.Denials),
            a.AcceptanceRate, Diff(a.AcceptanceRate, pa?.AcceptanceRate), a.RejectionRate, Diff(a.RejectionRate, pa?.RejectionRate),
            a.Precision, Diff(a.Precision, pa?.Precision), a.Recall, Diff(a.Recall, pa?.Recall));

        var benchmarks = cur.GroupBy(m => m.TenantId).Select(g => { var x = Agg(g); return new Benchmark(g.Key, names[g.Key], x.AcceptanceRate, x.RejectionRate, x.Precision, x.Recall); })
            .OrderBy(b => b.Tenant).ToList();
        var alerts = benchmarks.Where(b => b.Precision < 50).Select(b => new PrecisionAlert(b.Tenant, b.Precision)).ToList();

        var byMonth = cur.GroupBy(m => m.Month).OrderBy(g => g.Key).ToList();
        var revenueTrend = byMonth.Select(g => { var x = Agg(g); return new RevenuePoint(Label(g.Key), Math.Round((double)x.Revenue / 1e6, 2), Math.Round((double)x.Denials / 1e6, 2)); }).ToList();
        var cptTrend = byMonth.Select(g => { var x = Agg(g); return new CptPoint(Label(g.Key), x.Pct(x.Accepted, x.Suggested), x.Pct(x.Skipped, x.Suggested), x.Pct(x.Rejected, x.Suggested), x.Pct(x.Missed, x.Suggested)); }).ToList();

        var breakdown = new List<BreakdownGroup>
        {
            Group("Revenue Captured", ("Accepted CPT codes", cur.Sum(m => m.RevCptAccepted)), ("Accepted add-on CPT codes", cur.Sum(m => m.RevAddOn)), ("Accepted Bundled CPT codes", cur.Sum(m => m.RevBundled))),
            Group("Denials Reduction", ("Reviewed CPT Deletions", cur.Sum(m => m.DenCptDeletions)), ("Reviewed ICD Deletions", cur.Sum(m => m.DenIcdDeletions)),
                ("Reviewed Add-on Additions", cur.Sum(m => m.DenAddOnAdditions)), ("Reviewed Primary Additions", cur.Sum(m => m.DenPrimaryAdditions)), ("Reviewed Bundle Additions", cur.Sum(m => m.DenBundleAdditions))),
        };

        var tri = cur.Sum(m => m.IcdTrimesterMismatch); var oc = cur.Sum(m => m.IcdOcodeUnsupported); var ga = cur.Sum(m => m.IcdGaConflict); var fet = cur.Sum(m => m.IcdFetusMismatch);
        var errors = cur.Sum(m => m.IcdErrors); var validated = cur.Sum(m => m.IcdValidated);
        var variance = new Variance(
            new CptVariance(a.Suggested, a.Accepted, a.Skipped, a.Rejected, a.Missed),
            new IcdVariance(validated, validated - errors, errors, a.Pct(errors, validated),
                [new("Trimester Mismatch", tri, a.Pct(tri, errors)), new("O-code Not Supported", oc, a.Pct(oc, errors)), new("G. age mismatch", ga, a.Pct(ga, errors)), new("Fetus count mismatch", fet, a.Pct(fet, errors))]));

        var enc = cur.Sum(m => m.Encounters);
        var cptCards = new List<ValidationCard>
        {
            new("System Missed", "Billed CPT codes with no supporting evidence in the documentation", a.Pct(a.Missed, enc), a.Pct(a.Missed, enc) < 10 ? "good" : "bad"),
            new("Rejected", "CPT codes predicted by the system but not billed by the client", a.Pct(a.Rejected, enc), a.Pct(a.Rejected, enc) < 10 ? "good" : "bad"),
            new("Missing Bundled Procedure", "Add-on CPT codes billed without the required parent procedure code", a.Pct(cur.Sum(m => m.CptMissingBundled), enc), a.Pct(cur.Sum(m => m.CptMissingBundled), enc) < 3 ? "good" : "bad"),
            new("Out-of-Scope CPT", "Encounters with CPT codes outside the system's validated scope", a.Pct(cur.Sum(m => m.CptOutOfScope), enc), a.Pct(cur.Sum(m => m.CptOutOfScope), enc) < 5 ? "good" : "bad"),
        };
        var triMatch = 100 - a.Pct(tri, validated);
        var icdCards = new List<ValidationCard>
        {
            new("Trimester Match", "ICD O-codes consistent with gestational age documented in the report", triMatch, triMatch >= 90 ? "good" : "bad"),
            new("O-code Not Supported", "O-codes suggested that are not supported for the documented encounter", a.Pct(oc, validated), a.Pct(oc, validated) < 5 ? "good" : "bad"),
            new("G. Age Conflict", "ICD codes conflicting with the gestational age documented in the report", a.Pct(ga, validated), a.Pct(ga, validated) < 3 ? "good" : "bad"),
            new("ICD Validated", "ICD codes confirmed correct by the system and accepted without modification", 100 - a.Pct(errors, validated), 100 - a.Pct(errors, validated) >= 90 ? "good" : "bad"),
            new("ICD Adjusted", "ICD codes modified by users prior to final submission", a.Pct(cur.Sum(m => m.IcdAdjusted), validated), a.Pct(cur.Sum(m => m.IcdAdjusted), validated) < 8 ? "good" : "bad"),
        };

        var stats = await db.IcCodeStats.AsNoTracking()
            .Where(c => ids.Contains(c.TenantId) && studies.Contains(c.StudyType) && c.Month >= period.From && c.Month <= period.To).ToListAsync();
        List<TopRow> Top(string category) => stats.Where(c => c.Category == category).GroupBy(c => (c.Code, c.Label))
            .Select(g => new { g.Key.Code, g.Key.Label, Count = g.Sum(c => c.Count), Matched = g.Sum(c => c.Matched) })
            .Where(g => g.Count > 0).OrderByDescending(g => g.Count).ThenBy(g => g.Code).Take(5)
            .Select(g => new TopRow(g.Code, g.Label, g.Count, Math.Round(100.0 * g.Matched / g.Count, 1))).ToList();
        var high = stats.Where(c => c.Category == IcCategories.Variance).GroupBy(c => (c.Code, c.Label))
            .Select(g => new { g.Key.Code, g.Key.Label, Count = g.Sum(c => c.Count), Rej = g.Sum(c => c.Matched), Miss = g.Sum(c => c.Missed) })
            .Where(g => g.Count > 0).OrderByDescending(g => (double)g.Rej / g.Count).Take(7)
            .Select(g => new HighVarianceRow(g.Code, g.Label, g.Count, Math.Round(100.0 * g.Rej / g.Count, 1), g.Miss)).ToList();

        var top = new TopLists(Top(IcCategories.Missed), Top(IcCategories.Rejected), Top(IcCategories.Accepted), Top(IcCategories.Trimester),
            Top(IcCategories.Ocode), Top(IcCategories.Gestational), Top(IcCategories.Validated), Top(IcCategories.Fetus));

        return new IcMetricsResult(new PeriodInfo(period.Label, period.PriorLabel), kpis, benchmarks, alerts, revenueTrend, breakdown, cptTrend, variance, high, cptCards, icdCards, top);
    }

    private static string Label(DateOnly m) => $"{m:MMM} '{m:yy}";
    private static double? PctChange(decimal cur, decimal? prior) => prior is > 0 ? Math.Round((double)((cur - prior.Value) / prior.Value) * 100, 1) : null;
    private static double? Diff(double cur, double? prior) => prior is null ? null : Math.Round(cur - prior.Value, 1);
    private static BreakdownGroup Group(string title, params (string Label, decimal Value)[] rows) =>
        new(title, (double)rows.Sum(r => r.Value), rows.Select(r => new BreakdownRow(r.Label, (double)r.Value)).ToList());

    private sealed class Totals
    {
        public int Suggested, Accepted, Skipped, Rejected, Missed;
        public decimal Revenue, Denials;
        public double Precision, Recall;
        public double Pct(int part, int whole) => whole == 0 ? 0 : Math.Round(100.0 * part / whole, 1);
        public double AcceptanceRate => Pct(Accepted, Suggested);
        public double RejectionRate => Pct(Rejected, Suggested);
    }

    // Rates are totals over the rows; precision and recall are averaged by suggested volume.
    private static Totals Agg(IEnumerable<IcMonthlyMetric> rows)
    {
        var list = rows.ToList();
        var t = new Totals
        {
            Suggested = list.Sum(m => m.CptSuggested), Accepted = list.Sum(m => m.CptAccepted), Skipped = list.Sum(m => m.CptSkipped),
            Rejected = list.Sum(m => m.CptRejected), Missed = list.Sum(m => m.CptSystemMissed),
            Revenue = list.Sum(m => m.RevCptAccepted + m.RevAddOn + m.RevBundled),
            Denials = list.Sum(m => m.DenCptDeletions + m.DenIcdDeletions + m.DenAddOnAdditions + m.DenPrimaryAdditions + m.DenBundleAdditions),
        };
        if (t.Suggested > 0)
        {
            t.Precision = Math.Round(list.Sum(m => m.PrecisionPct * m.CptSuggested) / t.Suggested, 1);
            t.Recall = Math.Round(list.Sum(m => m.RecallPct * m.CptSuggested) / t.Suggested, 1);
        }
        return t;
    }
}

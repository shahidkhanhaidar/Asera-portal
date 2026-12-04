using AseraBackend.Data;
using AseraBackend.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AseraBackend.Controllers;

// Property names match the column keys the table already uses (mrn, pid, first, ...).
public record VisitRow(string Mrn, string Pid, string First, string Last, string Date, string Tpl, string By,
    string Signed, string Att, string Loc, string Ref, int Fet);
public record Bucket(string Label, int Count);
public record UsageKpis(int Visits, int Patients, int Procedures, int Indications, int AvgScanMinutes, int AvgStudyMinutes);
public record UsageCharts(List<Bucket> ByTemplate, List<Bucket> ByPerformer, List<Bucket> ByMonth);
public record UsageResult(List<VisitRow> Rows, UsageKpis Kpis, UsageCharts Charts);
public record UsageFilters(List<string> Templates, List<string> Performers);

[ApiController]
[Route("api/operational-usage")]
public class OperationalUsageController(AseraDbContext db) : ControllerBase
{
    private static readonly Dictionary<string, Func<Visit, IComparable>> SortKeys = new()
    {
        ["mrn"] = v => v.Mrn, ["pid"] = v => v.PatientId, ["first"] = v => v.FirstName, ["last"] = v => v.LastName,
        ["date"] = v => v.Date, ["tpl"] = v => v.Template, ["by"] = v => v.PerformedBy, ["signed"] = v => v.SignedBy,
        ["att"] = v => v.Attending, ["loc"] = v => v.Location, ["ref"] = v => v.ReferredBy, ["fet"] = v => v.Fetuses,
    };

    [HttpGet("tenants")]
    public async Task<List<string>> Tenants() =>
        await db.Visits.AsNoTracking().Select(v => v.TenantName).Distinct().OrderBy(n => n).ToListAsync();

    [HttpGet("filters")]
    public async Task<UsageFilters> Filters(string tenant)
    {
        var q = db.Visits.AsNoTracking().Where(v => v.TenantName == tenant);
        return new UsageFilters(
            await q.Select(v => v.Template).Distinct().OrderBy(x => x).ToListAsync(),
            await q.Where(v => v.PerformedBy != "").Select(v => v.PerformedBy).Distinct().OrderBy(x => x).ToListAsync());
    }

    // Returns every matching visit: the table scrolls continuously instead of paging.
    [HttpGet("visits")]
    public async Task<ActionResult<UsageResult>> Visits(string tenant, string? q, string? template, string? performedBy,
        string sortKey = "date", int sortDir = -1)
    {
        if (!SortKeys.TryGetValue(sortKey, out var key))
            return ValidationProblem(new ValidationProblemDetails(new Dictionary<string, string[]> { ["sortKey"] = ["Unknown sort column"] }));

        var query = db.Visits.AsNoTracking().Where(v => v.TenantName == tenant);
        if (!string.IsNullOrWhiteSpace(template)) query = query.Where(v => v.Template == template);
        if (!string.IsNullOrWhiteSpace(performedBy)) query = query.Where(v => v.PerformedBy == performedBy);
        if (!string.IsNullOrWhiteSpace(q))
        {
            var s = q.Trim().ToLower();
            query = query.Where(v => (v.Mrn + " " + v.PatientId + " " + v.FirstName + " " + v.LastName).ToLower().Contains(s));
        }

        var list = await query.ToListAsync();
        var sorted = sortDir >= 0 ? list.OrderBy(key).ToList() : list.OrderByDescending(key).ToList();

        var charts = new UsageCharts(
            Count(sorted, v => v.Template), Count(sorted, v => v.PerformedBy),
            sorted.GroupBy(v => v.Date.ToString("yyyy-MM")).OrderBy(g => g.Key).Select(g => new Bucket(g.Key, g.Count())).ToList());

        // Procedures, indications and the two durations are placeholders until the real figures are defined.
        var kpis = new UsageKpis(sorted.Count, sorted.Select(v => v.PatientId).Distinct().Count(), 3, 3, 496, 190);

        return new UsageResult(
            sorted.Select(v => new VisitRow(v.Mrn, v.PatientId, v.FirstName, v.LastName, v.Date.ToString("yyyy-MM-dd"), v.Template,
                v.PerformedBy, v.SignedBy, v.Attending, v.Location, v.ReferredBy, v.Fetuses)).ToList(),
            kpis, charts);
    }

    private static List<Bucket> Count(List<Visit> rows, Func<Visit, string> by) =>
        rows.GroupBy(by).Select(g => new Bucket(g.Key, g.Count())).OrderByDescending(b => b.Count).ThenBy(b => b.Label).ToList();
}

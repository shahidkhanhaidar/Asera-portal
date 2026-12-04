using AseraBackend.Models;

namespace AseraBackend.Data;

// Sample figures shaped like the design, spread over tenants and months (Apr 2024 - Mar 2025).
// A real data feed would replace this seeder; the API and screen read only from the tables.
public static class IcMetricsSeeder
{
    private record Profile(string Tenant, string Segment, string Plan, DateOnly From, double Acc, double Rej, double Prec, double Rec, double Weight);

    private static readonly Profile[] Profiles =
    [
        new("tenanta", "East", "Paid", new(2024, 4, 1), 71.4, 12.1, 89.2, 93.1, .22),
        new("tenantab", "Southwest", "Paid", new(2024, 4, 1), 64.8, 17.2, 85.7, 89.4, .17),
        new("qatestone", "South", "Paid", new(2024, 4, 1), 68.3, 13.8, 88.1, 91.6, .19),
        new("qatesttwo", "West", "Pilot", new(2025, 1, 1), 47.4, 22.6, 27.4, 87.2, .12),
        new("qatestfive", "North", "Paid", new(2024, 4, 1), 69.7, 12.7, 90.1, 92.8, .18),
        new("qatestzerotwo", "Central", "Pilot", new(2025, 1, 1), 65.9, 15.9, 86.3, 90.1, .12),
    ];

    private static readonly (string Name, double Weight)[] Studies =
        [("OB", .40), ("NST", .15), ("Pelvic Ultrasound", .12), ("MFM", .15), ("Fetal Echo", .08), ("MFM Consult", .10)];

    // Whole-portfolio monthly totals (USD millions), Apr 2024 .. Mar 2025.
    private static readonly double[] Captured = [0.70, 0.78, 0.86, 0.95, 1.04, 1.12, 1.2, 1.4, 1.5, 1.6, 1.8, 1.84];
    private static readonly double[] Denials = [0.20, 0.24, 0.28, 0.31, 0.35, 0.39, 0.42, 0.47, 0.5, 0.55, 0.62, 0.74];

    // code, label, study, encounters over 6 months for the whole portfolio, share flagged
    private record Code(string Id, string Label, string Study, int Count, double Rate);

    private static readonly Dictionary<string, Code[]> Codes = new()
    {
        [IcCategories.Missed] = [new("76642", "Breast US Limited", "Pelvic Ultrasound", 284, .148), new("76811", "OB US Detailed < 14wk", "MFM", 231, .147), new("76815", "OB US Limited", "OB", 198, .146), new("76816", "OB US Follow-up", "OB", 176, .148), new("76700", "Abd US Complete", "Pelvic Ultrasound", 143, .147)],
        [IcCategories.Rejected] = [new("76801", "OB US < 14 Weeks", "OB", 312, .144), new("76805", "OB US ≥ 14 Weeks", "OB", 267, .146), new("76810", "OB US ≥ 14wk Addl Fetus", "MFM", 201, .144), new("76817", "OB US Transvaginal", "Pelvic Ultrasound", 189, .143), new("76820", "Fetal Doppler Umbilical", "MFM", 144, .146)],
        [IcCategories.Accepted] = [new("76816", "OB US Follow-up", "OB", 621, .9), new("76805", "OB US ≥ 14 Weeks", "OB", 584, .9), new("76811", "OB US Detailed < 14wk", "MFM", 532, .9), new("76801", "OB US < 14 Weeks", "OB", 487, .9), new("76815", "OB US Limited", "OB", 419, .9)],
        [IcCategories.Trimester] = [new("O09.90", "Supervision Preg, Unspecified", "OB", 142, .148), new("O26.849", "Preg-related Condition, Unsp Tri", "OB", 118, .144), new("O36.80X0", "Preg w/ Fetal Problem, Unsp Tri", "MFM", 97, .144), new("O80", "Encounter Full-term Delivery", "OB", 76, .145), new("Z34.90", "Supervision Normal Preg, Unsp", "OB", 58, .138)],
        [IcCategories.Ocode] = [new("O99.89", "Other Condition Complicating Preg", "OB", 131, .145), new("O43.90", "Placental Disorder, Unspecified", "MFM", 104, .144), new("O36.0990", "Rh Immunization, Unsp Tri", "MFM", 88, .148), new("O28.9", "Abnormal Finding Maternal Screen", "OB", 67, .149), new("O40.9XX0", "Polyhydramnios, Unspecified", "MFM", 49, .143)],
        [IcCategories.Gestational] = [new("O09.291", "Supervision Poor Reprod Hx, 1st Tri", "OB", 96, .146), new("O26.611", "Liver Disorders Preg, 1st Tri", "OB", 81, .148), new("O36.5930", "Poor Fetal Growth, 3rd Tri", "MFM", 69, .145), new("O24.410", "Gestational Diabetes, Diet-controlled", "OB", 54, .148), new("O44.10", "Placenta Previa w/ Hemorrhage, Unsp", "MFM", 41, .146)],
        [IcCategories.Validated] = [new("Z34.32", "Supervision Normal Preg, 3rd Tri", "OB", 412, .9), new("O80", "Encounter Full-term Uncomplicated Delivery", "OB", 378, .9), new("Z37.0", "Single Liveborn Infant", "OB", 341, .9), new("Z34.22", "Supervision Normal Preg, 2nd Tri", "OB", 298, .9), new("O09.523", "Supervision Elderly Multigravida, 3rd Tri", "OB", 267, .9)],
        [IcCategories.Fetus] = [new("O30.001", "Twin Pregnancy, Unspecified Trimester", "MFM", 74, .149), new("O36.80X0", "Maternal Care, Unspecified Fetus", "MFM", 63, .143), new("O31.20X1", "Continuing Pregnancy, Fetus 1", "MFM Consult", 51, .157), new("O30.102", "Twin Pregnancy, Second Trimester", "MFM", 44, .136), new("O36.5932", "Poor Fetal Growth, Fetus 2", "Fetal Echo", 37, .135)],
    };

    // code, description, study, encounters over 6 months, rejection rate, system missed
    private static readonly (string Id, string Label, string Study, int Count, double Rate, int Missed)[] HighVariance =
    [
        ("76811", "OB US Detailed < 14 Weeks", "MFM", 512, .342, 88), ("76815", "OB US Limited", "OB", 447, .287, 74), ("76801", "OB US < 14 Weeks (Standard)", "OB", 398, .241, 61),
        ("76805", "OB US ≥ 14 Weeks", "OB", 371, .216, 53), ("76642", "Breast Ultrasound, Limited", "Pelvic Ultrasound", 284, .194, 42),
        ("76816", "OB US Follow-up", "OB", 261, .178, 37), ("76820", "Fetal Doppler, Umbilical Artery", "MFM", 198, .152, 29),
    ];

    public static void Seed(AseraDbContext db)
    {
        if (db.IcTenantProfiles.Any()) return;
        var ids = db.Tenants.ToDictionary(t => t.Name, t => t.Id);
        var profiles = Profiles.Where(p => ids.ContainsKey(p.Tenant)).ToList();
        if (profiles.Count == 0) return;

        foreach (var p in profiles)
            db.IcTenantProfiles.Add(new IcTenantProfile { TenantId = ids[p.Tenant], Segment = p.Segment, Plan = p.Plan, SubscribedFrom = p.From });

        for (var m = 0; m < 12; m++)
        {
            var month = new DateOnly(2024, 4, 1).AddMonths(m);
            foreach (var p in profiles.Where(x => x.From <= month))
            {
                var tid = ids[p.Tenant];
                for (var si = 0; si < Studies.Length; si++)
                {
                    var (study, sw) = Studies[si];
                    var rnd = new Random(tid * 100000 + m * 100 + si);
                    double J(double spread) => 1 + (rnd.NextDouble() - .5) * spread;

                    var acc = Math.Clamp((p.Acc + (m - 11) * .4 + (rnd.NextDouble() - .5) * 3) / 100, .05, .95);
                    var rej = Math.Clamp((p.Rej - (m - 11) * .25 + (rnd.NextDouble() - .5) * 2) / 100, .02, .6);
                    var suggested = Math.Max(4, (int)Math.Round(4000 * p.Weight * sw * (.85 + .03 * m) * J(.3)));
                    var accepted = (int)Math.Round(suggested * acc);
                    var rejected = (int)Math.Round(suggested * rej);
                    var skipped = Math.Max(0, suggested - accepted - rejected);
                    var encounters = (int)Math.Round(suggested * .9);
                    var validated = (int)Math.Round(suggested * 1.09);
                    var errors = (int)Math.Round(validated * .037 * J(.4));
                    var tri = (int)Math.Round(errors * .367); var oc = (int)Math.Round(errors * .245); var ga = (int)Math.Round(errors * .219);

                    var cap = (decimal)(Captured[m] * 1_000_000 * p.Weight * sw * J(.1));
                    var den = (decimal)(Denials[m] * 1_000_000 * p.Weight * sw * J(.1));
                    db.IcMonthlyMetrics.Add(new IcMonthlyMetric
                    {
                        TenantId = tid, StudyType = study, Month = month, Encounters = encounters,
                        CptSuggested = suggested, CptAccepted = accepted, CptSkipped = skipped, CptRejected = rejected,
                        CptSystemMissed = (int)Math.Round(suggested * .065 * J(.4)),
                        CptMissingBundled = (int)Math.Round(encounters * .054 * J(.4)), CptOutOfScope = (int)Math.Round(encounters * .032 * J(.4)),
                        PrecisionPct = Math.Round(Math.Clamp(p.Prec + (m - 11) * .2 + (rnd.NextDouble() - .5), 1, 99), 1),
                        RecallPct = Math.Round(Math.Clamp(p.Rec + (m - 11) * .1 + (rnd.NextDouble() - .5), 1, 99), 1),
                        IcdValidated = validated, IcdErrors = errors, IcdTrimesterMismatch = tri, IcdOcodeUnsupported = oc, IcdGaConflict = ga,
                        IcdFetusMismatch = Math.Max(0, errors - tri - oc - ga), IcdAdjusted = (int)Math.Round(validated * .058 * J(.4)),
                        RevCptAccepted = Math.Round(cap * 3.6m / 7.25m), RevAddOn = Math.Round(cap * 2.2m / 7.25m), RevBundled = Math.Round(cap * 1.45m / 7.25m),
                        DenCptDeletions = Math.Round(den * 1.2m / 3.3m), DenIcdDeletions = Math.Round(den * .7m / 3.3m), DenAddOnAdditions = Math.Round(den * .5m / 3.3m),
                        DenPrimaryAdditions = Math.Round(den * .5m / 3.3m), DenBundleAdditions = Math.Round(den * .4m / 3.3m),
                    });
                }

                // Counts shrink for tenants with less volume and grow slowly over time.
                var rc = new Random(tid * 100000 + m * 100 + 99);
                int N(int sixMonthTotal) => Math.Max(0, (int)Math.Round(sixMonthTotal / 36.0 * p.Weight * 6 * (.9 + .02 * m) * (1 + (rc.NextDouble() - .5) * .3)));
                foreach (var (category, list) in Codes)
                    foreach (var c in list)
                    {
                        var count = N(c.Count);
                        db.IcCodeStats.Add(new IcCodeStat { TenantId = tid, Month = month, StudyType = c.Study, Category = category, Code = c.Id, Label = c.Label, Count = count, Matched = (int)Math.Round(count * c.Rate) });
                    }
                foreach (var h in HighVariance)
                {
                    var count = N(h.Count);
                    db.IcCodeStats.Add(new IcCodeStat { TenantId = tid, Month = month, StudyType = h.Study, Category = IcCategories.Variance, Code = h.Id, Label = h.Label, Count = count, Matched = (int)Math.Round(count * h.Rate), Missed = N(h.Missed) });
                }
            }
        }
        db.SaveChanges();
    }
}

namespace AseraBackend.Models;

// Which tenants subscribe to Intelligent Coding, and how.
public class IcTenantProfile
{
    public int Id { get; set; }
    public int TenantId { get; set; }
    public Tenant? Tenant { get; set; }
    public string Segment { get; set; } = "";
    public string Plan { get; set; } = "Paid"; // Paid or Pilot
    public DateOnly SubscribedFrom { get; set; }
}

// One row per tenant, study type and month. Rates are derived from these counts when the screen is built.
public class IcMonthlyMetric
{
    public int Id { get; set; }
    public int TenantId { get; set; }
    public string StudyType { get; set; } = "";
    public DateOnly Month { get; set; } // first day of the month

    public int Encounters { get; set; }
    public int CptSuggested { get; set; }
    public int CptAccepted { get; set; }
    public int CptSkipped { get; set; }
    public int CptRejected { get; set; }
    public int CptSystemMissed { get; set; }
    public int CptMissingBundled { get; set; }
    public int CptOutOfScope { get; set; }
    public double PrecisionPct { get; set; } // averaged by suggested volume when combined
    public double RecallPct { get; set; }

    public int IcdValidated { get; set; }
    public int IcdErrors { get; set; }
    public int IcdTrimesterMismatch { get; set; }
    public int IcdOcodeUnsupported { get; set; }
    public int IcdGaConflict { get; set; }
    public int IcdFetusMismatch { get; set; }
    public int IcdAdjusted { get; set; }

    public decimal RevCptAccepted { get; set; }
    public decimal RevAddOn { get; set; }
    public decimal RevBundled { get; set; }
    public decimal DenCptDeletions { get; set; }
    public decimal DenIcdDeletions { get; set; }
    public decimal DenAddOnAdditions { get; set; }
    public decimal DenPrimaryAdditions { get; set; }
    public decimal DenBundleAdditions { get; set; }
}

public static class IcCategories
{
    public const string Missed = "missed";
    public const string Rejected = "rejected";
    public const string Accepted = "accepted";
    public const string Trimester = "trimester";
    public const string Ocode = "ocode";
    public const string Gestational = "gestational";
    public const string Validated = "validated";
    public const string Fetus = "fetus";
    public const string Variance = "variance";
}

// Per-code counts behind the Top 5 tables and the high-variance table.
public class IcCodeStat
{
    public int Id { get; set; }
    public int TenantId { get; set; }
    public DateOnly Month { get; set; }
    public string StudyType { get; set; } = "";
    public string Category { get; set; } = "";
    public string Code { get; set; } = "";
    public string Label { get; set; } = "";
    public int Count { get; set; }   // encounters with this code
    public int Matched { get; set; } // the rate numerator shown next to the count
    public int Missed { get; set; }  // system missed (high-variance table only)
}

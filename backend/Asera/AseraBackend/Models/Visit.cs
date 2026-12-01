namespace AseraBackend.Models;

public class Visit
{
    public int Id { get; set; }
    public string TenantName { get; set; } = "";
    public string Mrn { get; set; } = "";
    public string PatientId { get; set; } = "";
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public DateOnly Date { get; set; }
    public string Template { get; set; } = "";
    public string PerformedBy { get; set; } = "";
    public string SignedBy { get; set; } = "";
    public string Attending { get; set; } = "";
    public string Location { get; set; } = "";
    public string ReferredBy { get; set; } = "";
    public int Fetuses { get; set; }
}

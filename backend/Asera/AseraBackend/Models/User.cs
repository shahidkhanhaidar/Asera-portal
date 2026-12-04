namespace AseraBackend.Models;

public static class Roles
{
    public const string Admin = "Admin";   // can read and change everything, and manage users
    public const string Viewer = "Viewer"; // can read but not change
    public static readonly string[] All = [Admin, Viewer];
}

public class User
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public string DisplayName { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = "Admin";
    public bool IsActive { get; set; } = true;
    public int FailedLoginAttempts { get; set; }
    public DateTime? LockedUntil { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

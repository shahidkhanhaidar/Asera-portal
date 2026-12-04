using System.Net.Mail;
using System.Security.Claims;
using AseraBackend.Data;
using AseraBackend.Models;
using AseraBackend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AseraBackend.Controllers;

public record UserResponse(int Id, string Email, string Name, string Role, bool IsActive, bool IsLocked, DateTime CreatedAt)
{
    public static UserResponse From(User u) => new(u.Id, u.Email, u.DisplayName, u.Role, u.IsActive, u.LockedUntil > DateTime.UtcNow, u.CreatedAt);
}
public class CreateUserRequest
{
    public string Email { get; set; } = "";
    public string Name { get; set; } = "";
    public string Role { get; set; } = Roles.Viewer;
    public string Password { get; set; } = "";
}
public class UpdateUserRequest
{
    public string Name { get; set; } = "";
    public string Role { get; set; } = Roles.Viewer;
    public bool IsActive { get; set; } = true;
}
public class ResetPasswordRequest { public string Password { get; set; } = ""; }

[ApiController]
[Route("api/users")]
[Authorize(Roles = Roles.Admin)]
public class UsersController(AseraDbContext db, IPasswordHasher<User> hasher) : ControllerBase
{
    private int MyId => int.TryParse(User.FindFirstValue("sub"), out var id) ? id : 0;

    [HttpGet]
    public async Task<List<UserResponse>> List() =>
        (await db.Users.AsNoTracking().OrderBy(u => u.DisplayName).ToListAsync()).Select(UserResponse.From).ToList();

    [HttpPost]
    public async Task<ActionResult<UserResponse>> Create(CreateUserRequest r)
    {
        var errors = new Dictionary<string, string[]>();
        var email = r.Email.Trim().ToLowerInvariant();
        var name = r.Name.Trim();
        if (!ValidEmail(email)) errors["email"] = ["Enter a valid email address"];
        else if (await db.Users.AnyAsync(u => u.Email == email)) errors["email"] = ["A user with this email already exists"];
        if (name.Length is 0 or > 60) errors["name"] = ["Enter a name of up to 60 characters"];
        if (!Roles.All.Contains(r.Role)) errors["role"] = [$"Role must be one of: {string.Join(", ", Roles.All)}"];
        if (PasswordRules.Check(r.Password) is { } pe) errors["password"] = [pe];
        if (errors.Count > 0) return ValidationProblem(new ValidationProblemDetails(errors));

        var user = new User { Email = email, DisplayName = name, Role = r.Role };
        user.PasswordHash = hasher.HashPassword(user, r.Password);
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(List), UserResponse.From(user));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<UserResponse>> Update(int id, UpdateUserRequest r)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null) return NotFound();

        var errors = new Dictionary<string, string[]>();
        var name = r.Name.Trim();
        if (name.Length is 0 or > 60) errors["name"] = ["Enter a name of up to 60 characters"];
        if (!Roles.All.Contains(r.Role)) errors["role"] = [$"Role must be one of: {string.Join(", ", Roles.All)}"];
        if (id == MyId && (r.Role != Roles.Admin || !r.IsActive)) errors["user"] = ["You cannot remove your own admin access or deactivate yourself"];
        else if (user.Role == Roles.Admin && user.IsActive && (r.Role != Roles.Admin || !r.IsActive)
                 && !await db.Users.AnyAsync(u => u.Id != id && u.Role == Roles.Admin && u.IsActive))
            errors["user"] = ["At least one active admin is required"];
        if (errors.Count > 0) return ValidationProblem(new ValidationProblemDetails(errors));

        user.DisplayName = name;
        user.Role = r.Role;
        user.IsActive = r.IsActive;
        await db.SaveChangesAsync();
        return UserResponse.From(user);
    }

    [HttpPost("{id:int}/reset-password")]
    public async Task<IActionResult> ResetPassword(int id, ResetPasswordRequest r)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null) return NotFound();
        if (PasswordRules.Check(r.Password) is { } pe)
            return ValidationProblem(new ValidationProblemDetails(new Dictionary<string, string[]> { ["password"] = [pe] }));
        user.PasswordHash = hasher.HashPassword(user, r.Password);
        user.FailedLoginAttempts = 0;
        user.LockedUntil = null;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("{id:int}/unlock")]
    public async Task<ActionResult<UserResponse>> Unlock(int id)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user is null) return NotFound();
        user.FailedLoginAttempts = 0;
        user.LockedUntil = null;
        await db.SaveChangesAsync();
        return UserResponse.From(user);
    }

    private static bool ValidEmail(string email) =>
        email.Length <= 254 && MailAddress.TryCreate(email, out var a) && a.Address == email && email.Contains('.', StringComparison.Ordinal);
}

using System.Security.Claims;
using AseraBackend.Data;
using AseraBackend.Models;
using AseraBackend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace AseraBackend.Controllers;

public class LoginRequest
{
    public string Email { get; set; } = "";
    public string Password { get; set; } = "";
}
public class ChangePasswordRequest
{
    public string CurrentPassword { get; set; } = "";
    public string NewPassword { get; set; } = "";
}
public record UserInfo(int Id, string Email, string Name, string Role);
public record LoginResponse(string Token, DateTime ExpiresAt, UserInfo User);

[ApiController]
[Route("api/auth")]
public class AuthController(AseraDbContext db, IPasswordHasher<User> hasher, TokenService tokens) : ControllerBase
{
    private const int MaxAttempts = 5;
    private static readonly TimeSpan LockFor = TimeSpan.FromMinutes(15);
    private static readonly User Decoy = new() { Email = "decoy" };
    private static readonly string DecoyHash = new PasswordHasher<User>().HashPassword(Decoy, Guid.NewGuid().ToString());

    [AllowAnonymous]
    [EnableRateLimiting("login")]
    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest r)
    {
        var email = r.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email && u.IsActive);

        if (user?.LockedUntil > DateTime.UtcNow)
            return StatusCode(429, new ProblemDetails { Title = "Too many failed attempts. Try again in a few minutes." });

        // Always run a hash check so a wrong email and a wrong password take the same time.
        var result = hasher.VerifyHashedPassword(user ?? Decoy, user?.PasswordHash ?? DecoyHash, r.Password);
        if (user is null || result == PasswordVerificationResult.Failed)
        {
            if (user is not null)
            {
                user.FailedLoginAttempts++;
                if (user.FailedLoginAttempts >= MaxAttempts) { user.LockedUntil = DateTime.UtcNow + LockFor; user.FailedLoginAttempts = 0; }
                await db.SaveChangesAsync();
            }
            return Unauthorized(new ProblemDetails { Title = "Invalid email or password" });
        }

        user.FailedLoginAttempts = 0;
        user.LockedUntil = null;
        await db.SaveChangesAsync();
        var (token, expires) = tokens.Create(user);
        return new LoginResponse(token, expires, new UserInfo(user.Id, user.Email, user.DisplayName, user.Role));
    }

    [HttpGet("me")]
    public async Task<ActionResult<UserInfo>> Me()
    {
        if (!int.TryParse(User.FindFirstValue("sub"), out var id)) return Unauthorized();
        var u = await db.Users.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id && x.IsActive);
        return u is null ? Unauthorized() : new UserInfo(u.Id, u.Email, u.DisplayName, u.Role);
    }

    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest r)
    {
        if (!int.TryParse(User.FindFirstValue("sub"), out var id)) return Unauthorized();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == id && u.IsActive);
        if (user is null) return Unauthorized();
        if (hasher.VerifyHashedPassword(user, user.PasswordHash, r.CurrentPassword) == PasswordVerificationResult.Failed)
            return ValidationProblem(new ValidationProblemDetails(new Dictionary<string, string[]> { ["currentPassword"] = ["Current password is incorrect"] }));
        if (PasswordRules.Check(r.NewPassword) is { } pe)
            return ValidationProblem(new ValidationProblemDetails(new Dictionary<string, string[]> { ["newPassword"] = [pe] }));
        user.PasswordHash = hasher.HashPassword(user, r.NewPassword);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

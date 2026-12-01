using System.Security.Claims;

namespace AseraBackend.Services;

public static class CurrentUser
{
    public static string DisplayName(this ClaimsPrincipal user) =>
        user.FindFirstValue("name") ?? user.FindFirstValue("email") ?? "Unknown";
}

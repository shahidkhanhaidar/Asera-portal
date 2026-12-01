namespace AseraBackend.Services;

public static class PasswordRules
{
    public const string Description = "Use at least 10 characters with an upper-case letter, a lower-case letter and a digit.";

    public static string? Check(string? password)
    {
        if (string.IsNullOrEmpty(password) || password.Length < 10 || password.Length > 128) return Description;
        if (!password.Any(char.IsUpper) || !password.Any(char.IsLower) || !password.Any(char.IsDigit)) return Description;
        return null;
    }
}

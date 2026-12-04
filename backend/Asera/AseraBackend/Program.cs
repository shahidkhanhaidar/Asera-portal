using System.Text.Json.Serialization;
using System.Security.Claims;
using System.Threading.RateLimiting;
using System.Text;
using AseraBackend.Data;
using AseraBackend.Models;
using AseraBackend.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi();

builder.Services.AddDbContext<AseraDbContext>(o =>
    o.UseSqlite(builder.Configuration.GetConnectionString("Default")));

var jwt = builder.Configuration.GetSection("Jwt").Get<JwtSettings>() ?? new JwtSettings();
if (jwt.Key.Length < 32) throw new InvalidOperationException("Jwt:Key must be set to a secret of at least 32 characters (use the Jwt__Key environment variable).");
builder.Services.AddSingleton(jwt);
builder.Services.AddSingleton<TokenService>();
builder.Services.AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
{
    o.MapInboundClaims = false;
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidIssuer = jwt.Issuer, ValidAudience = jwt.Audience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
        NameClaimType = "name", RoleClaimType = "role",
        ClockSkew = TimeSpan.FromSeconds(30),
    };
    // A deactivated user, or a changed role, takes effect on the next request instead of when the token expires.
    o.Events = new JwtBearerEvents
    {
        OnTokenValidated = async ctx =>
        {
            var db = ctx.HttpContext.RequestServices.GetRequiredService<AseraDbContext>();
            var sub = ctx.Principal?.FindFirst("sub")?.Value;
            var user = int.TryParse(sub, out var id) ? await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id) : null;
            if (user is not { IsActive: true }) { ctx.Fail("User is not active"); return; }
            if (ctx.Principal?.Identity is ClaimsIdentity identity)
            {
                foreach (var c in identity.FindAll("role").ToList()) identity.RemoveClaim(c);
                identity.AddClaim(new Claim("role", user.Role));
            }
        },
    };
});
// Every endpoint needs a signed-in user unless it opts out with [AllowAnonymous].
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

// Encryption keys for stored secrets (the fax password). In production keep this folder somewhere private and backed up.
builder.Services.AddDataProtection().SetApplicationName("asera-portal")
    .PersistKeysToFileSystem(new DirectoryInfo(Path.Combine(builder.Environment.ContentRootPath, "App_Data", "keys")));

// Slow down password guessing: at most 10 sign-in attempts a minute from one address.
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("login", http => RateLimitPartition.GetFixedWindowLimiter(
        http.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
});
builder.Services.AddProblemDetails();

builder.Services.AddScoped<IcMetricsService>();
builder.Services.AddSingleton<ImpactQueue>();
builder.Services.AddHostedService<ImpactProcessor>();

// Allow the React app to call this API.
var corsOrigins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? [];
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
{
    // In development Vite may land on any free port, so accept any localhost origin.
    if (builder.Environment.IsDevelopment()) p.SetIsOriginAllowed(origin => new Uri(origin).IsLoopback);
    else p.WithOrigins(corsOrigins);
    p.AllowAnyHeader().AllowAnyMethod();
}));

var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler(); // never show stack traces to callers
    app.UseHsts();
    app.UseHttpsRedirection();
}

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AseraDbContext>();
    db.Database.Migrate();
    // Encrypt any fax password still stored as plain text.
    foreach (var t in db.Tenants.Where(t => t.FaxPassword != "").ToList())
        db.Entry(t).Property(x => x.FaxPassword).IsModified = true;
    db.SaveChanges();
    if (app.Environment.IsDevelopment()) DbSeeder.Seed(db); // sample data only in development
    // Creates the first admin when Seed:AdminEmail and Seed:AdminPassword are set (appsettings.Development.json locally,
    // Seed__AdminEmail / Seed__AdminPassword settings elsewhere). Does nothing if that user already exists.
    DbSeeder.SeedAdmin(db, scope.ServiceProvider.GetRequiredService<IPasswordHasher<User>>(), builder.Configuration);
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
}

app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();

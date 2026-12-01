using System.Text.Json.Serialization;
using AseraBackend.Data;
using AseraBackend.Services;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi();

builder.Services.AddDbContext<AseraDbContext>(o =>
    o.UseSqlite(builder.Configuration.GetConnectionString("Default")));

builder.Services.AddSingleton<ImpactQueue>();
builder.Services.AddHostedService<ImpactProcessor>();

// Allow the React app to call this API.
var corsOrigins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? ["http://localhost:5173"];
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
{
    // In development Vite may land on any free port, so accept any localhost origin.
    if (builder.Environment.IsDevelopment()) p.SetIsOriginAllowed(origin => new Uri(origin).IsLoopback);
    else p.WithOrigins(corsOrigins);
    p.AllowAnyHeader().AllowAnyMethod();
}));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AseraDbContext>();
    db.Database.Migrate();
    if (app.Environment.IsDevelopment()) DbSeeder.Seed(db);
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors();
app.UseAuthorization();
app.MapControllers();

app.Run();

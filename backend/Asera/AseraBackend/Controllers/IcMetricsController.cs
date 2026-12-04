using AseraBackend.Services;
using Microsoft.AspNetCore.Mvc;

namespace AseraBackend.Controllers;

[ApiController]
[Route("api/ic-metrics")]
public class IcMetricsController(IcMetricsService service) : ControllerBase
{
    [HttpGet("options")]
    public async Task<IcOptions> Options() => await service.Options();

    // Repeat tenants=1&tenants=2 and studies=OB&studies=MFM. An empty list means nothing is selected.
    [HttpGet]
    public async Task<ActionResult<IcMetricsResult>> Get([FromQuery] List<int> tenants, [FromQuery] List<string> studies,
        string period = "Last 6 Months", string segment = "All Segments")
    {
        var errors = new Dictionary<string, string[]>();
        if (!IcMetricsService.PeriodLabels.Contains(period)) errors["period"] = [$"Period must be one of: {string.Join(", ", IcMetricsService.PeriodLabels)}"];
        if (segment != "All Segments" && !IcMetricsService.Segments.Contains(segment)) errors["segment"] = ["Unknown segment"];
        if (studies.Any(s => !IcMetricsService.StudyTypes.Contains(s))) errors["studies"] = ["Unknown study type"];
        if (errors.Count > 0) return ValidationProblem(new ValidationProblemDetails(errors));
        return await service.Build(tenants, period, segment, studies);
    }
}
